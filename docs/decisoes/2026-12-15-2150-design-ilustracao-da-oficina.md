# Proposta de design: ilustração da oficina nos pontos de respiro (2026-12-15 21:50)

**Problema, pelos números do juiz cego** (rodada `2026-12-15-1843-dev`, 2 juízes + tira-teima; 24 "não atende" em 7 telas):
"Tem ilustração vetorial no TEMA do negócio, na cor da marca, nos pontos de respiro (vazio, boas-vindas, sucesso)"
**não atende em 7 de 7 telas** — é o item que mais se repete. Também sobram: ícones na Nova ordem (1 tela) e
duas cores de destaque no Pátio e na OS (o azul-claro das etapas compete com o laranja).

**Régua:** biblioteca de padrões do loop (acabamento visual) — ilustração só de graça e de licença livre, ou SVG
feito na rodada.

**Plano, em passos pequenos:**
1. (design) Três ilustrações SVG feitas na rodada, em traço simples nas cores da marca (azul-marinho, laranja e
   cinza): um carro no elevador (pátio vazio e estoque vazio), uma chave e um check (orçamento aprovado, na página do
   cliente), e uma prancheta (nova ordem, no alto do formulário). Ícones Lucide nos rótulos da Nova ordem (placa,
   cliente, relato). As etapas do pátio deixam o azul-claro e ficam neutras; só "Aguardando aprovação" e "Pronto"
   (as que pedem ação) ficam em laranja.
2. Mostrar a ilustração do carro no elevador no alto do pátio quando ele estiver vazio, e uma versão pequena no
   cabeçalho da página do cliente (identidade: o nome "Rampa" também entra lá).

**Número que vai mudar:** "ilustração" de 7 → 3 telas que não atendem ou menos (pátio, nova ordem, aprovação e
estoque passam a ter); ícones de 1 → 0; cor de destaque de 2 → 0; o total do juiz de 24 → 18 ou menos.

Decidido pelo loop — o dono pode trocar em `produto.decidido_pelo_dono`.
