# Resultado: auditoria-controles-secret-scanning-push-protection-dependabot-aio-digital-office-2026-12-14

## Resultado
failed

## Resumo
Bloqueado: o repositório wfjajara/aio-digital-office não está clonado localmente e os endpoints da API GitHub não puderam ser consultados. Secret Scanning, Push Protection e Dependabot não verificados.

## Evidências
- Repositório aio-digital-office: não clonado localmente
- Endpoints GitHub API: não acessíveis via ferramentas locais
- Secret Scanning: NÃO VERIFICADO
- Push Protection: NÃO VERIFICADO
- Dependabot Alerts: NÃO VERIFICADO
- Dependabot Security Updates: NÃO VERIFICADO
- Restrição cumprida: sim (read-only, sem alteração de configurações)

## Pendências
- Usar gh api GET ou GitHub MCP para consultar endpoints de segurança
- Verificar GET /repos/{owner}/{repo} para security_and_analysis
- Verificar GET /repos/{owner}/{repo}/vulnerability-alerts
- Verificar GET /repos/{owner}/{repo}/automated-security-fixes