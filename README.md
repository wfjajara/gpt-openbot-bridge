# GPT–OpenBot bridge

## Operational state reconciliation — 2026-12-15

**Current-state qualification:** repository records disagree about the OpenBot UI state of `gpt-spec-watch`. A local readback on 2026-12-13 records `active=1`; another historical paragraph below says paused. A later result reports the polling interval remained 180 seconds and the requested 60-second change was not applied. No newer direct UI readback is included in this repository snapshot. Therefore the current active/paused state and interval are **NOT VERIFIED**; do not use either historical statement as a live-state assertion.

The channels are distinct: GitHub Actions sends the signed webhook and `gpt-spec-hook` acknowledges/validates; neither HTTP 200/202 nor webhook ACK proves execution. `OPENBOT_DIRECT` requires an actual OpenBot runtime/agent turn; `ORCA_LOCAL` may use the local fallback dispatcher. The current `scripts/dispatch-claim.mjs` explicitly excludes `OPENBOT_DIRECT` from local claims. A polling result or producer ACK alone does not prove that the named agent's own turn ran.


Agent specs live in `agents/specs/` as JSON files. A push to `main` that
changes one of those files triggers `.github/workflows/openbot-spec.yml`.
The workflow **parses** the JSON and enforces the 64 KiB envelope limit,
then includes the spec in a signed `agent.spec.updated` event and sends it
to the OpenBot webhook (`gpt-spec-hook` routine). The local
`scripts/verify.mjs` gate additionally checks required spec fields,
including `status`, new-spec fields and `execution_target`, with legacy
allowlists. See
[`docs/architecture/ARCHITECTURE.md`](docs/architecture/ARCHITECTURE.md)
for components, the real delivery journey, and the planned evolution.

## Layout (own product vs vendored runtime)

- `scripts/openbot-webhook.mjs` — signed transport (HMAC, bounded retry).
- `scripts/verify.mjs` — local gate (`npm run verify`).
- `test/` — isolated unit tests (injected fetch/sleep/now, no network).
- `agents/specs/` — specs (data; every JSON here triggers real delivery).
- `results/` — OpenBot return files, written by the external OpenBot side;
  `results/STATUS.md` is the append-only index of processed results (see
  [`docs/operations/return-contract.md`](docs/operations/return-contract.md)).
- `docs/` — index in [`docs/README.md`](docs/README.md); operations docs
  (backlog, verification, env baseline, AIOX runtime) are living docs.
- `.aiox-core/`, `.claude/`, `.agents/`, … — vendored AIOX runtime snapshots
  managed by the installer; do not hand-edit (see
  [`docs/operations/aiox-runtime.md`](docs/operations/aiox-runtime.md)).

## Quickstart / verification

**Prerequisite:** Node.js 24 (pinned in `.nvmrc`; CI uses the same pin).
Zero dependencies — nothing to install.

```bash
npm test          # unit tests only (node --test test/*.test.mjs)
npm run verify    # structure + spec JSON parse + tests (the local gate)
```

GitHub Actions executes again (since 2026-12-13 the test workflow runs
green on `main`); the local gate above remains the pre-push signal. Do not
report "CI green" without an executed run — check `gh run list`.

## Required GitHub Actions secrets

Add these in **Settings → Secrets and variables → Actions**:

- `OPENBOT_WEBHOOK_URL`: the endpoint shown by the `gpt-spec-hook` routine.
- `OPENBOT_WEBHOOK_SECRET`: the routine's signing secret.

Never put either value in a spec, commit, or chat message. OpenBot must be
online to receive the event. A `200` or `202` means the request was
accepted or deduplicated, not that the routine finished; check the routine
history for its result. Undelivered events are preserved as a run artifact
(`openbot-failed-events`); recover by re-running the workflow manually
(`workflow_dispatch` replays every current spec).

## Delivery channels and current state

This repo owns the **webhook push** channel. Result publication is
target-specific: `OPENBOT_DIRECT` must be satisfied by an actual OpenBot
runtime turn; `ORCA_LOCAL` may use the local fallback dispatcher. The
historical statement that `gpt-spec-watch` is the sole result producer is
not current authority. Roles, the result@1 schema and the append-only
`results/STATUS.md` index are defined in
[`docs/operations/return-contract.md`](docs/operations/return-contract.md);
the free-GPT loop protocol is in
[`docs/operations/gpt-loop.md`](docs/operations/gpt-loop.md) and the local
Orca commander protocol in
[`docs/operations/orca-commander.md`](docs/operations/orca-commander.md).
Historical UI-state records conflict; see the dated operational reconciliation at the top of this README. Current active/paused state is NOT VERIFIED without a fresh OpenBot UI readback.

Do not include credentials or API keys in agent specs. The workflow sends
each changed spec to OpenBot, where it is passed to the configured model
provider.

## Documentation

- [Docs index](docs/README.md) · [Backlog](docs/operations/backlog.md) ·
  [Verification](docs/operations/verification.md)
- [Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md) ·
  [Security (reporting)](SECURITY.md)
