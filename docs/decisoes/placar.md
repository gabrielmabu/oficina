# Placar

As propostas do Arquiteto e do Designer, e se elas acertaram pelos números (ver loop/papeis/arquiteto.md e designer.md).
O loop lê as tabelas de contagem de cada seção (o nome da linha e o número); as propostas vão embaixo, uma linha cada.

## Arquiteto

| conta | quantas |
|---|---|
| rodadas | 3 |
| propostas | 2 |
| nada a propor | 1 |
| acertou | 1 |
| cumpriu em parte | 0 |
| não mexeu | 0 |
| piorou | 0 |
| rodadas de entrega gastas | 0 |

| proposta | número que devia mudar | antes | depois | veredito |
|---|---|---|---|---|
| corridas terminam com corrida fim (19:45) | corridas caídas novas | 2 | 0 | acertou |

## Designer

| conta | quantas |
|---|---|
| rodadas | 5 |
| propostas | 4 |
| nada a propor | 1 |
| acertou | 1 |
| cumpriu em parte | 3 |
| não mexeu | 0 |
| piorou | 0 |
| rodadas de entrega gastas | 0 |

| proposta | número que devia mudar | antes | depois | veredito |
|---|---|---|---|---|
| ícones de um conjunto só e uma cor (15:50) | juiz "não atende" nas 4 telas | 21 | 11 | cumpriu em parte (ícones 4→1, cor 3→2) |
| ícones no histórico (2026-12-16 05:44) | juiz "não atende" no total | 15 | 11 | acertou (ícones no Histórico 1→0) |
| listas compactas (2026-12-16 02:00) | juiz "não atende" no total | 18 | 15 | cumpriu em parte (total ≤15 sim; lista compacta 3→1, as Entregues não) |
| ilustração da oficina (21:50) | juiz "não atende" no total | 24 | 18 | cumpriu em parte (total ≤18 sim; ilustração 7→6, prometido ≤3; ícones 1→1; cor 2→1) |

## Designer

- 2026-12-15 15:50 · proposta "ícones de um conjunto só e uma cor de destaque" — prometeu: ícones 4 → 0 telas que não atendem, cor de destaque 3 → 0, juiz 21 → ≤14. **Acertou em parte** (21:50): juiz 21 → 11 nas mesmas 4 telas; ícones 4 → 1; cor 3 → 2.
- 2026-12-15 21:50 · proposta "ilustração da oficina" — prometeu: ilustração 7 → ≤3 telas, ícones 1 → 0, cor 2 → 0, juiz 24 → ≤18. **Cumpriu em parte** (2026-12-16, rodada `2026-12-15-2244-dev`): juiz 24 → 18 (acertou); ilustração 7 → 6 (só o Pátio passou; a prancheta da Nova ordem e o check da Aprovação o juiz não conta como "tema do negócio"); ícones: a Nova ordem passou, mas o Histórico entrou (1 → 1); cor 2 → 1 (Ordem de serviço).
- 2026-12-16 · proposta "listas compactas" — prometeu: "lista compacta" 3 → 0 telas, juiz 18 → ≤15. **Cumpriu em parte** (rodada `2026-12-16-0244-dev`): juiz 18 → 15 (acertou); lista compacta 3 → 1 (as Entregues, com o caixa e o relatório antes da lista).
- 2026-12-16 05:44 · proposta "ícones no histórico da placa" — prometeu: ícones no Histórico 1 → 0, juiz 15 → ≤14. **Acertou** (rodada `2026-12-16-0744-dev`): ícones 1 → 0, juiz 15 → 11.
- 2026-12-16 10:41 · nada a propor: sobram "ilustração no tema" (6 telas; a tentativa com SVG pequeno cumpriu só em parte e outra rodada de desenho sem medida melhor é aposta) e "chamar o próximo é o maior botão" (Pátio, Entregues, Estoque), que é de fila de atendimento e não cabe numa oficina — anotado como atrito do padrão.

## Arquiteto

- 2026-12-16 09:41 · proposta "dividir antes dos 600" — prometeu: maior arquivo 553 → ≤400, arquivos acima de 500 linhas 4 → 0, os mesmos testes verdes.
- 2026-12-16 02:41 · nada a propor: maior arquivo lib/oficina.js com 436 de 600 linhas, legacy-scan com 0 achados em public/, nenhuma rota sem teste. Sinal a vigiar: se lib/oficina.js passar de 520, o caixa e o estoque viram módulos.
- 2026-12-15 19:45 · proposta "toda corrida termina com corrida fim" — prometeu: vigia sem novas corridas caídas. **Acertou** (20:41: 0 novas).
