6 pulos não aconteceram antes desta run. Motivo (OpenBot): "Skipped: the last run had not finished". O que o usuário perdeu: acumulo de specs pendentes porque as runs anteriores não terminaram antes do próximo disparo agendado. O que mudar: garantir que cada execução termine completamente antes do próximo horário agendado, para evitar que runs subsequentes sejam puladas.

Esta run: sem specs pendentes — todas as specs em results/STATUS.md já têm linha correspondente. Rotina encerrada em silêncio conforme contrato passo 3.

- spec_id: nenhuma (todas processadas)
- status: todas registradas com linha em STATUS.md
- arquivos gravados: nenhum (rotina silenciosa, passo 3 do contrato)
- sha do commit de retorno: não houve

Próximo passo: rotina continuará monitorada no próximo horário agendado. Para evitar novos pulos, assegure-se de que cada execução termine completamente antes do próximo disparo programado.