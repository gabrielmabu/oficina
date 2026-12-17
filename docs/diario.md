# Diário

Uma entrada por rodada, a mais nova em cima, com a prova (comando, resultado, link pra ver).

## 2026-12-17 — rodada 25: Produção por mecânico (Dev; designer interrompido pela pausa)

- **Feito:** na OS, o campo Mecânico (depois do andamento e dos botões), com a lista dos nomes já usados (o mais usado primeiro; dá pra acertar depois de entregue). No relatório do mês, "Produção por mecânico": a mão de obra (peça não entra) e os carros de cada um; sem mecânico marcado vai por último. Rotas `POST /api/os/:id/mecanico` e `GET /api/mecanicos`. `comissao-mecanico` virou "parcial" com a prova "produção por mecânico"; a comissão em % foi pra Prioridade média.
- **Dev:** o primeiro print mostrou o exemplo do campo cortado ("Nome de quer") e o campo no meio do fluxo; o e2e agora mede se o exemplo cabe (falhava: 144px num campo de 105px) e a posição.
- **Designer:** o juiz cego foi preparado, mas a rodada parou antes do veredito: **o dono pediu pausa no projeto**. A tarefa de hora em hora foi desligada.
- **Prova:** `verificar` verde (42 testes do servidor, 53 conferências), `docs/evolucao/2026-12-17-1544-dev`.

## 2026-12-16 — rodada 24: Hora da revisão pelos km (Dev + Produto)

- **Feito:** o lembrete de revisão também pega quem, pela média de km por mês do próprio carro (as visitas entregues com km), já rodou uns 10 mil km desde a última visita, mesmo antes dos 6 meses. O cartão mostra "há 3 meses · uns 14.900 km" e a mensagem do WhatsApp fala da troca de óleo. Com uma visita só, ou com km que desceu (digitado errado), vale só a regra dos 6 meses. O exemplo ganhou um Polo de motorista de aplicativo (os 4 casos do `repetir` andaram +2 no número da OS: congelados de propósito).
- **Produto:** capacidade nova no estudo, `comissao-mecanico` (Una e Actana listam comissão por mecânico): cobertura 100% → 97% (35 de 36). O primeiro pedaço, "Produção por mecânico", subiu pra Prioridade alta.
- **Pra olhar:** no cartão do Polo, "há 3 meses · uns 14.900 km" quebra pra uma segunda linha (cabe sem cortar; o e2e mede).
- **Prova:** `verificar` verde (41 testes do servidor, 51 conferências), portão PASSA (`docs/evolucao/2026-12-16-1044-dev`).

## 2026-12-16 — rodada 23: Hora da revisão (Dev + Teste)

