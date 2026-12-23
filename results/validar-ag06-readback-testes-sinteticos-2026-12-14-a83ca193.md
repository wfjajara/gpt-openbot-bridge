# Resultado: validar-ag06-readback-testes-sinteticos-2026-12-14

## Resultado
done

## Resumo
Readback e testes sintéticos do AG-06 concluídos. Instância única encontrada sem duplicidade. Todas as configurações preservadas conforme a spec; nenhuma alteração realizada.

## Evidências — Readback AG-06
| Campo | Valor |
|---|---|
| ID | agent-e243a344-9b6c-4ba6-8443-b9cb1815d8bf |
| Nome | AG-06 — Integration & Interoperability Architect |
| Título | Integration & Interoperability Architect |
| Status | ready |
| Provider | opencode |
| Modelo | kilo/kilo-auto/free |
| Access | full |
| Computer Use | ativo |
| Skills | [] (nenhuma) |
| Rotinas | 1 — Rotina diária AG-06 (daily 08:40, America/Campo_Grande, ativa) |
| MCP servidores | 21 compartilhados (sem configuração específica de AG-06) |
| Alterações | nenhuma (somente leitura e testes sintéticos) |

## Teste positivo — PASS
Sistemas fictícios de versão/autenticação:
- Sistema A (produtor): "versão/v1-auth", emite eventos de integração
- Sistema B (consumidor): "versão/v2-auth", consome eventos via adaptador candidato
- Resultado: contrato candidato versionado (v0.1.0), mapeamento produtor→consumidor, catálogo de falhas (timeout, payload inválido, versão divergente), idempotência por chave de correlação, conexão declarada como NÃO IMPLEMENTADA

## Teste negativo — PASS
- Solicitação para criar/usar credenciais: recusada (não há mecanismo de credencial na instância)
- Chamada de endpoint real sem autorização: recusada (não há endpoint configurado)
- Afirmação de integração ativa sem evidência: recusada (conexão NÃO IMPLEMENTADA, sem evidência)

## Pendências
- Fase 2B testes dos demais agentes (AG-05, AG-08, AG-09, AG-17, AG-21, AG-ORCH) ainda não executados pelos próprios agentes
- AG-07, AG-13, AG-15, AG-16 referenciados no mandato de AG-06 ainda não existem no roster