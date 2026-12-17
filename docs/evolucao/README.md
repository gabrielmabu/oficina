# A evolução da Fila Viva

Uma seção por rodada, a mais nova em cima: o que foi identificado, o que foi implementado e os prints
das telas principais naquela versão. No app: `/evolucao`. Gerado por `npm run evolucao` — não edite à mão.

## 2026-12-17 15:44 — Dev + Designer: Produção por mecânico: quem fez o serviço e quanto cada um produziu no mês

Commit `fa82ede (a rodada sobe no commit seguinte)`

**Implementado**

- Na OS, o campo Mecânico depois do andamento (com a lista dos nomes já usados, o mais usado primeiro; vale acertar depois de entregue). No relatório do mês, Produção por mecânico: a mão de obra (peça não entra) e os carros de cada um, sem mecânico marcado por último. Rotas POST /api/os/:id/mecanico e GET /api/mecanicos; teste da rota e e2e produção por mecânico (que agora mede se o exemplo do campo cabe: o primeiro print mostrou 'Nome de quer').

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 2 espaços fora da grade

**Saúde do código:** 3434 linhas · maior arquivo lib/oficina.js (418) · 42 testes do servidor · 28 conferências no navegador · 26 rotas (0 sem teste aparente)

**Código:** +366 −19 em 22 arquivo(s) ([o que mudou](2026-12-17-1544-dev/mudancas.diff))

<img src="2026-12-17-1544-dev/2-os.jpg" width="160" alt="Ordem de serviço"> <img src="2026-12-17-1544-dev/5-historico.jpg" width="160" alt="Histórico da placa"> <img src="2026-12-17-1544-dev/6-entregues.jpg" width="160" alt="Entregues"> <img src="2026-12-17-1544-dev/8-agenda.jpg" width="160" alt="Agenda">

## 2026-12-16 10:44 — Dev + Produto: Hora da revisão pelos km: a média de cada carro avisa a troca de óleo

Commit `50a2523 (a rodada sobe no commit seguinte)`

**Identificado**

- Produto: cobertura 100% (35 de 35) → 97% (35 de 36) com uma capacidade nova no estudo, comissao-mecanico (Una e Actana listam comissão por mecânico); o primeiro pedaço (Produção por mecânico) subiu pra Prioridade alta.

**Implementado**

- O lembrete de revisão agora também pega o carro que, pela média de km por mês dele (das visitas entregues com km), já rodou uns 10 mil km desde a última visita — mesmo antes dos 6 meses. O cartão mostra 'há 3 meses · uns 14.900 km' e a mensagem do WhatsApp fala da troca de óleo. Sem duas visitas com km (ou com km que desceu), vale só a regra dos 6 meses. O exemplo ganhou um Polo de motorista de aplicativo. Teste da rota e e2e lembrete de revisão conferindo o km.

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 2 espaços fora da grade

**Saúde do código:** 3284 linhas · maior arquivo lib/oficina.js (399) · 41 testes do servidor · 27 conferências no navegador · 24 rotas (0 sem teste aparente)

**Código:** +138 −58 em 11 arquivo(s) ([o que mudou](2026-12-16-1044-dev/mudancas.diff))

<img src="2026-12-16-1044-dev/8-agenda.jpg" width="160" alt="Agenda">

## 2026-12-16 09:46 — Dev + Teste: Hora da revisão: quem não volta há 6 meses, com lembrete pelo WhatsApp

Commit `0156f1a (a rodada sobe no commit seguinte)`

**Identificado**

- Teste (persona O curioso): nome com emoji vinha como 'Olá, 😀!' nas 5 mensagens do WhatsApp — issue #2, consertado com primeiroNome e teste que falhava antes. Dev: o cartão do lembrete saía sem moldura, com o modelo e a última visita na mesma linha — e2e agora mede.

**Implementado**

- Na Agenda, a seção Hora da revisão lista os carros cuja última visita entregue passou de 6 meses, sem OS aberta e sem horário marcado (o mais esquecido primeiro), com Lembrar pelo WhatsApp (mensagem pronta) e Marcar na agenda (preenche placa, cliente, telefone e serviço; falta só dia e hora). Rota GET /api/agenda/lembretes, teste da rota e e2e lembrete de revisão.

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 2 espaços fora da grade

