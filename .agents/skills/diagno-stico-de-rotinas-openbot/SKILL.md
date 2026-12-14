---
name: Diagnóstico de rotinas OpenBot
description: Diagnostica rotinas e webhooks do OpenBot, localizando a rotina
  correta entre agentes e validando configuração e execução. Use quando houver
  dúvida sobre ausência, falha ou configuração de rotinas/webhooks.
---

## Procedimento

1. **Delimitar o escopo do diagnóstico**
   - Identifique a rotina, webhook, evento, repositório ou agente mencionado pelo usuário.
   - Defina o escopo de busca: agente atual, agente citado pelo usuário e demais agentes relevantes; quando houver dúvida, cubra todos os agentes disponíveis.
   - **Regra:** Não assuma que a rotina pertence ao agente atual, porque rotinas e webhooks podem estar configurados em outro agente.

2. **Inventariar rotinas além do workspace**
   - Use `openbot.list_routines` para listar rotinas do agente atual e dos demais agentes no escopo. Inspecione tanto rotinas comuns quanto rotinas de webhook retornadas.
   - Se útil, verifique o workspace por artefatos relacionados, mas trate-o apenas como evidência complementar.
   - **Regra:** Não limite a busca ao workspace nem às rotinas do agente atual, porque ausência local não comprova ausência da rotina no OpenBot.

3. **Localizar a rotina candidata**
   - Compare nome, `eventType`, filtro/condições, repositório alvo e URL do webhook.
   - Ponto de decisão: se houver várias candidatas, selecione a que corresponde ao evento e filtro esperados; se nenhuma corresponder, reporte ausência informando exatamente quais agentes e rotinas foram consultados.
   - **Regra:** Não conclua ausência sem explicitar o escopo pesquisado, porque a conclusão precisa ser auditável e reproduzível.

4. **Confirmar configuração e execução**
   - Para a rotina encontrada, confirme: agente/dono, nome, status ativo/inativo, `eventType`, filtro/condições, URL do webhook e status da última execução (momento, resultado e motivo, quando disponível).
   - Ponto de decisão: se a rotina existir mas a última execução tiver falhado, distinga falha de configuração da rotina de falha de execução/runtime.
   - **Regra:** Não trate a existência da rotina ou da URL como validação ponta a ponta, porque configuração externa e execução podem estar incorretas mesmo com a rotina ativa.

5. **Declarar limites da verificação**
   - Liste explicitamente o que não foi verificado por falta de acesso ou evidência, como: secret do webhook, eventos configurados no serviço externo, entregas recentes, permissões/instalação do app e credenciais.
   - Ponto de decisão: se um item crítico não puder ser verificado, indique o bloqueio e o próximo passo objetivo para validação.
   - **Regra:** Não afirme que um item externo está correto sem evidência observada, porque ausência de verificação não equivale a configuração válida.

## Formato do resultado

- Apresente um diagnóstico curto e objetivo.
- Inclua: escopo pesquisado, rotina encontrada ou ausente, agente/dono, `eventType`, filtro/condições, URL, status ativo/inativo e última execução.
- Separe claramente: **O que está acontecendo**, **O que está errado ou faltando** e **O que não foi verificado**.
- Recomende apenas o próximo passo mínimo necessário, sem executar alterações não solicitadas.

## Verificação

- Confirme que a busca cobriu o agente atual e os agentes relevantes ou citados.
- Confirme que toda rotina reportada inclui dono, `eventType`, filtro, URL e status da última execução quando disponíveis.
- Confirme que itens sem evidência estão marcados como **NÃO VERIFICADO**.
- Confirme que a conclusão distingue ausência de rotina, erro de configuração e falha de execução.
