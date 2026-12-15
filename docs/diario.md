# Diário

Uma entrada por rodada, a mais nova em cima, com a prova (comando, resultado, link pra ver).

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
