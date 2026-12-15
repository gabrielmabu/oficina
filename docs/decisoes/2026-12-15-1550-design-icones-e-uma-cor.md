# Proposta de design: ícones de um conjunto só e uma cor de destaque (2026-12-15 15:50)

**Problema, pelos números do juiz cego** (rodada `2026-12-15-1544-dev`, 2 juízes + tira-teima; 21 "não atende" no total):
- "Ícones de UM mesmo conjunto dão contexto às ações e às informações": **não atende em 4 de 4 telas**.
- "Uma cor de destaque só, usada nas ações principais e no que está ativo": **não atende em 3 telas** (Pátio,
  Ordem de serviço, Aprovação) — laranja nos botões, mas também verde no WhatsApp e nas bordas de "pronto", vermelho
  no "Tirar", e as etiquetas Peça/Mão de obra em azul e laranja.
- Observação (sem número): na página do cliente o botão de aprovar está colado no total.

**Régua consultada:** biblioteca de padrões do loop (acabamento visual, M3: ênfase e cor de destaque) e a guia web
`form-factor-adaptation` (alvos de toque, largura mínima).

**Plano, em passos pequenos:**
1. (design) Um conjunto de ícones só: Lucide (licença ISC, livre), copiados como SVG em linha, recoloridos com
   `currentColor` — carro na placa, chave inglesa na mão de obra, engrenagem na peça, WhatsApp/mensagem nos botões de
   falar com o cliente, check na aprovação, mais no "+ Nova OS". Sem rede: os SVGs ficam no repositório.
2. (design) Uma cor de destaque só (o laranja): botões principais e etapa ativa. O verde e o vermelho saem dos
   botões e das bordas (o botão do WhatsApp vira o principal laranja quando é a ação da etapa; "Tirar" vira botão
   neutro com ícone de lixeira); as etiquetas Peça e Mão de obra ficam neutras, diferenciadas pelo ícone.
3. Respiro de 16px entre o total e o botão de aprovar.

**Número que vai mudar:** "não atende" do item de ícones de 4 → 0 telas, e do item de cor de destaque de 3 → 0;
o total do juiz de 21 para 14 ou menos (sem contar os 4 itens de TV que saem com a troca de padrão da página do
cliente para `null`).

Decidido pelo loop — o dono pode trocar em `produto.decidido_pelo_dono`.

**Veredito (2026-12-15 21:50, juiz da rodada `2026-12-15-1843-dev`):** acertou em parte. Nas 4 telas da medida
anterior, o "não atende" caiu de 21 pra 11 (prometido: 14 ou menos) — acertou. Ícones: de 4 telas pra 1 (a Nova
ordem ainda não tem ícone nos campos) — não chegou a 0. Uma cor de destaque: de 3 telas pra 2 (Pátio e Ordem de
serviço: o juiz ainda vê o laranja e o azul de etapa como dois destaques) — não chegou a 0.
