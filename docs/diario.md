# Diário

Uma entrada por rodada, a mais nova em cima, com a prova (comando, resultado, link pra ver).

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