- **Feito:** na Agenda, a seção "Hora da revisão" lista quem não volta há 6 meses ou mais (sem OS aberta e sem horário marcado, o mais esquecido primeiro), com "Lembrar pelo WhatsApp" (mensagem pronta) e "Marcar na agenda" (preenche placa, cliente, telefone e serviço — falta só dia e hora; marcou, sai da lista). Rota `GET /api/agenda/lembretes`. O exemplo ganhou um Uno de 7 meses atrás (os 4 casos do `repetir` andaram +1 no número da OS: congelados de propósito).
- **Teste (persona "O curioso"):** nome com emoji na frente cumprimentava "Olá, 😀!" nas 5 mensagens do WhatsApp — [issue #2](https://github.com/gabrielmabu/oficina/issues/2), consertado com uma função só (`primeiroNome`); teste que falhava antes em `test/agenda.test.js`.
- **Dev:** o cartão do lembrete saiu sem moldura, com o modelo e a última visita na mesma linha; o e2e agora mede (falhava antes do CSS).
- **Prova:** `verificar` verde (40 testes do servidor, 51 conferências), portão PASSA (`docs/evolucao/2026-12-16-0946-dev`). `lembrete-revisao` virou "tem" no `capacidades.json` com a prova "lembrete de revisão". Os 10 mil km ficaram pro segundo pedaço (Prioridade média).

## 2026-12-16 11:41 — Agenda de entrada de veículos (Dev + Produto)

- **O que entrou:** a aba **Agenda** (as abas viraram Pátio, Entregues, Estoque e Agenda, a 14px, e cabem em 327px):
  quem vem nos próximos 14 dias, por dia ("hoje", "amanhã", "sexta, 18/12") e hora; **Marcar horário** (dia, hora,
  placa, modelo, cliente, WhatsApp, o que vai fazer); **Confirmar pelo WhatsApp** com a mensagem pronta;
  **Chegou: abrir a OS** (só no dia) abre a ordem com placa, cliente, telefone e o serviço como relato, e tira o
  horário da agenda; **Desmarcar** pergunta antes. No pátio, "Hoje na agenda: 16:30 Corsa" leva pra agenda. As regras
  moram em `lib/agenda.js`; a tela em `public/telas-agenda.js`.
- **Dados de exemplo:** um Corsa hoje às 16:30, o Onix e um Sandero (sem telefone) amanhã.
- **Pra ver:** `https://gabrielmabu.github.io/oficina/app/#/agenda`
- **Prova:** `node loop/cli.js verificar` — tudo verde (37 testes do servidor, 49 conferências no navegador, com
  "agenda de entrada" no servidor e na demonstração). Dia que já passou, dia que não existe (30/02), hora errada e
  telefone curto voltam frase inteira; o dia vira à meia-noite de Brasília. Portão PASSA. Agenda virou "tem":
  cobertura 89% → 94%.
- **Pego no print, antes do commit:** o campo do dia invadia o da hora em 327px (a data do navegador tem largura
  mínima). Conferência escrita primeiro (falhou: "até 185px … de 168px"), consertado com `min-width: 0`.
- **Produto:** o lembrete de revisão (a última capacidade que falta, fora a nota fiscal bloqueada) subiu pra
  Prioridade alta.

## 2026-12-16 10:41 — Arquivos divididos por assunto (Dev + Designer)

- **O que mudou:** arrumação sem mudar o que o app faz (proposta do arquiteto "dividir antes dos 600"):
  - testes do servidor: `test/api.test.js` → `os.test.js`, `dinheiro.test.js`, `estoque.test.js` (+ `ajuda.js`);
  - conferências no navegador: `test/e2e.js` vira só o roteiro; o caminho mora em `e2e-ordem.js`, `e2e-dinheiro.js`
    e `e2e-bancada.js`, na mesma ordem (no primeiro nível de `test/`, onde a medida da saúde lê);
  - telas: Entregues, relatório e Estoque saíram de `public/app.js` pra `public/telas-dinheiro.js`, com o que as
    telas dividem em `public/comum.js`;
  - regras: entregues, caixa e relatório saíram de `lib/oficina.js` pra `lib/dinheiro.js`, e os dados de exemplo pra
    `lib/exemplo.js` (os dois entram no pacote da demonstração).
  - A pasta `test` passou a entrar na conta de linhas da saúde (`loop.config.json`).
- **Números:** maior arquivo 553 → 391 linhas (`lib/oficina.js`); arquivos acima de 500 linhas 4 → 0; os mesmos 34
  testes do servidor e 47 conferências no navegador, verdes. Portão PASSA.
- **Prova:** `node loop/cli.js verificar` — tudo verde.
- **Designer:** juiz cego (2 juízes + tira-teima, 12 divergências): 15 → 11 "não atende". Ícones no histórico
  **acertou** (1 → 0). Nada a propor: sobra a ilustração (6 telas) e o item "chamar o próximo", que é de fila e não
  cabe numa oficina — anotado em `docs/decisoes/atritos-do-loop.md`.

## 2026-12-16 09:41 — Entrada do veículo com fotos (Dev + Arquiteto)

- **O que entrou:** na ordem, a seção **Entrada do veículo** (abre sozinha na OS nova, fechada com o resumo nas
  outras): combustível (reserva, 1/4, 1/2, 3/4, cheio), os riscos e avarias que o carro já tinha, e até 8 fotos
  tiradas na hora ou escolhidas da galeria — reduzidas no próprio celular (lado maior 1280 px, JPEG) antes de subir,
  sem serviço de fora. Cada foto se apaga com a lixeira. A entrada sai na folha de impressão, junto da assinatura do
  cliente; entregue, fica como está. A página de aprovação do cliente não mostra fotos nem avarias.
- **Dados de exemplo:** o HB20 tem a entrada anotada (meio tanque, risco no para-choque).
- **Pra ver:** `https://gabrielmabu.github.io/oficina/app/#/os/3` (o Gol que acabou de chegar).
- **Prova:** `node loop/cli.js verificar` — tudo verde (34 testes do servidor, 47 conferências no navegador, com
  "entrada do veículo com fotos" no servidor e na demonstração: arquivo que não é foto volta frase inteira, a foto
  sobe em JPEG, sai na folha e se apaga). Foto acima de 1 MB volta frase inteira, não a página de erro do Express.
  Checklist e fotos virou "tem": cobertura 83% → 89%.
- **Portão barrou uma vez:** o campo de arquivo media 44px de altura (dentro da borda do botão); agora cobre o botão
  inteiro (48px), e a conferência de toque do e2e passou a medir o campo de arquivo — desfeito o conserto, ela acusa.
- **Arquiteto:** proposta "dividir antes dos 600" (`docs/decisoes/2026-12-16-0941-dividir-antes-dos-600.md`):
  4 arquivos entre 496 e 553 linhas; maior arquivo 553 → ≤400, acima de 500 linhas 4 → 0, os mesmos testes verdes.
  `legacy-scan public`: 0 achados.

## 2026-12-16 08:41 — Relatório de outro mês e as peças que mais saíram (Dev + Teste)

- **O que entrou:** no relatório da aba Entregues, o botão com o nome do mês anterior volta um mês e "Mês seguinte"
  avança (até o mês de hoje); o foco vai pro título do mês novo e o resto da aba fica como estava. Além dos 5
  serviços, as 5 peças que mais saíram, pela quantidade (4 litros de óleo contam 4).
- **Pra ver:** `https://gabrielmabu.github.io/oficina/app/#/entregues`
- **Prova:** `node loop/cli.js verificar` — tudo verde (33 testes do servidor, 45 conferências no navegador, com
  "relatório de outro mês" no servidor e na demonstração). Mês errado ou futuro volta frase inteira. Relatórios virou
  "tem": essenciais 9 de 9.
- **Teste (persona Recepcionista com a mão suja):** toque duplo no "voltar mês" — volta um mês só. Sem defeito;
  ficou na conferência "relatório de outro mês".

## 2026-12-16 07:41 — Desfazer o item tirado do orçamento (Dev + Produto)

- **O que entrou:** na ordem, tirar um item mostra "Você tirou “Óleo 5W30 sintético (litro)”" com o botão
  **Desfazer**, e o foco vai direto nele. O toque traz o item de volta com a mesma quantidade, o mesmo valor e a
  mesma peça do estoque (se a OS já baixou o estoque, a peça sai de novo). O aviso some ao desfazer, ao pôr outro
  item ou ao sair da ordem. O item volta no fim da lista.
- **Pra ver:** `https://gabrielmabu.github.io/oficina/app/#/os/2` — toque em "Tirar" num item.
- **Prova:** `node loop/cli.js verificar` — tudo verde (31 testes do servidor, 43 conferências no navegador, com
  "desfaz remoção de item" no servidor e na demonstração). Portão PASSA.
- **Produto:** cobertura do ramo 79% (27,5 de 35 pontos), essenciais 8 de 9. O relatório (essencial, ainda parcial)
  subiu pra Prioridade alta com o segundo pedaço: escolher outro mês e ver as peças mais vendidas.

## 2026-12-16 06:41 — Ícones no histórico da placa (Dev + Teste)

- **O que entrou:** no histórico da placa, cada visita tem ícones do mesmo conjunto do app (Lucide, ISC): calendário
  na data e km, a prancheta antes do relato e a chave antes do que foi feito; o cliente ganhou ícone no cabeçalho.
  Era a única tela só de texto (proposta do designer: ícones no Histórico 1 → 0, juiz 15 → ≤14; o veredito sai na
  próxima rodada com o juiz).
- **Pra ver:** `https://gabrielmabu.github.io/oficina/app/#/placa/RIO2A18`
- **Prova:** `node loop/cli.js verificar` — tudo verde (31 testes do servidor, 41 conferências no navegador; o
  histórico confere os 3 ícones de cada visita). Portão PASSA.
- **Teste (persona Cliente que volta):** a mesma placa digitada "rio-2a18", outra queixa comprida, sem telefone e
  sem modelo — o histórico junta as 3 visitas com a nova em cima, o telefone e o modelo de antes ficam, nada rola de
  lado em 327px. Sem defeito; virou a conferência "cliente que volta".

## 2026-12-16 05:41 — OS e orçamento pra imprimir ou salvar em PDF (Dev + Designer)

- **O que entrou:** na ordem, o botão **Imprimir ou salvar em PDF** abre a impressão do navegador (sem serviço de
  fora) com uma folha limpa: "Orçamento nº 1 · aberta em 16/12/2026" (ou "Ordem de serviço" depois de aprovada),
  carro, km, cliente e telefone, relato, itens, totais, a validade do orçamento (7 dias) e a linha da assinatura.
  Abas, botões e o formulário não saem no papel. A OS de 3 itens cabe numa folha A4.
- **Pra ver:** `https://gabrielmabu.github.io/oficina/app/#/os/1` — toque em "Imprimir ou salvar em PDF".
- **Prova:** `node loop/cli.js verificar` — tudo verde (31 testes do servidor, 39 conferências no navegador; "folha
  de impressão" confere o botão, o que sai e o que não sai no papel e gera o PDF de uma folha). Portão PASSA.
  Impressão da OS virou "tem": essenciais 7 → 8 de 9.
- **Pego pelo e2e na hora:** a primeira versão pôs o cabeçalho da folha na tela do histórico (o trecho de início das
  duas telas é igual) e o histórico quebrou com "o is not defined"; a conferência "histórico do veículo pela placa"
  acusou e foi consertado antes do commit.
- **Designer:** juiz cego (2 juízes + tira-teima, 3 divergências): 18 → 15 "não atende". Listas compactas **cumpriu
  em parte** (total ≤15 sim; lista compacta 3 → 1, as Entregues não). Proposta nova: ícones no histórico da placa
  (`docs/decisoes/2026-12-16-0544-design-historico-com-icones.md`), ícones 1 → 0, juiz 15 → ≤14.

## 2026-12-16 04:41 — Relatório do mês (Dev + Teste)

- **O que entrou:** na aba Entregues, o mês em números (relógio de Brasília, pela data da entrega): faturado, carros
  entregues e ticket médio, cada um com o mês anterior embaixo, e os 5 serviços que mais saíram (o mesmo serviço
  escrito diferente, "Troca de óleo" e " troca de ÓLEO ", conta junto; peça não entra).
- **Pra ver:** `https://gabrielmabu.github.io/oficina/app/#/entregues`
- **Prova:** `node loop/cli.js verificar` — tudo verde (31 testes do servidor, 37 conferências no navegador, com
  "relatório do mês" no servidor e na demonstração). Portão PASSA. Relatórios virou "parcial": cobertura 66% → 70%.
- **Teste (persona O curioso):** um serviço de 80 letras sem espaço, com HTML no nome, fazia a aba Entregues rolar
  445px de lado em 327px — https://github.com/gabrielmabu/oficina/issues/1. Teste que falhava escrito, consertado
  na mesma rodada (o nome quebra em qualquer ponto); o HTML aparece como texto.

## 2026-12-16 03:41 — Estoque compacto (Dev + Produto)

- **O que entrou:** no Estoque, cada peça virou uma linha só, com o nome e a quantidade (em laranja, com a borda
  laranja, quando está acabando). O toque na peça abre o mínimo, o preço e os botões − e +. Fechada, cada peça cabe
  em 72px na tela de 327px (antes, 94 a 118px); as 5 peças de exemplo cabem numa tela. O leitor de tela ouve
  "acabando" junto da quantidade.
- **Pra ver:** `https://gabrielmabu.github.io/oficina/app/#/estoque`
- **Prova:** `node loop/cli.js verificar` — tudo verde (29 testes do servidor, 35 conferências no navegador; "listas
  compactas" agora mede as peças do estoque também, e a conferência de toque inclui a linha que abre). Portão PASSA.
- **Guia web:** html (o abre-e-fecha nativo `details`/`summary`, sem JavaScript pra abrir).
- **Produto:** cobertura do ramo 66% (23 de 35 pontos), essenciais 7 de 9. O relatório do mês (essencial, em 8 de
  10 apps) subiu pra Prioridade alta, com o primeiro pedaço na aba Entregues.

## 2026-12-16 02:41 — Listas compactas no pátio e nas entregues (Dev + Arquiteto)

- **O que entrou:** os cartões do Pátio e das Entregues viraram duas linhas curtas — placa e valor; embaixo modelo e
  cliente (no pátio) ou forma de pagamento, dia e cliente (nas entregues, com o Fiado em destaque) — e uma seta só,
  a de abrir. Cada cartão cabe em 72px na tela de 327px; antes eram 3 a 4 linhas. O relato saiu do cartão do pátio
  (continua na ordem).
- **O que não coube:** o Estoque. Com os botões ± de 48px ao lado, a peça fica entre 94 e 118px; virou um item
  próprio no backlog (o toque na peça abrir o ajuste), em vez de afrouxar a medida.
- **Pra ver:** `https://gabrielmabu.github.io/oficina/app/`
- **Prova:** `node loop/cli.js verificar` — tudo verde (29 testes do servidor, 35 conferências no navegador, com
  "listas compactas" medindo a altura de cada cartão e a seta única, no servidor e na demonstração). Portão PASSA.
- **Arquiteto:** nada a propor — lib/oficina.js com 436 de 600 linhas, `legacy-scan public` com 0 achados.
- **Guia web:** form-factor-adaptation (alvo de 48px e largura de 327px, da proposta do designer).

## 2026-12-16 02:00 — Caixa do dia e quem está devendo (Dev + Designer)

- **O que entrou:** no alto da aba Entregues, "Entrou hoje" com o total e a conta por Dinheiro, Pix e Cartão (dia
  pelo relógio de Brasília), e "Devendo": cada fiado, do mais antigo, com "entregue há 12 dias" e o botão **Cobrar
  pelo WhatsApp** (mensagem gentil com o valor, a data da entrega e o número da OS). A OS guarda o dia em que o
  dinheiro entrou: o fiado pago hoje entra no caixa de hoje, mesmo entregue há duas semanas; trocar Pix por cartão
  não muda o dia. Bancos de antes ganham essa data pela data da entrega.
- **Dados de exemplo:** um Corolla fiado há 12 dias (R$ 480,00) e um Ka pago hoje no dinheiro (R$ 95,00).
- **Pra ver:** `https://gabrielmabu.github.io/oficina/app/#/entregues`
- **Prova:** `node loop/cli.js verificar` — tudo verde (29 testes do servidor, 33 conferências no navegador, com
  "caixa do dia" no servidor e na demonstração). Portão PASSA. Financeiro virou "tem": essenciais 6 → 7.
- **Guia web:** html (seções com título e lista de definições pros totais).
- **Designer:** juiz cego (2 juízes + tira-teima, 6 divergências decididas): 24 → 18 "não atende". A proposta da
  ilustração **cumpriu em parte** (total ≤18 sim; ilustração só 7 → 6). Proposta nova: listas compactas
  (`docs/decisoes/2026-12-16-0200-design-listas-compactas.md`), "lista compacta" 3 → 0, juiz 18 → ≤15.
- **Atrito:** as referências visuais e a busca de sites seguem bloqueadas pela rede (s0.wp.com, api.microlink.io,
  html.duckduckgo.com).

## 2026-12-15 21:43 — Caixa da oficina: entregar e receber (Dev + Teste)

- **O que entrou:** na OS pronta, "Entregar ao cliente: como ele pagou?" com Dinheiro, Pix, Cartão e Fiado — o toque
  já entrega o carro. Na OS entregue aparece "Pago com Pix" ou "Fiado: R$ 220,00 ainda a receber", com "Recebi agora"
  pra quando o fiado for pago. Na aba Entregues, o quadro Recebido e Fiado (a receber), e a forma em cada carro.
- **Pra ver:** `https://gabrielmabu.github.io/oficina/app/#/os/4` — a Strada pronta: toque em Fiado e abra Entregues.
- **Apoio (teste):** receber o fiado não muda a data da entrega (senão a OS pularia na lista dos 30 dias); só se
  paga OS pronta ou entregue; forma desconhecida volta frase inteira. Cobertura do ramo 57% → 61%.
- **Prova:** `node loop/cli.js verificar` → `# fail 0` (26 testes) · `31 conferências — tudo certo` · `tudo verde`. Portão: PASSA.
- Commit desta entrada.

## 2026-12-15 20:42 — Baixa do estoque pela OS (Dev + Produto)

- **O que entrou:** no orçamento, o campo "Do estoque" escolhe a peça e preenche a descrição e o preço. Quando a OS
  entra em execução (pelo botão ou pela aprovação do cliente no link), a quantidade sai do estoque — uma vez só.
  Voltar pro orçamento devolve; tirar o item depois da baixa devolve; item novo com a OS andando sai na hora. O item
  mostra "do estoque" ou "saiu do estoque". Bancos antigos ganham as colunas novas na hora.
- **Pra ver:** `https://gabrielmabu.github.io/oficina/app/#/os/1` — escolha uma peça do estoque, toque em "Cliente
  aprovou: começar" e abra a aba Estoque.
- **Apoio (produto):** estoque-pecas passou a "tem" (cobertura 53% → 57%, essenciais 5 → 6 de 9). A Prioridade alta
  ficou vazia: subiu a próxima essencial do estudo, o caixa da oficina (primeiro pedaço: forma de pagamento e fiado).
- **Prova:** `node loop/cli.js verificar` → `# fail 0` (25 testes) · `29 conferências — tudo certo` · `tudo verde`. Portão: PASSA.
- Commit desta entrada.

## 2026-12-15 19:43 — Ilustração da oficina nas telas (Dev + Teste)

- **O que entrou:** o primeiro passo da proposta de ilustração. Três desenhos feitos pra Rampa (SVG livre, em
  `public/ilustracoes.js`, nas cores da marca): o carro no elevador (alto do pátio, pátio vazio, estoque vazio), a
  prancheta (nova ordem, cadastro de peça, página do cliente) e o orçamento aprovado (depois que o cliente aprova).
  Ícones nos grupos da Nova ordem (veículo, cliente, relato). Etapas, contagens e botões secundários em cinza: só o
  laranja destaca. A página do cliente mostra "Rampa" no alto.
- **Pra ver:** `https://gabrielmabu.github.io/oficina/app/` e `…/app/aprovar.html?c=demo0000000000000001`.
- **Apoio (teste):** o pátio e o estoque vazios (a oficina no primeiro dia) nunca tinham sido abertos num teste —
  agora são, num servidor sem dados.
- **Prova:** `node loop/cli.js verificar` → `# fail 0` (23 testes) · `27 conferências — tudo certo` · `tudo verde`. Portão: PASSA.
- Commit desta entrada. O juiz confere a promessa (ilustração 7 → 3 telas ou menos) na próxima rodada de designer.

## 2026-12-15 18:43 — Estoque de peças, primeiro pedaço (Dev + Designer)

- **O que entrou:** a aba Estoque (ao lado de No pátio e Entregues): cadastro de peça com quantidade, mínimo pra
  avisar e preço de venda; botões − e + de 48px que não deixam a quantidade ficar negativa e dizem quanto tem; as
  peças que estão acabando vêm primeiro, com borda laranja e "Acabando". A baixa automática pela OS ficou como o
  próximo pedaço no backlog.
- **Pra ver:** `https://gabrielmabu.github.io/oficina/app/#/estoque` — o pneu zerado e o óleo acabando no alto.
- **Apoio (designer):** juiz cego com 2 juízes + tira-teima: 24 "não atende" em 7 telas. A proposta de ícones e uma
  cor acertou em parte (nas mesmas 4 telas, 21 → 11; ícones 4 → 1; cor 3 → 2). Nova proposta: ilustração da
  oficina (falta nas 7 telas). O histórico estava num padrão que não se aplica — trocado por null (atrito anotado).
- **Prova:** `node loop/cli.js verificar` → `# fail 0` (23 testes) · `24 conferências — tudo certo` · `tudo verde`. Portão: PASSA. Cobertura do ramo 49% → 53%.
- Commit desta entrada.

## 2026-12-15 17:43 — Aba Entregues (Dev + Teste)

- **O que entrou:** abas "No pátio" e "Entregues" no alto do pátio. Entregues mostra os carros que saíram nos últimos
  30 dias, o mais recente primeiro, com a data da entrega, o total de cada um e quanto foi faturado. A demonstração
  ganhou um Argo entregue anteontem.
- **Pra ver:** `https://gabrielmabu.github.io/oficina/app/#/entregues`.
- **Apoio (teste):** o limite de 30 dias conta pela data da entrega (29 dias e 23 horas aparece, 30 dias e 1 hora
  sai, com relógio de mentira). E o e2e da demonstração recarregava a página no meio do caminho e perdia a OS criada
  — agora navega pelo endereço sem recarregar.
- **Arquiteto (veredito):** a proposta "toda corrida termina com corrida fim" acertou — esta corrida abriu limpa.
- **Prova:** `node loop/cli.js verificar` → `# fail 0` (21 testes) · `22 conferências — tudo certo` · `tudo verde`. Portão: PASSA.
- Commit desta entrada.

## 2026-12-15 16:43 — Histórico do veículo pela placa (Dev + Arquiteto)

- **O que entrou:** no pátio, a busca "Histórico pela placa" (aceita traço e minúscula); a tela do histórico lista
  as visitas do carro, da mais nova pra mais antiga, com data, km, etapa, relato, peças e serviços, e o total gasto
  na oficina. A OS tem o link "Ver histórico do veículo". Placa que nunca veio diz isso em frase inteira. A
  demonstração ganhou uma revisão antiga do Onix, já entregue.
- **Pra ver:** `https://gabrielmabu.github.io/oficina/app/#/placa/RIO2A18`.
- **Apoio (arquiteto, chamado pelo vigia):** as 2 corridas "caídas" não caíram — pararam por limite de uso sem
  `corrida fim`. Armadilha nº 1 no CLAUDE.md e proposta `docs/decisoes/2026-12-15-1945-corridas-terminam-com-fim.md`.
  `legacy-scan` da guia web em `public/`: 0 achados. Cobertura do ramo 40% → 49%, essenciais 4 → 5 de 9.
- **Prova:** `node loop/cli.js verificar` → `# fail 0` (19 testes) · `20 conferências — tudo certo` · `tudo verde`. Portão: PASSA.
- Commit desta entrada.

## 2026-12-15 15:47 — Ícones de um conjunto só e uma cor de destaque (Dev + Teste)

- **O que entrou:** o primeiro passo da proposta de design. Ícones Lucide (licença ISC, livre; SVG em linha em
  `public/icones.js`, sem rede): carro na placa, engrenagem na peça, chave na mão de obra, mensagem nos botões do
  WhatsApp, lixeira no Tirar, check na aprovação, seta no voltar, mais no Nova OS. Só o laranja destaca (a ação
  principal e a etapa que pede ação); verde e vermelho saíram de botões, bordas e etiquetas. Campos opcionais da nova
  OS dizem "(opcional)". Respiro entre o total e o botão de aprovar.
- **Pra ver:** `https://gabrielmabu.github.io/oficina/app/#/os/1`.
- **Apoio (teste):** toque duplo em "Pôr no orçamento" — não duplicava o item; agora tem conferência.
- **Dependência:** nenhuma nova (os SVGs foram copiados do pacote `lucide-static`, com a licença no topo do arquivo).
- **Prova:** `node loop/cli.js verificar` → `# fail 0` (17 testes) · `18 conferências — tudo certo` · `tudo verde`. Portão: PASSA.
- Commit desta entrada.

## 2026-12-15 15:44 — Cliente aprova o orçamento pelo link (Dev + Designer)

- **O que entrou:** a mensagem de orçamento no WhatsApp agora leva um link (`aprovar.html?c=<código sorteado de
  20 letras>`). O cliente abre, vê o orçamento e aprova com um toque, sem login; a OS vai sozinha pra Em execução e
  mostra "Aprovado pelo cliente pelo link em…". Se o orçamento mudar depois, a aprovação cai e precisa ser pedida de
  novo. A página pública não mostra telefone nem sobrenome. Bancos antigos ganham o código na hora (migração).
- **Pra ver:** `https://gabrielmabu.github.io/oficina/app/aprovar.html?c=demo0000000000000001` — toque em Aprovar.
- **Apoio (designer):** juiz cego chamado (3 rodadas sem medir); o resultado entra no commit seguinte. As galerias de
  referência não chegam pela rede da nuvem (atrito anotado). Observação: o botão de aprovar está colado no total.
- **Prova:** `node loop/cli.js verificar` → `# fail 0` (17 testes) · `16 conferências — tudo certo` · `tudo verde`. Portão: PASSA (cobertura 34% → 40%).
- Commit desta entrada.

## 2026-12-15 14:55 — Aviso de carro pronto pelo WhatsApp (Dev + Teste)

- **O que entrou:** na OS pronta pra retirar, o botão "Avisar que está pronto pelo WhatsApp" abre a conversa com o
  cliente já com o valor a pagar. Some quando a OS é entregue.
- **Pra ver:** `https://gabrielmabu.github.io/oficina/app/#/os/4` — a Strada pronta.
- **Apoio (teste):** persona "o curioso" — relato com HTML, nome com aspas, emoji e 100 letras: já viravam texto e
  eram cortados certo; agora há teste no servidor e no navegador. Cobertura do ramo 30% → 34%, essenciais 3 → 4.
- **Prova:** `node loop/cli.js verificar` → `# fail 0` (13 testes) · `14 conferências — tudo certo` · `tudo verde`. Portão: PASSA.
- Commit desta entrada.

## 2026-12-15 14:54 — Orçamento pelo WhatsApp (Dev + Produto)

- **O que entrou:** na OS em orçamento ou aguardando aprovação, o botão verde "Mandar orçamento pelo WhatsApp" abre a
  conversa com o cliente já com a mensagem: os itens, peças, mão de obra e o total. Link wa.me, sem chave nem
  cadastro; sem telefone ou sem item, o botão não aparece; depois de aprovado, some. O telefone aparece formatado.
- **Pra ver:** `https://gabrielmabu.github.io/oficina/app/#/os/1` — toque no botão verde.
- **Apoio (produto):** aviso-cliente passou a parcial (falta o "carro pronto"); cobertura 26% → 30%. Estoque de
  peças subiu pra Prioridade alta (a próxima essencial do estudo que não estava na alta).
- **Prova:** `node loop/cli.js verificar` → `# fail 0` (11 testes) · `12 conferências — tudo certo` · `tudo verde`. Portão: PASSA.
- Commit desta entrada.

## 2026-12-15 14:48 — Montagem: Rampa, pátio + ordem de serviço + orçamento

- **O que entrou:** o app mínimo da oficina (nome decidido pelo loop: Rampa). Pátio com os carros por etapa
  (orçamento, aguardando aprovação, execução, pronto); nova ordem de serviço (placa antiga ou Mercosul, cliente,
  WhatsApp, km, relato); a OS com orçamento de peças e mão de obra somado, tirar item e andar de etapa.
  Estudo do ramo com 10 apps (`docs/capacidades.json`): cobertura 26%, essenciais 3 de 9. Decisão em
  `docs/decisoes/2026-12-15-montagem.md`. Backlog com as tarefas 4 e 5 (WhatsApp, aprovação por link, histórico pela placa).
- **Pra ver:** `https://gabrielmabu.github.io/oficina/app/` (depois de ligar o Pages) — toque num carro do pátio,
  ponha um item no orçamento, ande a etapa; ou "+ Nova OS".
- **Apoio:** nenhum (montagem). Régua de design medida: 0 alvos pequenos, 0 fontes fora da escala, 0 problemas de acessibilidade.
- **Dependências novas:** express (servidor), sql.js (SQLite em WebAssembly, pra demonstração rodar no Pages sem
  servidor), axe-core (acessibilidade nos prints). Nenhuma pede chave nem cadastro.
- **Prova:** `node loop/cli.js verificar` → `# fail 0` (9 testes) · `10 conferências — tudo certo` · `tudo verde`. Portão: PASSA.
- Commit desta entrada.
