# Proposta de design: ícones no histórico da placa (2026-12-16 05:44)

**Problema, pelos números do juiz cego** (rodada `2026-12-16-0244-dev`, 2 juízes + tira-teima; 15 "não atende"):
"Ícones de UM mesmo conjunto dão contexto às ações e às informações" **não atende no Histórico da placa** — é a única
tela que ainda é só texto: data e km, OS e etapa, relato e o que foi feito, sem nenhum ícone.

**Régua:** biblioteca de padrões do loop (acabamento visual: ícones de um conjunto só) — os mesmos Lucide (ISC) que o
resto do app já usa.

**Plano, em passos pequenos:**
1. (design) No cartão de cada visita: calendário na data e km, o ícone do relato antes da queixa e a chave (mão de
   obra) antes do que foi feito; no cabeçalho, o ícone de cliente antes do nome.

**Número que vai mudar:** "ícones" no Histórico de 1 → 0 telas que não atendem; o total do juiz de 15 → 14 ou menos.

Decidido pelo loop — o dono pode trocar em `produto.decidido_pelo_dono`.

**Veredito (2026-12-16, juiz da rodada `2026-12-16-0744-dev`, 2 juízes + tira-teima):** acertou. "Ícones" no
Histórico da placa de 1 → 0 telas que não atendem; o total do juiz de 15 → 11 (prometido: 14 ou menos).
