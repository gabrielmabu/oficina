# Proposta de design: listas compactas (2026-12-16 02:00)

**Problema, pelos números do juiz cego** (rodada `2026-12-15-2244-dev`, 2 juízes + tira-teima; 18 "não atende" em 7 telas):
"A lista é compacta: dá pra ver vários itens numa tela de celular sem rolar" **não atende em 3 telas** (Pátio,
Entregues, Estoque) — o juiz conta só 2 a 3 cartões por tela: cada cartão tem 3 a 4 linhas, com a queixa em duas.
"Cada item tem UMA ação principal destacada" também falha nas mesmas 3 telas.

**Régua:** biblioteca de padrões do loop (painel-operador) e a guia web `form-factor-adaptation` (alvo de 48px,
largura de 327px). Ilustração (6 telas) fica de fora: o juiz não aceitou SVG pequeno e genérico, e outra rodada de
desenho sem medida melhor é aposta.

**Plano, em passos pequenos:**
1. (design) Cartão de uma linha e meia nas três listas: placa e valor na 1ª linha; modelo · cliente · etapa/forma na
   2ª, numa linha só com reticências; a queixa sai do cartão do pátio (fica na OS). Altura do cartão ≤ 72px em 327px.
2. A ação do item (abrir a OS; no estoque, os botões ±) vira um só alvo destacado à direita, com o ícone de seta.

**Número que vai mudar:** "lista compacta" de 3 → 0 telas que não atendem; o total do juiz de 18 → 15 ou menos.

Decidido pelo loop — o dono pode trocar em `produto.decidido_pelo_dono`.

**Veredito (2026-12-16, juiz da rodada `2026-12-16-0244-dev`, 2 juízes + tira-teima):** cumpriu em parte. O total do
juiz caiu de 18 pra 15 (prometido: 15 ou menos) — acertou. "Lista compacta": de 3 telas pra 1 — o Pátio e o Estoque
passaram; as Entregues não, porque o caixa do dia, quem deve e o relatório do mês vêm antes da lista.
