# A evolução da Fila Viva

Uma seção por rodada, a mais nova em cima: o que foi identificado, o que foi implementado e os prints
das telas principais naquela versão. No app: `/evolucao`. Gerado por `npm run evolucao` — não edite à mão.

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
