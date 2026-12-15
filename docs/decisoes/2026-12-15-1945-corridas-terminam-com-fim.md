# Proposta do arquiteto: toda corrida termina com `corrida fim` (2026-12-15 19:45)

**Sinal (do vigia):** "as últimas 2 corridas terminaram travadas ou caídas (caiu no meio, caiu no meio)". Nenhuma
caiu de verdade: o orquestrador parou as duas por causa do limite semanal de uso do plano perto (a sessão dizia
`allowed_warning`), fez commit e push de tudo, mas não rodou `corrida fim`. O diário de bordo ficou aberto e a
tarefa de hora em hora seguinte leu como queda.

**Opções:** (a) pôr `ciclo.max_rodadas_por_corrida` — não: é decisão do dono, que trava o crédito; (b) fechar toda
corrida com `corrida fim --motivo`, inclusive a parada por limite de uso — escolhida; custo zero.

**Plano:** 1. armadilha nº 1 no `CLAUDE.md` (feito nesta rodada); 2. esta corrida já termina com `corrida fim`.

**Número que vai mudar:** o vigia deixa de acusar "corridas caídas" na próxima corrida (2 caídas → 0 novas).
Saúde do código: nada muda (rotas sem teste 0, arquivos acima de 600 linhas 0). Atrito no loop: o PARTIDA não diz o
que fazer quando o orquestrador para por limite de uso antes da meta.

**Veredito (2026-12-15 20:41):** acertou — a corrida das 20:41 abriu sem RETOMANDO e o `loop proxima` não trouxe sinal do vigia (2 caídas → 0 novas).
