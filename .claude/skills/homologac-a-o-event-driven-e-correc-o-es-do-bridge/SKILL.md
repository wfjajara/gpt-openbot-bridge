---
name: Homologação Event-Driven e correções do bridge
description: Conduz a homologação da arquitetura Event-Driven OpenBot Communication e acompanha as três correções pendentes do repo `wfjajara/gpt-openbot-bridge`, com critérios de aceite e sem enviar eventos reais. Use quando o usuário pedir homologação, auditoria de correções, checklist de aceite ou status do bridge AIO.
---

# Homologação Event-Driven e correções do bridge

Objetivo: transformar a aprovação política da arquitetura em evidência verificável, sem disparar eventos reais ao `signal.openbot.run`.

## Contexto canônico

- Arquitetura **Event-Driven OpenBot Communication**: aprovada pelo CEO humano.
- Repo: `wfjajara/gpt-openbot-bridge`.
- Webhook: `gpt-spec-hook`, filtro `repository: wfjajara/gpt-openbot-bridge`.
- Rotina `gpt-spec-watch` do AG-21: pausada. Não reativar como parte desta skill.

## Limites

1. Somente leitura e registro nesta skill. Não aplicar código automaticamente.
2. Não enviar evento real ao webhook em nenhuma etapa de teste.
3. Não reativar rotina, não mexer em credenciais, mandatos ou config global.
4. Toda mudança no repo depende de decisão explícita do usuário.

## As três correções pendentes

| # | Correção | Critério de aceite |
|---|---|---|
| 1 | Remover fallback de URL hardcoded | Nenhuma URL fixa no código; config vem de fonte única e falha de forma explícita se ausente |
| 2 | Corrigir limite e condição de retry | `429` e `503` tratados com políticas distintas; limite respeitado; sem loop infinito |
| 3 | Preparar testes locais sem eventos reais | Testes rodam com mock/dry-run; nenhum request chega ao `signal.openbot.run` |

## Passo 1 — Estatus

Para cada correção: ler o repo (via GitHub MCP, `gh` ou arquivos locais), verificar se foi aplicada e registrar evidência (arquivo, linha, diff ou ausência).

Usar `PRONTO` somente com evidência. `PENDENTE` quando ausente. `NÃO COMPROVADO` quando não foi possível ler.

## Passo 2 — Checklist de homologação

- [ ] Decisão do CEO registrada nesta conversa.
- [ ] Correção 1 aplicada e evidenciada.
- [ ] Correção 2 aplicada e evidenciada.
- [ ] Correção 3 aplicada e evidenciada.
- [ ] Nenhum evento real enviado.
- [ ] `gpt-spec-watch` permanece pausada.

Se algum item falhar, classificar como **INCOMPLETO** e listar o que falta. Não usar "VERIFICADO" sem evidência.

## Passo 3 — Separação de autoridade

| Categoria | O que entra |
|---|---|
| Já autorizado pelo CEO | Homologação da arquitetura; aplicação das 3 correções |
| Ainda depende de decisão | Reativação de `gpt-spec-watch`; envio de evento real; mudança de filtro do webhook |

## Saída

Tabela com correção, status, evidência e critério de aceite. Depois, veredito: **PRONTO / INCOMPLETO / BLOQUEADO**, seguido da lista explícita de pendências e de quem decide cada uma.
