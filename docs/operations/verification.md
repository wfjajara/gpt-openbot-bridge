# Verification — gpt-openbot-bridge

## Evidence boundary — reconciliation 2026-12-15

The local gate validates repository structure, JSON syntax/contracts as implemented in `scripts/verify.mjs`, result indexing and unit tests. In particular, current code checks the additive spec fields (`status`, new-spec fields and `execution_target` with legacy allowlists) and result@1 required fields/status. Therefore the older blanket statement below that spec validation is syntax-only is stale and superseded by this clarification.

These checks do **not** execute the OpenBot runtime, start an agent turn, validate a runtime run/turn ID, prove handoff/ACK between agents, or establish the live state of OpenBot UI routines. Unit tests of the local dispatcher/bridge prove only the tested local code paths. They do not prove that an `OPENBOT_DIRECT` spec was executed by OpenBot.

For direct execution acceptance, require the exact spec path + full SHA, declared `execution_target=OPENBOT_DIRECT`, OpenBot agent identity, runtime run/turn ID, recoverable logs/output and matching executor attribution. A result with `executor=AG-21` as the bridge producer is not by itself proof that the named agent's own turn ran.


## Comandos

```bash
npm test                    # testes unitarios (node --test test/*.test.mjs, isolados)
npm run verify              # gate completo: estrutura + specs/results JSON + STATUS + testes
node scripts/verify.mjs     # equivalente direto
```

## O que o verify cobre

- Arquivos obrigatorios do padrao P1 existem.
- Docs vivas sem mojibake de acento perdido (`?` literal — classe de defeito
  vista em repos irmaos em 2026-12-12).
- Toda spec em `agents/specs/*.json` parseia como JSON; o gate tambem valida `status`, campos obrigatorios das specs novas e `execution_target`, respeitando allowlists legadas.
- Todo result em `results/*.json` parseia e esta indexado em
  `results/STATUS.md`; results com schema `gpt-openbot-bridge/result@1`
  tambem sao checados em campos obrigatorios + enum de status (contrato em
  `docs/operations/return-contract.md`).
- `.env` nao rastreado pelo git.
- `node --test` passa com arquivos explicitos (fetch/sleep/now injetados; sem rede, sem quota). Nota 2026-12-13: argumento de diretorio puro quebra no Node 24 do CI (MODULE_NOT_FOUND) — o verify descobre os arquivos `*.test.*`.

## O que o verify NAO cobre

- Execucao real do webhook contra o OpenBot (consome a rotina/modelo externo).
- A orquestracao dentro de `.github/workflows/openbot-spec.yml` (heredoc
  inline, fora do alcance dos testes ate a Fase 1 extrair o sender).
- Semantica de dominio das specs (por exemplo, se o mandato solicitado e valido ou se a execucao ocorreu corretamente) — o gate valida campos estruturais obrigatorios, nao a correcao funcional do pedido nem o runtime.
- Lado OpenBot (rotinas `gpt-spec-hook`/`gpt-spec-watch`, gravacao de
  `results/`) — produtor externo, nao observavel deste repo (estado lido do
  banco local do OpenBot somente em auditorias pontuais).
- CI remota: voltou a executar em 2026-12-13 (test workflow verde em
  `main`). O workflow de spec entrega best-effort: sucesso do job nao
  afirma conclusao da rotina; nao reportar "loop fechado" sem result
  commitado no STATUS.

## Baseline registrada

- 2026-12-12: 10/10 testes passando (8 blocos + 2 subtestes), Node v26.13.1
  local (dev), Windows 10. Runtime oficial pinado: Node 24 (`.nvmrc` + CI).
- Suites proprias antes desta rodada rodavam so via workflow de teste
  (triggers estreitos, nunca em `main`) — ver backlog.
- 2026-12-13: contrato de retorno v1 + STATUS + protocolos GPT/Orca;
  Actions executando novamente (correcao ao registro de billing de
  2026-12-12).
