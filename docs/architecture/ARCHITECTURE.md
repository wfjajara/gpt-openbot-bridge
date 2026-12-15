# Architecture — gpt-openbot-bridge

## Execution routing and evidence boundaries — reconciliation 2026-12-15

The bridge has separate transport, acknowledgement, routing, execution and result-publication stages:

1. **Transport:** GitHub Actions sends a signed `agent.spec.updated` event to the configured OpenBot webhook.
2. **Acknowledgement:** `gpt-spec-hook` validates/acknowledges receipt. HTTP 200/202 and ACK do not mean the requested task ran.
3. **Target routing:** `execution_target` controls the executor. `OPENBOT_DIRECT` is reserved for an actual OpenBot runtime/agent turn; `ORCA_LOCAL` is eligible for the local fallback dispatcher.
4. **Local fallback:** current `scripts/dispatch-claim.mjs` separates `orca` and `openbotDirect` queues and never claims `OPENBOT_DIRECT`. It uses a dedicated executor clone, claim ledger and one local OpenCode session for an eligible `ORCA_LOCAL` item. This is not the OpenBot runtime and must not be reported as a direct agent turn.
5. **Result publication:** the producer records the result pair and append-only STATUS row. Interpret `done` together with executor identity, target, full spec SHA and execution evidence; target mismatch means the requested target remains unsatisfied.

The live `gpt-spec-watch` active state and interval are not inferable from repository code or result publication. A local UI readback recorded `active=1` on 2026-12-13; older text records paused; the interval result says 180 s remained and 60 s was not applied. Current UI state is **NOT VERIFIED** until read back directly.


Documento vivo de arquitetura. Decisoes datadas ficam em
`docs/reports/`; este arquivo descreve o estado atual e o plano adotado.

## O que o repo e

Uma ponte de entrega **repo → OpenBot**: specs de agentes versionadas como
JSON em `agents/specs/` sao entregues, com assinatura HMAC, para a rotina
externa `gpt-spec-hook` do OpenBot. O repo e a fonte da verdade das specs;
o OpenBot e uma derivacao a jusante (falha de entrega nunca bloqueia merge
de spec — eventos falhos viram artefato de run para replay).

## Componentes (codigo proprio, ~330 linhas)

| Componente | Onde | Papel |
|---|---|---|
| Transporte assinado | `scripts/openbot-webhook.mjs` (86l) | `getWebhookConfig` (HTTPS-only, sem credencial embutida, secrets so via env) + `postSignedEvent` (HMAC-SHA256 sobre `timestamp.deliveryId.body`, retry so em 503 com delays 1s/2s, 429 fail-fast para proteger quota, timeout 10s por tentativa). Testado com fetch/sleep/now injetados. |
| Orquestracao de entrega | `scripts/notify-openbot.mjs` + step fino em `.github/workflows/openbot-spec.yml` | Descoberta de specs alteradas (`git diff --diff-filter=AMR` ou `ls-files` em replay), parse JSON, envelope `{type, occurredAt, data:{repository,path,commit,spec}}`, limite 64 KiB, `deliveryId` por run, coleta de falhas → artefato com scrub de URLs. Extraido na Fase 1 (2026-12-13) e coberto por `test/notify-openbot.test.mjs`. |
| Specs (dados) | `agents/specs/*.json` (11) | Contratos de tarefa/teste para o OpenBot. Contrato aditivo no gate `verify.mjs` desde a Fase 2 (2026-12-13); fixture em `test/fixtures/exemplo.json`. |
| Results (dados) | `results/*.json` + `STATUS.md` | Resultados publicados pelo executor correspondente ao `execution_target`: runtime OpenBot para `OPENBOT_DIRECT` ou dispatcher local para `ORCA_LOCAL`, conforme contrato v1 e índice append-only em `docs/operations/return-contract.md`. |
| Testes | `test/openbot-webhook.test.mjs` + `test/notify-openbot.test.mjs` (24 testes) | Config/HTTPS, 200/202, 429 fail-fast, retry 503, vetor HMAC exato, redirect nao seguido, orquestracao com IO injetado e scrub de URLs. |
| Gate local | `scripts/verify.mjs` + `package.json` | Estrutura + parse das specs + testes (desde 2026-12-12). |
| Vigia local | `scripts/watch-bridge.mjs` (agendado no Orca, 1 min) | Detecta retorno novo/pendência comparando specs × `results/STATUS.md` em `origin/main` (fetch só leitura); log append-only no Dropbox operacional. Não executa nem commita. |
| Notificação de retorno | `.github/workflows/notify-result.yml` | Push em `results/` posta no webhook do secret `BRIDGE_NOTIFY_WEBHOOK_URL` se configurado; sem secret, só warning no job. |
| Camada API (Opção C) | `scripts/openai-bridge.mjs` + integração no vigia | Resumo em português de cada resultado novo via Responses API (1 chamada limitada por resultado); sem chave/saldo/falha → fallback transparente ao loop GitHub. Chave só no `.env` local ignorado. |

