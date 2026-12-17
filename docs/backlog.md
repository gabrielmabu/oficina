# Backlog

A corrida pega o primeiro item aberto da Prioridade alta; vazia a alta, o da média; vazias as duas, o da baixa.
`[ ]` aberto · `[~]` fazendo · `[x]` feito (com a data e o commit) · `[!]` bloqueado (pede serviço pago, chave,
cadastro ou decisão do dono — a linha diz o quê).

## Prioridade alta

- [x] (2026-12-17, commit da rodada 25) (produto) Produção por mecânico — primeiro pedaço: na OS, escolher quem fez o serviço (o nome digitado uma vez vira opção nas próximas), e no relatório do mês a mão de obra e os carros de cada mecânico. Serve: tarefa 3. Pronto quando: teste da rota (OS com mecânico, relatório somando por mecânico, só serviço — peça não entra) e e2e "produção por mecânico"; aí comissao-mecanico vira "parcial" no capacidades.json com essa prova (a comissão em % fica pro segundo pedaço).
- [x] (2026-12-16, commit da rodada 23; a regra dos 6 meses — os 10 mil km viraram o segundo pedaço) (produto) Lembrete de revisão — primeiro pedaço: lista dos carros cuja última visita entregue passou de 6 meses (ou 10 mil km, pela troca de óleo), com o botão "Lembrar pelo WhatsApp" e "marcar na agenda". Serve: tarefa 4. Pronto quando: teste da rota e e2e "lembrete de revisão"; aí lembrete-revisao vira "tem" no capacidades.json com essa prova.
- [x] (2026-12-16, commit da rodada 21) (arquitetura) Dividir antes dos 600: `test/api.test.js` em os/dinheiro/estoque, `public/app.js` em app + telas-dinheiro, o caixa e o relatório de `lib/oficina.js` em `lib/dinheiro.js` — sem mudar comportamento — ver `docs/decisoes/2026-12-16-0941-dividir-antes-dos-600.md`. Pronto quando: maior arquivo ≤400 linhas, nenhum acima de 500, e os mesmos testes verdes (34 + 47).
- [x] (2026-12-16, commit da rodada 19) (produto) Relatório do mês — segundo pedaço: escolher outro mês (voltar e avançar) e ver as 5 peças que mais saíram, além dos serviços. Serve: tarefa 3. Pronto quando: teste da rota com o mês escolhido e e2e "relatório de outro mês"; aí relatorios vira "tem" no capacidades.json com essa prova.
- [x] (2026-12-16, commit da rodada 17) (design) Ícones no histórico da placa: calendário na data e km, relato antes da queixa, chave antes do que foi feito, cliente no cabeçalho (Lucide, ISC) — ver `docs/decisoes/2026-12-16-0544-design-historico-com-icones.md`. Pronto quando: o e2e confere os ícones no histórico ("histórico do veículo pela placa") e o juiz marca "ícones" no Histórico.
- [x] (2026-12-16, commit da rodada 15) (produto) Relatório do mês — primeiro pedaço: na aba Entregues, o mês corrente em números (faturado, carros entregues, ticket médio) e os 5 serviços mais feitos, com o mês anterior ao lado pra comparar. Serve: tarefa 3. Pronto quando: teste da rota e e2e "relatório do mês"; aí relatorios vira "parcial" no capacidades.json com essa prova.
- [x] (2026-12-16, commit da rodada 14) (design) Estoque compacto: hoje cada peça ocupa 94 a 118px em 327px (nome comprido em duas linhas, "Acabando · mínimo · preço" ao lado dos botões ± de 48px). Tentar: nome e quantidade numa linha, o toque na peça abre o ajuste (−, +, preço). Pronto quando: e2e "listas compactas" mede a peça ≤72px e o juiz marca "lista compacta" no Estoque.
- [x] (2026-12-16, commit da rodada 13; Pátio e Entregues ≤72px, o Estoque virou o item de baixo) (design) Listas compactas: cartão de uma linha e meia no Pátio, Entregues e Estoque (placa e valor; modelo · cliente · etapa numa linha só), ≤72px em 327px, com uma ação só por item — ver `docs/decisoes/2026-12-16-0200-design-listas-compactas.md`. Pronto quando: o juiz cego marca "lista compacta" como atende nas 3 telas, e o e2e mede a altura do cartão ("listas compactas").
- [x] (2026-12-15, commit da rodada 9) (design) Ilustração da oficina (SVG feito na rodada, nas cores da marca) no pátio vazio, na nova ordem, na página do cliente e no estoque vazio; ícones nos rótulos da Nova ordem; etapas neutras com só o laranja nas que pedem ação; nome "Rampa" na página do cliente — ver `docs/decisoes/2026-12-15-2150-design-ilustracao-da-oficina.md`. Pronto quando: o juiz cego marca "ilustração" como atende em 4 telas a mais, e o e2e confere a ilustração ("ilustração da oficina").
- [x] (2026-12-15, commit da rodada 5) (design) Ícones de um conjunto só (Lucide, ISC) e uma cor de destaque (o laranja) nas 4 telas, e respiro entre o total e o botão de aprovar — ver `docs/decisoes/2026-12-15-1550-design-icones-e-uma-cor.md`. Serve: tarefas 1 a 4. Pronto quando: o juiz cego marca "ícones" e "uma cor de destaque" como atende em todas as telas, e o e2e confere um ícone em cada tela ("ícones de um conjunto só").
- [x] (2026-12-15, commit da rodada 2) Mandar o orçamento pelo WhatsApp: botão na OS que abre o WhatsApp do cliente (link wa.me, sem chave) com placa, itens e total. Serve: tarefa 4. Pronto quando: o e2e confere o link com o telefone e o total certos ("manda orçamento pelo WhatsApp").
- [x] (2026-12-15, commit da rodada 3) Aviso de "carro pronto" pelo WhatsApp quando a OS vai pra Pronto, com o valor a pagar. Serve: tarefa 4. Pronto quando: o e2e confere o texto do link na OS pronta.
- [x] (2026-12-15, commit da rodada 4) Página do cliente pra aprovar o orçamento num link (sem login, com um código difícil de adivinhar na URL), que registra a aprovação com data e hora e move a OS pra Em execução. Serve: tarefa 4. Pronto quando: teste da rota e e2e "cliente aprova o orçamento pelo link"; a prova vai pro capacidades.json (aprovacao-link).
- [x] (2026-12-15, commit da rodada 6) Histórico pela placa: buscar a placa no pátio e ver as OS anteriores do veículo (data, km, total, itens). Serve: tarefa 5. Pronto quando: e2e "histórico do veículo pela placa"; a prova vai pro capacidades.json (historico-placa).
- [x] (2026-12-15, commit da rodada 7) Ver as OS entregues (hoje elas somem do pátio): uma aba "Entregues" com as dos últimos 30 dias. Serve: tarefa 3. Pronto quando: e2e confere a OS entregue na aba.
- [x] (2026-12-15, commit da rodada 8) (produto) Estoque de peças — primeiro pedaço: aba Estoque com cadastro, + e − da quantidade e aviso de "acabando" (e2e "estoque de peças").
- [x] (2026-12-15, commit da rodada 10) (produto) Baixa do estoque pela OS: no orçamento, escolher a peça do estoque (preenche descrição e preço), e a quantidade sai do estoque quando a OS vai pra execução (volta se a OS voltar pro orçamento). Serve: tarefa 2. Pronto quando: teste da rota e e2e "baixa do estoque pela OS"; aí estoque-pecas vira "tem" no capacidades.json.
- [x] (2026-12-16, commit da rodada 11) (produto) Caixa da oficina — primeiro pedaço: ao entregar, marcar como foi pago (dinheiro, Pix, cartão ou fiado) e ver na aba Entregues o recebido e o que ficou fiado. Serve: tarefa 3. Pronto quando: teste da rota e e2e "caixa da oficina"; aí financeiro vira "parcial" no capacidades.json.
- [x] (2026-12-16, commit da rodada 12) (produto) Caixa do dia: o que entrou hoje por forma de pagamento, e a lista de quem está devendo (fiado) com o WhatsApp pra cobrar. Serve: tarefa 3. Pronto quando: e2e "caixa do dia"; aí financeiro pode virar "tem".