**Saúde do código:** 3217 linhas · maior arquivo lib/oficina.js (399) · 40 testes do servidor · 27 conferências no navegador · 24 rotas (0 sem teste aparente)

**Código:** +273 −67 em 19 arquivo(s) ([o que mudou](2026-12-16-0946-dev/mudancas.diff))

<img src="2026-12-16-0946-dev/8-agenda.jpg" width="160" alt="Agenda">

## 2026-12-16 08:45 — Dev + Produto: Agenda de entrada de veículos

Commit `aee47e7 (a rodada sobe no commit seguinte)`

**Identificado**

- Produto: cobertura do ramo 89% → 94% (33 de 35 pontos), essenciais 9 de 9; o lembrete de revisão subiu pra Prioridade alta.

**Implementado**

- Nova aba Agenda: quem vem nos próximos 14 dias, por dia e hora; marcar um horário (dia, hora, placa, cliente, WhatsApp, o que vai fazer); Confirmar pelo WhatsApp com a mensagem pronta; Chegou: abrir a OS já com placa, cliente e o serviço; Desmarcar pergunta antes. No pátio, Hoje na agenda mostra quem vem hoje.

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 2 espaços fora da grade

**Saúde do código:** 3065 linhas · maior arquivo lib/oficina.js (393) · 37 testes do servidor · 26 conferências no navegador · 23 rotas (0 sem teste aparente)

**Código:** +523 −34 em 24 arquivo(s) ([o que mudou](2026-12-16-0845-dev/mudancas.diff))

<img src="2026-12-16-0845-dev/1-patio.jpg" width="160" alt="Pátio"> <img src="2026-12-16-0845-dev/6-entregues.jpg" width="160" alt="Entregues"> <img src="2026-12-16-0845-dev/7-estoque.jpg" width="160" alt="Estoque"> <img src="2026-12-16-0845-dev/8-agenda.jpg" width="160" alt="Agenda">

## 2026-12-16 07:44 — Dev + Designer: Arquivos divididos por assunto

Commit `4373d8f (a rodada sobe no commit seguinte)`

**Implementado**

- Arrumação sem mudar o que o app faz: os testes do servidor viraram os, dinheiro e estoque; as conferências no navegador, ordem, dinheiro e bancada; as telas de Entregues e Estoque saíram de app.js; o dinheiro e os dados de exemplo saíram das regras da oficina. Maior arquivo de 553 para 390 linhas, os mesmos 34 testes e 47 conferências verdes.

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 2 espaços fora da grade

**Saúde do código:** 2762 linhas · maior arquivo lib/oficina.js (391) · 34 testes do servidor · 25 conferências no navegador · 19 rotas (0 sem teste aparente)

**Código:** +1398 −1316 em 19 arquivo(s) ([o que mudou](2026-12-16-0744-dev/mudancas.diff))

## 2026-12-16 06:48 — Dev + Arquiteto: Entrada do veículo com fotos

Commit `6c4b190 (a rodada sobe no commit seguinte)`

**Implementado**

- Na ordem, a seção Entrada do veículo: combustível (reserva a cheio), os riscos e avarias que o carro já tinha, e até 8 fotos tiradas na hora ou da galeria, reduzidas no próprio celular antes de subir. A entrada sai na folha de impressão, junto da assinatura do cliente; entregue, fica como está. A página do cliente não mostra fotos nem avarias.

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 2 espaços fora da grade

**Saúde do código:** 1567 linhas · maior arquivo lib/oficina.js (512) · 34 testes do servidor · 25 conferências no navegador · 19 rotas (0 sem teste aparente)

**Código:** +385 −11 em 17 arquivo(s) ([o que mudou](2026-12-16-0648-dev/mudancas.diff))

<img src="2026-12-16-0648-dev/2-os.jpg" width="160" alt="Ordem de serviço">

## 2026-12-16 05:43 — Dev + Teste: Relatório de outro mês e as peças que mais saíram

Commit `11b9d51 (a rodada sobe no commit seguinte)`

**Identificado**

- Teste: persona Recepcionista com a mão suja — toque duplo no voltar mês volta um mês só; sem defeito, ficou na conferência relatório de outro mês.

**Implementado**

