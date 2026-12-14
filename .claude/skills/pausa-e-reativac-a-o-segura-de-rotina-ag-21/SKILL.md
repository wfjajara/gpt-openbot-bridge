---
name: Pausa e reativação segura de rotina AG-21
description: Pausa ou reativa a rotina `gpt-spec-watch` do AG-21 sem disparar eventos reais nem mexer em credenciais. Exige critério explícito e confirmação antes de qualquer `active:true`. Use quando o usuário pedir para pausar, reativar ou revisar o estado da rotina do AG-21 ou do webhook `gpt-spec-hook`.
---

# Pausa e reativação segura de rotina AG-21

Objetivo: controlar o ciclo de vida da rotina `gpt-spec-watch` do AG-21 com evidência, sem efeitos colaterais.

## Identidade canônica

| Campo | Valor esperado |
|---|---|
| Agente | `AG-21 | GitHub Integration & Communication Agent` |
| agent_id | `agent-86cc7020-dba8-4ef1-9dbc-63a094555756` |
| Rotina | `gpt-spec-watch` |
| routine_id | `1d54842a-6054-4596-b871-719a46eeab32` |
| Webhook | `gpt-spec-hook` (`active: true`) |
| Repo monitorado | `wfjajara/gpt-openbot-bridge` |

Se qualquer valor divergir, pare e reporte. Não opere sobre uma rotina identificada por ambiguidade.

## Regras duras

1. **Nunca** enviar evento real ao webhook durante diagnóstico ou teste.
2. **Nunca** reativar (`active:true`) sem critério explícito do usuário e confirmação de ação.
3. **Nunca** excluir agente, rotina ou webhook.
4. **Nunca** alterar mandato, Skills, MCPs, credenciais, provider ou modelo.
5. `nextRunAt` preenchido com `active:false` **não** agenda execução. Não interprete como pendente de disparo.

## Passo 1 — Readback (sempre, antes de qualquer ação)

Listar rotinas do agente e registrar:

- `active`
- `updatedAt`
- `lastRun` (`status`, `at`)
- `nextRunAt`
- texto da instrução
- `trigger` (intervalo e âncora)
- estado do `gpt-spec-hook`

Apresentar em tabela. Marcar claramente se houve execução posterior à última pausa.

## Passo 2 — Pausar (quando pedido)

1. Confirmar identidade canônica.
2. Aplicar `active:false` somente à rotina automática.
3. Registrar `updatedAt` anterior e posterior.
4. Fazer readback e apresentar evidência.
5. Manter webhook inalterado.

## Passo 3 — Reativar (somente com autorização explícita)

Antes de qualquer mudança, verificar **todos**:

- [ ] Critério de reativação foi dado pelo usuário nesta conversa.
- [ ] Não há erro de cota de modelo free na última execução sem resolução.
- [ ] Correções pendentes do repo `wfjajara/gpt-openbot-bridge` foram aplicadas, ou o usuário aceitou reativar sem elas.
- [ ] Nenhum evento real será enviado como teste.

Se algum item falhar, reportar e parar. Se passarem, pedir confirmação com `ask_ui` (card) antes de `active:true`. Depois, readback imediato.

## Saída

| Campo | Conteúdo |
|---|---|
| Estado anterior | `active`, `lastRun`, `updatedAt` |
| Ação | Pausada / reativada / nenhuma |
| Estado posterior | readback com timestamp |
| Webhook | inalterado / estado lido |
| Bloqueios | o que impediu a ação |

Nunca declarar "testado" sem execução real observada. Nunca inventar horário de última execução.