## Prioridade média

- [ ] (produto) Produção por mecânico — segundo pedaço: a comissão de cada mecânico em % da mão de obra (o dono põe o % uma vez), com o valor a pagar no relatório do mês. Serve: tarefa 3. Pronto quando: teste da rota com 2 mecânicos de % diferentes e e2e "comissão do mecânico"; aí comissao-mecanico vira "tem".
- [x] (2026-12-16, commit da rodada 24) (produto) Lembrete de revisão — segundo pedaço: pelos 10 mil km da troca de óleo (o km da última visita + a média de km por mês do próprio carro, pelas visitas dele), com "passou de X km" no cartão. Serve: tarefa 4. Pronto quando: teste da rota com um carro de 2 visitas que rodou 10 mil km em 4 meses e e2e "lembrete de revisão" conferindo o km.
- [x] (2026-12-16, commit da rodada 16) (produto) OS e orçamento pra imprimir ou salvar em PDF (folha de impressão do navegador, sem serviço de fora). Serve: tarefa 2. Pronto quando: e2e confere a folha de impressão com itens e total (impressao-os).
- [x] (2026-12-16, commit da rodada 18) Desfazer a remoção de um item do orçamento (toque errado com a mão suja). Pronto quando: e2e "desfaz remoção de item".

## Prioridade baixa

- [x] (2026-12-16, commit da rodada 20) (produto) Checklist de entrada com fotos do veículo (inspecao-fotos): combustível, riscos e avarias que já tinha e até 8 fotos reduzidas no celular; sai na folha de impressão.
- [x] (2026-12-16, commit da rodada 22) (produto) Agenda de entrada de veículos (agenda): marcar dia e hora, confirmar pelo WhatsApp, "chegou" abre a OS, desmarcar pergunta antes; hoje na agenda aparece no pátio.
- [ ] Login quando houver mais de um usuário na oficina (dono e mecânicos).
- [!] Emissão de NF-e e NFS-e — precisa de certificado digital e cadastro na SEFAZ/prefeitura; decisão e custo do dono.

## Ideias pra pesquisar (a rotina de produto preenche)

- Tabela de tempo padrão de serviço (horas por serviço) pra sugerir a mão de obra.
