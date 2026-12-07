import { createHash, createHmac } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const MAX_ATTEMPTS = 4;
const MAX_RETRY_DELAY_MS = 30_000;
const MAX_RETRY_AFTER_MS = 60_000;
const MAX_EVENT_BYTES = 64 * 1024;

export function validateWebhookConfig(env) {
  const rawUrl = (env.OPENBOT_WEBHOOK_URL || "").trim();
  const secret = (env.OPENBOT_WEBHOOK_SECRET || "").trim();
  if (!rawUrl) {
    throw new Error("OPENBOT_WEBHOOK_URL is required; no fallback endpoint is configured.");
  }
  if (!secret) {
    throw new Error("OPENBOT_WEBHOOK_SECRET is required.");
  }

  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("OPENBOT_WEBHOOK_URL must contain one complete, valid URL.");
  }
  if (
    parsed.protocol !== "https:" ||
    !parsed.hostname ||
    parsed.username ||
    parsed.password ||
    parsed.hash ||
    /\s/.test(rawUrl)
  ) {
    throw new Error("OPENBOT_WEBHOOK_URL must be a complete HTTPS URL without credentials, fragments, or extra text.");
  }
  return { url: parsed.toString(), secret };
}

export function getChangedSpecPaths({ before, after, runGit = execFileSync }) {
  const output = /^0+$/.test(before || "")
    ? runGit("git", ["ls-files", "-z", "--", "agents/specs"], { encoding: "utf8" })
    : runGit("git", ["diff", "--name-only", "--diff-filter=AMR", "-z", before, after], { encoding: "utf8" });

  return [...new Set(output.split("\0").filter(Boolean))]
    .filter((file) =>
      file.startsWith("agents/specs/") &&
      file.endsWith(".json") &&
      !file.split("/").includes("..")
    );
}

export function retryDelayMs({ attempt, retryAfter, now = Date.now, random = Math.random }) {
  let base;
  if (retryAfter) {
    const seconds = Number(retryAfter);
    const dateDelay = Number.isFinite(seconds)
      ? seconds * 1000
      : Math.max(0, Date.parse(retryAfter) - now());
    base = Number.isFinite(dateDelay) ? Math.min(dateDelay, MAX_RETRY_AFTER_MS) : 1000 * (2 ** attempt);
  } else {
    base = Math.min(1000 * (2 ** attempt), MAX_RETRY_DELAY_MS);
  }
  return Math.min(base + Math.floor(random() * 251), MAX_RETRY_AFTER_MS + 250);
}

export async function sendWithRetry({
  url,
  secret,
  deliveryId,
  body,
  fetchImpl = fetch,
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  logger = console.log,
  now = Date.now,
  random = Math.random,
  maxAttempts = MAX_ATTEMPTS,
}) {
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const timestamp = String(Math.floor(now() / 1000));
    const signature = createHmac("sha256", secret)
      .update(`${timestamp}.${deliveryId}.${body}`)
      .digest("hex");

    let response;
    try {
      response = await fetchImpl(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-OpenBot-Timestamp": timestamp,
          "X-OpenBot-Delivery-Id": deliveryId,
          "X-OpenBot-Signature": `sha256=${signature}`,
        },
        body,
      });
    } catch (error) {
      if (attempt + 1 >= maxAttempts) {
        throw new Error(`Network request failed after ${maxAttempts} attempts: ${error?.message || "unknown network error"}`);
      }
      const delay = retryDelayMs({ attempt, now, random });
      logger(`Network error on attempt ${attempt + 1}; retrying in ${delay} ms.`);
      await sleep(delay);
      continue;
    }

    if (response.status === 200 || response.status === 202) {
      logger(`OpenBot accepted delivery ${deliveryId} (HTTP ${response.status}); acceptance does not confirm routine completion.`);
      return { accepted: true, status: response.status, attempts: attempt + 1 };
    }

    if (response.status !== 429 && response.status !== 503) {
      throw new Error(`OpenBot rejected delivery ${deliveryId} with HTTP ${response.status}; response body omitted.`);
    }

    if (attempt + 1 >= maxAttempts) {
      throw new Error(`OpenBot returned HTTP ${response.status}; exhausted ${maxAttempts} attempts.`);
    }

    const delay = retryDelayMs({
      attempt,
      retryAfter: response.headers?.get?.("retry-after") || "",
      now,
      random,
    });
    logger(`HTTP ${response.status} on attempt ${attempt + 1}; retrying in ${delay} ms.`);
    await sleep(delay);
  }

  throw new Error(`OpenBot did not accept delivery after ${maxAttempts} attempts.`);
}

export async function dispatchAgentSpecs({
  env = process.env,
  runGit = execFileSync,
  readFile = readFileSync,
  fetchImpl = fetch,
  sleep,
  logger = console.log,
  now = Date.now,
  random = Math.random,
} = {}) {
  const { url, secret } = validateWebhookConfig(env);
  const { GITHUB_EVENT_BEFORE: before = "", GITHUB_SHA: after, GITHUB_REPOSITORY: repository,
    GITHUB_RUN_ID: runId, GITHUB_RUN_ATTEMPT: runAttempt } = env;

  if (!after || !repository || !runId || !runAttempt) {
    throw new Error("Required GitHub event metadata is missing.");
  }

  const paths = getChangedSpecPaths({ before, after, runGit });
  if (paths.length === 0) {
    logger("No changed agent spec JSON files to send.");
    return { sent: 0 };
  }

  for (const file of paths) {
    const spec = JSON.parse(readFile(file, "utf8"));
    const body = JSON.stringify({
      type: "agent.spec.updated",
      occurredAt: new Date(now()).toISOString(),
      data: { repository, path: file, commit: after, spec },
    });
    if (Buffer.byteLength(body, "utf8") > MAX_EVENT_BYTES) {
      throw new Error(`Spec event for ${file} exceeds OpenBot's 64 KiB limit.`);
    }

    const pathHash = createHash("sha256").update(file).digest("hex").slice(0, 20);
    const deliveryId = `spec-${after}-${pathHash}-${runId}-${runAttempt}`;
    await sendWithRetry({ url, secret, deliveryId, body, fetchImpl, sleep, logger, now, random });
  }

  return { sent: paths.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  dispatchAgentSpecs().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