## Jornada de uma spec (estado real observado)

1. Autor edita/comita JSON em `agents/specs/` e faz push em `main`.
2. `openbot-spec.yml` dispara (paths `agents/specs/**`): seleciona arquivos
   alterados vs `github.event.before`, monta envelope assinado e posta no
   webhook. `200/202` = aceito (ou deduplicado), nao concluido.
3. O webhook (`gpt-spec-hook`) so valida e responde (ACK; nao executa a
   tarefa). A execucao/retorno depende do `execution_target`: `OPENBOT_DIRECT`
   exige turno real no runtime OpenBot; `ORCA_LOCAL` pode ser atendido pelo
   dispatcher local. O polling `gpt-spec-watch` e um mecanismo externo
   documentado historicamente, mas seu estado atual de UI nao esta verificado
   e ele nao substitui a evidencia de turno exigida para `OPENBOT_DIRECT`.
   A publicação do resultado deve identificar o executor real e seguir o
   contrato em `docs/operations/return-contract.md`.
4. Falha de entrega: warning + artefato `openbot-failed-events.json`;
   recuperacao = `workflow_dispatch` (replay de todas as specs atuais).

## Opcoes de arquitetura avaliadas (raio-x 2026-12-12)

| Opcao | Resumo | Veredito |
|---|---|---|
| **A — Workflow-como-produto + extracao** | Manter o GitHub Actions, extrair a orquestracao do heredoc para `scripts/notify-openbot.mjs` puro/injetavel e testavel; workflow vira casca fina. | **Adotada.** Zero infra nova, preserva "git e a verdade", reversivel por revert. |
| B — Servico standalone | Servidor/funcao dedicada com fila/DLQ, dedupe persistido por conteudo, API de replay. | So com gatilho objetivo (falha recorrente alta, volume/latencia). Custo de ops desproporcional a ~150 linhas proprias e 6 specs. A Fase 1 e pre-requisito que nao se perde. |
| C — So padronizar | Corrigir dispatch/pins/env/gate sem extrair. | Insuficiente: deixa a causa-raiz (logica em string YAML sem teste). E a Fase 0 da Opcao A. |

## Plano adotado (fases test-guarded, reversiveis)

- **Fase 0 — guardrails + bugfix (aplicada 2026-12-12):** `.nvmrc`=24 com
  `setup-node` nos dois workflows; `package.json` + `scripts/verify.mjs`;
  fix do replay (`before` vazio = todas as specs); triggers do workflow de
  teste incluindo `main`; timeout por tentativa no fetch; `.env.example`
  anotado; `.gitignore` de credenciais.
- **Fase 1 — extrair orquestracao:** testes de caracterizacao primeiro
  (selecao de paths, envelope golden, fronteira 64 KiB, `deliveryId`,
  sucesso parcial), depois mover para `scripts/notify-openbot.mjs` com
  dependencias injetadas e modo dry-run; workflow passa a chamar o script.
  A branch remota `fix/event-driven-webhook-hardening-2026-12-07` tem um
  molde dessa extracao (`send-agent-specs.mjs`), mas com politica inferior
  (retenta 429) — usar como referencia, nao mergear como esta.
- **Fase 2 — contrato de spec (aplicada 2026-12-13):** contrato aditivo no
  gate `verify.mjs` (valido em PR pelo workflow de teste): `status`
  obrigatorio em toda spec; `id`/`version`/`purpose`/timestamp obrigatorios
  em specs novas, com gaps legados allowlisted como WARN; propriedades
  adicionais permitidas, sem enum de `status` nem formato de data.
  **Decisoes:** (a) delecao NAO emite evento — mantido `--diff-filter=AMR`;
  a ausencia e resolvida pelo polling (spec fora do diretorio nao e
  pendente) e o historico fica no STATUS append-only; reavaliar
  `agent.spec.deleted` so se o receptor confirmar suporte ao tipo de evento.
  (b) `deliveryId` segue run-scoped (`spec-<sha>-<pathHash>-<runId>-<attempt>`)
  porque o replay manual depende de IDs novos; content-addressed so apos
  confirmar chave/TTL de dedupe no OpenBot. Fixture `exemplo.json` movida
  para `test/fixtures/`.
- **Fase 3 (condicional):** reavaliar a Opcao B somente com gatilho objetivo.

## Invariantes a preservar

- Segredos so em Actions secrets; nunca em spec/commit/log de body.
- Entrega e best-effort com artefato: status `200/202` nao afirma
  conclusao; correlacao spec->result = par (`spec_path`, `spec_sha`) no
  `results/STATUS.md` (o `deliveryId` so existe no log do job).
- 429 nao se retenta (quota compartilhada); 503 retenta no maximo 2x.
- Git e a verdade: apagar spec nao notifica por desenho (decisao Fase 2; ausencia resolvida pelo polling, historico no STATUS).