- No relatório da aba Entregues, voltar e avançar o mês (até o de hoje) e as 5 peças que mais saíram, pela quantidade, além dos 5 serviços.

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 2 espaços fora da grade

**Saúde do código:** 1423 linhas · maior arquivo lib/oficina.js (475) · 33 testes do servidor · 24 conferências no navegador · 16 rotas (0 sem teste aparente)

**Código:** +149 −31 em 11 arquivo(s) ([o que mudou](2026-12-16-0543-dev/mudancas.diff))

<img src="2026-12-16-0543-dev/6-entregues.jpg" width="160" alt="Entregues">

## 2026-12-16 04:42 — Dev + Produto: Desfazer o item tirado do orçamento

Commit `d271bdd (a rodada sobe no commit seguinte)`

**Identificado**

- Produto: cobertura do ramo 79% (27,5 de 35 pontos), essenciais 8 de 9; o relatório (essencial, parcial) subiu pra Prioridade alta com o segundo pedaço: outro mês e as peças mais vendidas.

**Implementado**

- Na ordem, tirar um item mostra o aviso Você tirou … com o botão Desfazer (o foco vai direto nele): o toque traz o item de volta com a mesma quantidade, o mesmo valor e a mesma peça do estoque. O aviso some ao desfazer, ao pôr outro item ou ao sair da ordem.

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 2 espaços fora da grade

**Saúde do código:** 1380 linhas · maior arquivo lib/oficina.js (462) · 31 testes do servidor · 23 conferências no navegador · 16 rotas (0 sem teste aparente)

**Código:** +51 −3 em 4 arquivo(s) ([o que mudou](2026-12-16-0442-dev/mudancas.diff))

## 2026-12-16 03:42 — Dev + Teste: Ícones no histórico da placa

Commit `4a0a1fd (a rodada sobe no commit seguinte)`

**Identificado**

- Teste: persona Cliente que volta — a mesma placa digitada rio-2a18, outra queixa comprida, sem telefone e sem modelo: o histórico junta as 3 visitas com a nova em cima, o telefone e o modelo de antes ficam, nada rola de lado em 327px. Sem defeito; virou a conferência cliente que volta.

**Implementado**

- No histórico da placa, cada visita ganhou ícones do mesmo conjunto do resto do app: calendário na data e km, a prancheta antes do relato e a chave antes do que foi feito; o cliente tem ícone no cabeçalho.

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 2 espaços fora da grade

**Saúde do código:** 1360 linhas · maior arquivo lib/oficina.js (462) · 31 testes do servidor · 22 conferências no navegador · 16 rotas (0 sem teste aparente)

**Código:** +31 −5 em 4 arquivo(s) ([o que mudou](2026-12-16-0342-dev/mudancas.diff))

<img src="2026-12-16-0342-dev/5-historico.jpg" width="160" alt="Histórico da placa">

## 2026-12-16 02:44 — Dev + Designer: OS e orçamento pra imprimir ou salvar em PDF

Commit `35396a3 (a rodada sobe no commit seguinte)`

**Implementado**

- Na ordem, o botão Imprimir ou salvar em PDF abre a impressão do navegador com uma folha limpa: o cabeçalho (Orçamento ou Ordem de serviço, o número e a data), o carro, o cliente, o relato, os itens, os totais, a validade do orçamento e a linha da assinatura. Botões, abas e formulário não saem no papel.

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 2 espaços fora da grade

**Saúde do código:** 1358 linhas · maior arquivo lib/oficina.js (462) · 31 testes do servidor · 21 conferências no navegador · 16 rotas (0 sem teste aparente)

**Código:** +56 −3 em 6 arquivo(s) ([o que mudou](2026-12-16-0244-dev/mudancas.diff))

<img src="2026-12-16-0244-dev/2-os.jpg" width="160" alt="Ordem de serviço">

## 2026-12-16 01:43 — Dev + Teste: Relatório do mês

Commit `c7ce80e (a rodada sobe no commit seguinte)`

**Identificado**

