# Backlog

A corrida pega o primeiro item aberto da Prioridade alta; vazia a alta, o da média; vazias as duas, o da baixa.
`[ ]` aberto · `[~]` fazendo · `[x]` feito (com a data e o commit) · `[!]` bloqueado (pede serviço pago, chave,
cadastro ou decisão do dono — a linha diz o quê).

## Prioridade alta

- [x] (2026-12-15, commit da rodada 5) (design) Ícones de um conjunto só (Lucide, ISC) e uma cor de destaque (o laranja) nas 4 telas, e respiro entre o total e o botão de aprovar — ver `docs/decisoes/2026-12-15-1550-design-icones-e-uma-cor.md`. Serve: tarefas 1 a 4. Pronto quando: o juiz cego marca "ícones" e "uma cor de destaque" como atende em todas as telas, e o e2e confere um ícone em cada tela ("ícones de um conjunto só").
- [x] (2026-12-15, commit da rodada 2) Mandar o orçamento pelo WhatsApp: botão na OS que abre o WhatsApp do cliente (link wa.me, sem chave) com placa, itens e total. Serve: tarefa 4. Pronto quando: o e2e confere o link com o telefone e o total certos ("manda orçamento pelo WhatsApp").
- [x] (2026-12-15, commit da rodada 3) Aviso de "carro pronto" pelo WhatsApp quando a OS vai pra Pronto, com o valor a pagar. Serve: tarefa 4. Pronto quando: o e2e confere o texto do link na OS pronta.
- [x] (2026-12-15, commit da rodada 4) Página do cliente pra aprovar o orçamento num link (sem login, com um código difícil de adivinhar na URL), que registra a aprovação com data e hora e move a OS pra Em execução. Serve: tarefa 4. Pronto quando: teste da rota e e2e "cliente aprova o orçamento pelo link"; a prova vai pro capacidades.json (aprovacao-link).
- [x] (2026-12-15, commit da rodada 6) Histórico pela placa: buscar a placa no pátio e ver as OS anteriores do veículo (data, km, total, itens). Serve: tarefa 5. Pronto quando: e2e "histórico do veículo pela placa"; a prova vai pro capacidades.json (historico-placa).
- [x] (2026-12-15, commit da rodada 7) Ver as OS entregues (hoje elas somem do pátio): uma aba "Entregues" com as dos últimos 30 dias. Serve: tarefa 3. Pronto quando: e2e confere a OS entregue na aba.
- [ ] (produto) Estoque de peças: cadastro simples com quantidade, e a peça do orçamento baixa do estoque quando a OS vai pra execução. Serve: tarefa 2. Pronto quando: teste da rota e e2e "estoque de peças"; a prova vai pro capacidades.json (estoque-pecas).

## Prioridade média

- [ ] (produto) OS e orçamento pra imprimir ou salvar em PDF (folha de impressão do navegador, sem serviço de fora). Serve: tarefa 2. Pronto quando: e2e confere a folha de impressão com itens e total (impressao-os).
- [ ] (produto) Caixa da oficina: marcar a OS como paga (dinheiro, Pix, cartão) ao entregar, e o total recebido no dia. Pronto quando: teste e e2e (financeiro).
- [ ] (produto) Relatório do mês: faturamento, número de OS, ticket médio, serviços mais feitos. Pronto quando: teste e e2e (relatorios).
- [ ] Desfazer a remoção de um item do orçamento (toque errado com a mão suja). Pronto quando: e2e "desfaz remoção de item".

## Prioridade baixa

- [ ] (produto) Checklist de entrada com fotos do veículo (inspecao-fotos).
- [ ] (produto) Agenda de entrada de veículos (agenda).
- [ ] (produto) Lembrete de revisão pelo histórico (lembrete-revisao).
- [ ] Login quando houver mais de um usuário na oficina (dono e mecânicos).
- [!] Emissão de NF-e e NFS-e — precisa de certificado digital e cadastro na SEFAZ/prefeitura; decisão e custo do dono.

## Ideias pra pesquisar (a rotina de produto preenche)

- Tabela de tempo padrão de serviço (horas por serviço) pra sugerir a mão de obra.
