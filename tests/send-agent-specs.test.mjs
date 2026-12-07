import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import {
  validateWebhookConfig,
  retryDelayMs,
  sendWithRetry,
  dispatchAgentSpecs,
} from "../scripts/send-agent-specs.mjs";

const baseEnv = {
  OPENBOT_WEBHOOK_URL: "https://hooks.example.test/openbot/events",
  OPENBOT_WEBHOOK_SECRET: "test-secret-only",
};

test("requires an explicit webhook URL and does not fall back", () => {
  assert.throws(
    () => validateWebhookConfig({ OPENBOT_WEBHOOK_SECRET: "test-secret-only" }),
    /OPENBOT_WEBHOOK_URL is required/
  );
});

test("rejects malformed, insecure, or decorated webhook URLs", () => {
  for (const url of ["not-a-url", "http://hooks.example.test/x", "https://user:pass@hooks.example.test/x", "https://hooks.example.test/x extra"]) {
    assert.throws(
      () => validateWebhookConfig({ ...baseEnv, OPENBOT_WEBHOOK_URL: url }),
      /OPENBOT_WEBHOOK_URL/
    );
  }
});

test("uses bounded exponential backoff with deterministic jitter", () => {
  assert.equal(retryDelayMs({ attempt: 0, random: () => 0 }), 1000);
  assert.equal(retryDelayMs({ attempt: 1, random: () => 0 }), 2000);
  assert.equal(retryDelayMs({ attempt: 2, random: () => 0 }), 4000);
  assert.equal(retryDelayMs({ attempt: 0, retryAfter: "120", random: () => 0 }), 60000);
});

test("accepts HTTP 200/202 and signs each request", async () => {
  for (const status of [200, 202]) {
    let captured;
    const result = await sendWithRetry({
      url: baseEnv.OPENBOT_WEBHOOK_URL,
      secret: baseEnv.OPENBOT_WEBHOOK_SECRET,
      deliveryId: "delivery-test",
      body: '{"type":"test"}',
      now: () => 1_700_000_000_000,
      fetchImpl: async (url, options) => {
        captured = { url, options };
        return { status, headers: { get: () => null } };
      },
      logger: () => {},
      sleep: async () => assert.fail("must not sleep for accepted responses"),
    });
    const expected = createHmac("sha256", baseEnv.OPENBOT_WEBHOOK_SECRET)
      .update(`1700000000.delivery-test.{"type":"test"}`)
      .digest("hex");
    assert.equal(captured.options.headers["X-OpenBot-Signature"], `sha256=${expected}`);
    assert.equal(result.status, status);
    assert.equal(result.attempts, 1);
  }
});

test("retries 429 and 503 with backoff, then stops on acceptance", async () => {
  const statuses = [429, 503, 202];
  const waits = [];
  let calls = 0;
  const result = await sendWithRetry({
    url: baseEnv.OPENBOT_WEBHOOK_URL,
    secret: baseEnv.OPENBOT_WEBHOOK_SECRET,
    deliveryId: "retry-test",
    body: "{}",
    random: () => 0,
    fetchImpl: async () => ({ status: statuses[calls++], headers: { get: () => null } }),
    sleep: async (ms) => waits.push(ms),
    logger: () => {},
  });
  assert.equal(result.status, 202);
  assert.equal(result.attempts, 3);
  assert.deepEqual(waits, [1000, 2000]);
});

test("caps retries at four attempts and does not retry other 4xx responses", async () => {
  let calls = 0;
  await assert.rejects(
    sendWithRetry({
      url: baseEnv.OPENBOT_WEBHOOK_URL,
      secret: baseEnv.OPENBOT_WEBHOOK_SECRET,
      deliveryId: "exhaust-test",
      body: "{}",
      fetchImpl: async () => ({ status: (++calls, 503), headers: { get: () => null } }),
      sleep: async () => {},
      logger: () => {},
      random: () => 0,
    }),
    /exhausted 4 attempts/
  );
  assert.equal(calls, 4);

  calls = 0;
  await assert.rejects(
    sendWithRetry({
      url: baseEnv.OPENBOT_WEBHOOK_URL,
      secret: baseEnv.OPENBOT_WEBHOOK_SECRET,
      deliveryId: "bad-request-test",
      body: "{}",
      fetchImpl: async () => ({ status: (++calls, 400), headers: { get: () => null } }),
      sleep: async () => {},
      logger: () => {},
    }),
    /HTTP 400/
  );
  assert.equal(calls, 1);
});

test("dispatches only changed spec JSON files through an injected mock; no network call", async () => {
  let requestCount = 0;
  const result = await dispatchAgentSpecs({
    env: {
      ...baseEnv,
      GITHUB_EVENT_BEFORE: "abc123",
      GITHUB_SHA: "def456",
      GITHUB_REPOSITORY: "owner/repo",
      GITHUB_RUN_ID: "123",
      GITHUB_RUN_ATTEMPT: "1",
    },
    runGit: () => "agents/specs/agent-a.json\0README.md\0agents/specs/sub/agent-b.json\0",
    readFile: (file) => JSON.stringify({ agent: file }),
    fetchImpl: async () => {
      requestCount += 1;
      return { status: 202, headers: { get: () => null } };
    },
    sleep: async () => {},
    logger: () => {},
    now: () => 1_700_000_000_000,
  });
  assert.equal(result.sent, 2);
  assert.equal(requestCount, 2);
});