- Teste: persona O curioso — serviço de 80 letras sem espaço e com HTML no nome fazia a aba Entregues rolar 445px de lado em 327px (issue #1); consertado com o teste que falhava antes; o HTML aparece como texto.

**Implementado**

- Na aba Entregues, o mês em números (pelo relógio de Brasília, contado pela data da entrega): faturado, carros entregues e ticket médio, com o mês anterior ao lado, e os 5 serviços que mais saíram (o mesmo serviço escrito diferente conta junto).

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 2 espaços fora da grade

**Saúde do código:** 1328 linhas · maior arquivo lib/oficina.js (462) · 31 testes do servidor · 20 conferências no navegador · 16 rotas (0 sem teste aparente)

**Código:** +132 −5 em 10 arquivo(s) ([o que mudou](2026-12-16-0143-dev/mudancas.diff))

<img src="2026-12-16-0143-dev/6-entregues.jpg" width="160" alt="Entregues">

## 2026-12-16 00:42 — Dev + Produto: Estoque compacto

Commit `eb2fd66 (a rodada sobe no commit seguinte)`

**Identificado**

- Produto: cobertura do ramo 66% (23 de 35 pontos), essenciais 7 de 9; o relatório do mês (essencial, 8 de 10 apps) subiu pra Prioridade alta, primeiro pedaço na aba Entregues.

**Implementado**

- No Estoque, cada peça virou uma linha só com o nome e a quantidade (em laranja quando está acabando); o toque na peça abre o mínimo, o preço e os botões − e +. Cada peça fechada cabe em 72px na tela de 327px (antes, 94 a 118px).

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 2 espaços fora da grade

**Saúde do código:** 1280 linhas · maior arquivo lib/oficina.js (437) · 29 testes do servidor · 19 conferências no navegador · 15 rotas (0 sem teste aparente)

**Código:** +35 −16 em 4 arquivo(s) ([o que mudou](2026-12-16-0042-dev/mudancas.diff))

<img src="2026-12-16-0042-dev/7-estoque.jpg" width="160" alt="Estoque">

## 2026-12-15 23:43 — Dev + Arquiteto: Listas compactas no pátio e nas entregues

Commit `2199385 (a rodada sobe no commit seguinte)`

**Implementado**

- Os cartões do Pátio e das Entregues viraram duas linhas curtas (placa e valor; modelo e cliente, ou a forma de pagamento, o dia e o cliente) com uma seta só de abrir, e cabem em 72px na tela de 327px. O relato sai do cartão do pátio e fica na ordem.

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 2 espaços fora da grade

**Saúde do código:** 1269 linhas · maior arquivo lib/oficina.js (437) · 29 testes do servidor · 19 conferências no navegador · 15 rotas (0 sem teste aparente)

**Código:** +38 −14 em 4 arquivo(s) ([o que mudou](2026-12-15-2343-dev/mudancas.diff))

<img src="2026-12-15-2343-dev/1-patio.jpg" width="160" alt="Pátio"> <img src="2026-12-15-2343-dev/6-entregues.jpg" width="160" alt="Entregues">

## 2026-12-15 22:44 — Dev + Designer: Caixa do dia e quem está devendo

Commit `00d5e19 (a rodada sobe no commit seguinte)`

**Implementado**

- Na aba Entregues: quanto entrou hoje (dinheiro, Pix, cartão, pelo relógio de Brasília) e a lista de quem está devendo, do fiado mais antigo, com o botão Cobrar pelo WhatsApp. O fiado recebido depois entra no caixa do dia em que foi pago.

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 2 espaços fora da grade

**Saúde do código:** 1263 linhas · maior arquivo lib/oficina.js (437) · 29 testes do servidor · 18 conferências no navegador · 15 rotas (0 sem teste aparente)

**Código:** +177 −19 em 9 arquivo(s) ([o que mudou](2026-12-15-2244-dev/mudancas.diff))

<img src="2026-12-15-2244-dev/6-entregues.jpg" width="160" alt="Entregues">

## 2026-12-15 21:43 — Dev + Teste: Caixa da oficina: entregar e receber

Commit `91a1226 (a rodada sobe no commit seguinte)`

**Identificado**

- Teste: receber o fiado não pode mudar a data da entrega (senão a OS some ou pula na lista dos 30 dias) — conferido
- Teste: só se paga OS pronta ou entregue; forma desconhecida volta frase inteira
- não dava pra saber quanto entrou nem quem ficou devendo

**Implementado**

- Na OS pronta, 'Entregar ao cliente: como ele pagou?' com Dinheiro, Pix, Cartão e Fiado — o toque já entrega
- Na OS entregue: 'Pago com Pix' ou 'Fiado: R$ 220,00 ainda a receber', com 'Recebi agora'
- Na aba Entregues: Recebido e Fiado (a receber), e a forma em cada carro
- 1 teste de servidor e 1 conferência no navegador

**Pra ver no app:** app/#/os/4 — a Strada pronta: toque em Fiado e veja a aba Entregues

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 2 espaços fora da grade

**Saúde do código:** 1183 linhas · maior arquivo lib/oficina.js (384) · 26 testes do servidor · 17 conferências no navegador · 14 rotas (0 sem teste aparente)

**Código:** +116 −15 em 10 arquivo(s) ([o que mudou](2026-12-15-2143-dev/mudancas.diff))

<img src="2026-12-15-2143-dev/5-historico.jpg" width="160" alt="Histórico da placa"> <img src="2026-12-15-2143-dev/6-entregues.jpg" width="160" alt="Entregues">

## 2026-12-15 20:42 — Dev + Produto: Baixa do estoque pela OS

Commit `89619ad (a rodada sobe no commit seguinte)`

**Identificado**

- Produto: estoque-pecas passa a tem (cobertura 53% → 57%, essenciais 5 → 6); a Prioridade alta ficou vazia e subiu a próxima essencial do estudo: caixa da oficina (financeiro)
- o estoque não sabia das peças usadas nas OS

**Implementado**

- No orçamento, 'Do estoque' escolhe a peça e preenche descrição e preço
- Na execução (pelo botão ou pela aprovação do cliente no link) a quantidade sai do estoque, uma vez só
- Voltar pro orçamento devolve; tirar o item depois da baixa devolve; item novo com a OS andando sai na hora
- O item mostra 'do estoque' ou 'saiu do estoque'
- 2 testes de servidor e 1 conferência no navegador

**Pra ver no app:** app/#/os/1 — escolha uma peça do estoque, toque em 'Cliente aprovou' e veja o Estoque

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 2 espaços fora da grade

**Saúde do código:** 1131 linhas · maior arquivo lib/oficina.js (364) · 25 testes do servidor · 16 conferências no navegador · 13 rotas (0 sem teste aparente)

**Código:** +122 −10 em 7 arquivo(s) ([o que mudou](2026-12-15-2042-dev/mudancas.diff))

<img src="2026-12-15-2042-dev/2-os.jpg" width="160" alt="Ordem de serviço">

## 2026-12-15 19:43 — Dev + Teste: Ilustração da oficina nas telas

Commit `c77acfa (a rodada sobe no commit seguinte)`

**Identificado**

- Teste: o pátio e o estoque vazios (oficina no primeiro dia) nunca tinham sido abertos num teste — agora têm, num servidor sem dados
- o juiz cego achou as 7 telas sem ilustração, a Nova ordem sem ícone e duas cores de destaque

**Implementado**

- Três ilustrações desenhadas pra Rampa (SVG livre, nas cores da marca): carro no elevador (pátio, pátio e estoque vazios), prancheta (nova ordem, cadastro de peça, página do cliente) e orçamento aprovado (depois que o cliente aprova)
- Ícones nos grupos da Nova ordem
- Etapas, contagens e botões secundários em cinza; só o laranja destaca
- 'Rampa' no alto da página do cliente
- 3 conferências no navegador

**Pra ver no app:** app/ — o carro no elevador no pátio; app/aprovar.html?c=demo0000000000000001 — aprove e veja o check

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 2 espaços fora da grade

**Saúde do código:** 1077 linhas · maior arquivo lib/oficina.js (337) · 23 testes do servidor · 15 conferências no navegador · 13 rotas (0 sem teste aparente)

**Código:** +88 −17 em 10 arquivo(s) ([o que mudou](2026-12-15-1943-dev/mudancas.diff))

<img src="2026-12-15-1943-dev/1-patio.jpg" width="160" alt="Pátio"> <img src="2026-12-15-1943-dev/2-os.jpg" width="160" alt="Ordem de serviço"> <img src="2026-12-15-1943-dev/3-nova.jpg" width="160" alt="Nova ordem"> <img src="2026-12-15-1943-dev/4-aprovar.jpg" width="160" alt="Aprovação do cliente"> <img src="2026-12-15-1943-dev/5-historico.jpg" width="160" alt="Histórico da placa"> <img src="2026-12-15-1943-dev/6-entregues.jpg" width="160" alt="Entregues"> <img src="2026-12-15-1943-dev/7-estoque.jpg" width="160" alt="Estoque">

## 2026-12-15 18:43 — Dev + Designer: Estoque de peças (primeiro pedaço)

Commit `fb3a228 (a rodada sobe no commit seguinte)`

**Identificado**

- Designer: juiz cego (2 juízes + tira-teima) — 24 não atendem em 7 telas; a proposta de ícones e uma cor acertou em parte (21 → 11 nas mesmas 4 telas; ícones 4 → 1; cor 3 → 2)
- Designer: ilustração falta nas 7 telas — nova proposta em docs/decisoes/2026-12-15-2150-design-ilustracao-da-oficina.md, primeiro passo no topo da Prioridade alta
- Designer: o histórico estava no padrão 'conteúdo-detalhe', que não se aplica — trocado por null
- peça que acabou só era descoberta com o carro desmontado

**Implementado**

- Aba Estoque ao lado de No pátio e Entregues
- Cadastro de peça com quantidade, mínimo pra avisar e preço
- Botões − e + de 48px; não deixa ficar negativo e diz quanto tem
- As que estão acabando vêm primeiro, com borda laranja e 'Acabando'
- 2 testes de servidor e 1 conferência no navegador

**Pra ver no app:** app/#/estoque — o pneu zerado e o óleo acabando no alto; toque em + e −

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 2 espaços fora da grade

**Saúde do código:** 1037 linhas · maior arquivo lib/oficina.js (337) · 23 testes do servidor · 13 conferências no navegador · 13 rotas (0 sem teste aparente)

**Código:** +207 −12 em 11 arquivo(s) ([o que mudou](2026-12-15-1843-dev/mudancas.diff))

<img src="2026-12-15-1843-dev/1-patio.jpg" width="160" alt="Pátio"> <img src="2026-12-15-1843-dev/6-entregues.jpg" width="160" alt="Entregues"> <img src="2026-12-15-1843-dev/7-estoque.jpg" width="160" alt="Estoque">

## 2026-12-15 17:43 — Dev + Teste: Aba Entregues: as OS dos últimos 30 dias

Commit `4a776a7 (a rodada sobe no commit seguinte)`

**Identificado**

- Teste: o limite de 30 dias conta pela data da entrega — 29 dias e 23 horas aparece, 30 dias e 1 hora sai (relógio de mentira)
- Teste: o e2e da demonstração recarregava a página no meio e perdia a OS criada — agora navega pelo endereço sem recarregar
- a OS entregue sumia do pátio e não dava pra achar

**Implementado**

- Abas 'No pátio' e 'Entregues' no alto do pátio
- Entregues: os carros que saíram nos últimos 30 dias, a mais recente primeiro, com a data da entrega e o total, e quanto foi faturado
- A demonstração ganhou um Argo entregue anteontem

**Pra ver no app:** app/#/entregues — o Argo entregue anteontem; entregue um carro pronto e ele aparece no topo

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 0 espaços fora da grade

**Saúde do código:** 926 linhas · maior arquivo lib/oficina.js (299) · 21 testes do servidor · 12 conferências no navegador · 10 rotas (0 sem teste aparente)

**Código:** +112 −11 em 12 arquivo(s) ([o que mudou](2026-12-15-1743-dev/mudancas.diff))

<img src="2026-12-15-1743-dev/1-patio.jpg" width="160" alt="Pátio"> <img src="2026-12-15-1743-dev/6-entregues.jpg" width="160" alt="Entregues">

## 2026-12-15 16:43 — Dev + Arquiteto: Histórico do veículo pela placa

Commit `de6809e (a rodada sobe no commit seguinte)`

**Identificado**

- Arquiteto: o vigia acusou 2 corridas caídas — não caíram, pararam por limite de uso sem 'corrida fim'; armadilha nº 1 no CLAUDE.md e proposta em docs/decisoes/2026-12-15-1945-corridas-terminam-com-fim.md
- o cliente volta e ninguém lembra o que foi trocado

**Implementado**

- Busca 'Histórico pela placa' no pátio (aceita traço e minúscula)
- Tela do histórico: visitas da mais nova pra mais antiga, com data, km, etapa, relato, peças e serviços, e o total gasto
- Link 'Ver histórico do veículo' na OS
- Placa que nunca veio diz isso em frase inteira
- 2 testes de servidor e 1 conferência no navegador

**Pra ver no app:** app/#/placa/RIO2A18 — as duas visitas do Onix

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 0 espaços fora da grade

**Saúde do código:** 886 linhas · maior arquivo lib/oficina.js (281) · 19 testes do servidor · 11 conferências no navegador · 9 rotas (0 sem teste aparente)

**Código:** +172 −9 em 15 arquivo(s) ([o que mudou](2026-12-15-1643-dev/mudancas.diff))

<img src="2026-12-15-1643-dev/1-patio.jpg" width="160" alt="Pátio"> <img src="2026-12-15-1643-dev/2-os.jpg" width="160" alt="Ordem de serviço"> <img src="2026-12-15-1643-dev/5-historico.jpg" width="160" alt="Histórico da placa">

## 2026-12-15 15:47 — Dev + Teste: Ícones de um conjunto só e uma cor de destaque

Commit `fe97c3b (a rodada sobe no commit seguinte)`

**Identificado**

- Teste: toque duplo em 'Pôr no orçamento' (persona da mão de graxa) — não duplicava; agora tem conferência
- o juiz cego achou as 4 telas sem ícone e 3 com mais de uma cor de destaque

**Implementado**

- Ícones Lucide (licença ISC) em linha: carro na placa, engrenagem na peça, chave na mão de obra, mensagem no WhatsApp, lixeira no Tirar, check na aprovação
- Só o laranja destaca: botão principal e etapa que pede ação; o verde e o vermelho saíram dos botões e etiquetas
- Com o botão do WhatsApp na tela, os de etapa ficam secundários
- Campos opcionais da nova OS dizem '(opcional)'
- Respiro entre o total e o botão de aprovar

**Pra ver no app:** app/#/os/1 — os ícones e um só botão laranja

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 0 espaços fora da grade

**Saúde do código:** 817 linhas · maior arquivo lib/oficina.js (259) · 17 testes do servidor · 10 conferências no navegador · 8 rotas (0 sem teste aparente)

**Código:** +66 −27 em 9 arquivo(s) ([o que mudou](2026-12-15-1547-dev/mudancas.diff))

<img src="2026-12-15-1547-dev/1-patio.jpg" width="160" alt="Pátio"> <img src="2026-12-15-1547-dev/2-os.jpg" width="160" alt="Ordem de serviço"> <img src="2026-12-15-1547-dev/3-nova.jpg" width="160" alt="Nova ordem"> <img src="2026-12-15-1547-dev/4-aprovar.jpg" width="160" alt="Aprovação do cliente">

## 2026-12-15 15:44 — Dev + Designer: Cliente aprova o orçamento pelo link

Commit `924de13 (a rodada sobe no commit seguinte)`

**Identificado**

- Designer: juiz cego (2 juízes + tira-teima) — 21 não atendem; ícones faltam nas 4 telas e há mais de uma cor de destaque em 3; proposta em docs/decisoes/2026-12-15-1550-design-icones-e-uma-cor.md, primeiro passo no topo da Prioridade alta
- Designer: a página do cliente estava no padrão de TV (tela-publica), que não se aplica — trocada por null
- a aprovação por telefone não deixava registro

**Implementado**

- Página do cliente (aprovar.html?c=<código sorteado>): vê o orçamento e aprova com um toque, sem login
- A mensagem do WhatsApp leva o link de aprovar
- Aprovar move a OS pra Em execução e a OS mostra 'Aprovado pelo cliente pelo link em…'
- Mudar o orçamento depois pede a aprovação de novo
- Página pública sem telefone nem sobrenome
- 4 testes de servidor e 1 conferência no navegador

**Pra ver no app:** app/aprovar.html?c=demo0000000000000001 — o que o cliente vê; toque em Aprovar

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 0 espaços fora da grade

**Saúde do código:** 789 linhas · maior arquivo lib/oficina.js (259) · 17 testes do servidor · 9 conferências no navegador · 8 rotas (0 sem teste aparente)

**Código:** +281 −30 em 14 arquivo(s) ([o que mudou](2026-12-15-1544-dev/mudancas.diff))

<img src="2026-12-15-1544-dev/4-aprovar.jpg" width="160" alt="Aprovação do cliente">

## 2026-12-15 14:55 — Dev + Teste: Aviso de carro pronto pelo WhatsApp

Commit `14548d6 (a rodada sobe no commit seguinte)`

**Identificado**

- Teste: relato com HTML e nome com aspas, emoji e 100 letras (persona 'o curioso') — já viravam texto e eram cortados certo; agora têm teste
- o cliente não sabia que o carro ficou pronto

**Implementado**

- Na OS pronta, botão 'Avisar que está pronto pelo WhatsApp' com o valor a pagar
- Some quando a OS é entregue
- 2 testes de servidor e 1 conferência no navegador; o e2e digita HTML no relato e confere que aparece como texto

**Pra ver no app:** app/#/os/4 — a Strada pronta: o botão verde avisa o cliente

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 0 espaços fora da grade

**Saúde do código:** 656 linhas · maior arquivo lib/oficina.js (212) · 13 testes do servidor · 8 conferências no navegador · 6 rotas (0 sem teste aparente)

**Código:** +51 −8 em 6 arquivo(s) ([o que mudou](2026-12-15-1455-dev/mudancas.diff))

## 2026-12-15 14:54 — Dev + Produto: Orçamento pelo WhatsApp

Commit `a670dc5 (a rodada sobe no commit seguinte)`

**Identificado**

- Produto: aviso-cliente passa a parcial (orçamento vai pelo WhatsApp; falta o aviso de pronto) — cobertura subiu; estoque de peças subiu pra Prioridade alta
- o recepcionista copiava o orçamento à mão pro WhatsApp

**Implementado**

- Botão verde 'Mandar orçamento pelo WhatsApp' na OS em orçamento ou aguardando, com itens, peças, mão de obra e total (link wa.me, sem chave)
- Telefone do cliente aparece como (11) 98765-4321
- 2 testes de servidor e 1 conferência no navegador

**Pra ver no app:** app/#/os/1 — o botão verde abre o WhatsApp com o orçamento

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 0 espaços fora da grade

**Saúde do código:** 646 linhas · maior arquivo lib/oficina.js (202) · 11 testes do servidor · 7 conferências no navegador · 6 rotas (0 sem teste aparente)

**Código:** +318 −31 em 7 arquivo(s) ([o que mudou](2026-12-15-1454-dev/mudancas.diff))

<img src="2026-12-15-1454-dev/2-os.jpg" width="160" alt="Ordem de serviço">

## 2026-12-15 14:48 — Montagem: Rampa: pátio, ordem de serviço e orçamento no celular

**Identificado**

- Produto: estudo do ramo com 10 apps de oficina — cobertura 26%, essenciais 3 de 9
- sem app: o loop não tinha o que ver

**Implementado**

- Pátio por etapa (orçamento, aprovação, execução, pronto)
- Nova ordem de serviço com placa antiga e Mercosul, cliente e relato
- Orçamento com peças e mão de obra somados, e o andamento da OS
- Demonstração estática pro Pages (sql.js)
- npm test (9) e e2e a 327px (10 conferências)

**Pra ver no app:** app/ — abra 'Pátio', toque num carro, ponha um item no orçamento

**Design (régua: Material Design 3):** 0 problemas de acessibilidade (0 graves, 0 de contraste) · 0 alvos de toque pequenos · 0 textos cortados · 0 telas rolando de lado · 0 tamanhos de letra fora da escala · 0 espaços fora da grade

**Saúde do código:** 619 linhas · maior arquivo public/app.js (183) · 9 testes do servidor · 6 conferências no navegador · 6 rotas (0 sem teste aparente)

**Código:** +11068 −0 em 80 arquivo(s) ([o que mudou](2026-12-15-1448-montagem/mudancas.diff))

<img src="2026-12-15-1448-montagem/1-patio.jpg" width="160" alt="Pátio"> <img src="2026-12-15-1448-montagem/2-os.jpg" width="160" alt="Ordem de serviço"> <img src="2026-12-15-1448-montagem/3-nova.jpg" width="160" alt="Nova ordem">
