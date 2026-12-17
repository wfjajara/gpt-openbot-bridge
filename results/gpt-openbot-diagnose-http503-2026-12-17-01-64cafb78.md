# Resultado: gpt-openbot-diagnose-http503-2026-12-17-01 (64cafb78)

## Resultado
- **Status:** `done`

## Resumo
O HTTP 503 no run `50126126550` (`2026-12-17T18:27:11Z`) ocorreu porque a instancia local do OpenBot estava offline desde `13:46:08Z` e so reiniciou as `18:29:12Z` (2 minutos apos a entrega). O endpoint local de automacao esta saudavel agora, `gpt-spec-hook` nao consta nas rotinas atuais de `AG-21`, e a spec `43d7858d` ja foi concluida via polling (`49dc1de`).

## Evidencias
- **Causa confirmada do HTTP 503:** `main.log` registra `Quitting: tray.` em `2026-12-17T13:46:08.575Z` (shutdown com timeouts ate `13:46:42.695Z`) e nenhuma atividade ate `2026-12-17T18:29:12.459Z` (`WARN [main] The previous run did not quit cleanly (quit_timeout, lt10m, 0 crash dumps)`). Com `"server":false`, o tunel/gateway externo retorna 503 quando o app local esta parado.
- **Instabilidade apos reinicio:** Novo reinicio para update em `18:34:11.862Z`–`18:39:01.853Z`; em seguida `drain-scheduler` falhou para `AG-21` com `Model not found: openrouter/scaledown/toolcall:free` (`18:42:34Z`–`18:43:30Z`) e `usage-limit` (`18:43:44Z`–`19:24:14Z`).
- **Endpoint e rotinas:** Endpoint local respondeu HTTP `401` sem token e HTTP `200` com Bearer (`19:35Z`). `AG-21` possui `gpt-spec-watch` (`active: true`, 3 min) e `AG-21 — saúde semanal do bridge` (`active: true`). A rotina `gpt-spec-hook` nao aparece em `AG-21`.
- **Evento original e fila:** O webhook de `43d7858d` nao chegou as `18:27:11Z`, mas `gpt-spec-watch` processou e concluiu a spec no commit `49dc1de`. Em `19:29Z`, `ops-status.mjs` mostrava `canal1=2`, `canal2=1` (`ORCA_LOCAL`), `failed_pairs=12`, `quota=44`, `database_locked=4`.
- **Canal Orca -> OpenBot CLI:** `orca --version` = `1.4.312` e `opencode_processes=2`.
- **Correcao recomendada (nao aplicada):** Manter o OpenBot/receptor always-on, recriar/validar `gpt-spec-hook` em `AG-21` e remover referencia a `scaledown/toolcall:free`.
- **Condicoes para replay seguro:** Endpoint online (`2xx`), `gpt-spec-hook` ativo com modelo valido e par ausente no `STATUS.md` (replay de `43d7858d` dispensado pois ja foi concluido via polling).

## Pendencias
- Nenhuma neste diagnostico read-only.