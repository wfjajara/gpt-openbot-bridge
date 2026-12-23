# Resultado: corrigir-secret-webhook-openbot-2026-12-13

## Resultado
failed

## Resumo
Falha ao sincronizar OPENBOT_WEBHOOK_SECRET: o endpoint signal.openbot.run rejeita entregas com HTTP 401. O secret_ciphertext no banco do OpenBot está como placeholder (PLACEHOLDER_NEED_REAL_ENCRYPTION) e o método de criptografia não pôde ser determinado. Sem evidência de webhook aceito, homologação não declarada.

## Evidências
- Entrega do webhook: HTTP 401 Unauthorized
- secret_ciphertext no banco OpenBot: PLACEHOLDER_NEED_REAL_ENCRYPTION (placeholder)
- Webhook GitHub: criado (URL signal.openbot.run, evento push)
- Secrets GitHub: OPENBOT_WEBHOOK_URL e OPENBOT_WEBHOOK_SECRET confirmados
- Método de criptografia: não determinado no código local
- Fluxo principal (GitHub Actions → HMAC POST): continua operacional, independente do webhook do GitHub

## Pendências (dependem de intervenção externa)
- Configurar o secret real no endpoint signal.openbot.run (painel do OpenBot/CLI com suporte a webhooks)
- Reexecutar teste controlado do workflow após configuração
- Confirmar HTTP 200/202 no log do Actions e receipt no OpenBot
- Homologação da perna webhook pendente até evidência de aceitação