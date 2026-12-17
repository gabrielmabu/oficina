// Rampa — o servidor: entrega as telas (public/) e a API da oficina.
const path = require("node:path");
const express = require("express");
const { abrirBanco } = require("./lib/banco");
const Oficina = require("./lib/oficina");

function montarApp({ dbPath, demo } = {}) {
  const banco = abrirBanco(dbPath);
  const oficina = Oficina.criar(banco);
  if (demo) oficina.semear();

  const app = express();
  require("./loop/painel").montar(app, { raiz: __dirname });
  app.set("trust proxy", true);
  // A foto de entrada sobe já reduzida no celular (até ~650 KB); o resto da API é texto curto.
  const jsonFoto = express.json({ limit: "1mb" }), jsonCurto = express.json({ limit: "20kb" });
  app.use((req, res, next) => (req.method === "POST" && /^\/api\/os\/\d+\/fotos$/.test(req.path) ? jsonFoto : jsonCurto)(req, res, next));
  // O link que o cliente recebe no WhatsApp aponta pra página de aprovação desta mesma oficina.
  const comLinks = (req, os) => Oficina.enfeitar(os, `${req.protocol}://${req.get("host")}/aprovar.html?c=`);

  // Cada rota chama uma regra da oficina; erro de regra vira frase inteira, nunca código.
  const responder = (fn) => (req, res) => {
    try { res.json(fn(req)); }
    catch (e) {
      if (e instanceof Oficina.ErroOficina) return res.status(e.status).json({ erro: e.message });
      console.error(e);
      res.status(500).json({ erro: "Algo deu errado do nosso lado. Tente de novo em instantes." });
    }
  };

  app.get("/api/os", responder(() => oficina.listar()));
  app.post("/api/os", responder((req) => oficina.abrir(req.body)));
  app.get("/api/os/entregues", responder(() => oficina.entregues(30)));
  app.get("/api/caixa", responder(() => oficina.caixa()));
  app.get("/api/relatorio", responder((req) => oficina.relatorio(req.query.mes)));
  app.get("/api/os/:id", responder((req) => comLinks(req, oficina.obter(req.params.id))));
  app.post("/api/os/:id/itens", responder((req) => comLinks(req, oficina.adicionarItem(req.params.id, req.body))));
  app.post("/api/os/:id/entrada", responder((req) => comLinks(req, oficina.registrarEntrada(req.params.id, req.body))));
  app.post("/api/os/:id/fotos", responder((req) => comLinks(req, oficina.adicionarFoto(req.params.id, (req.body || {}).imagem))));
  app.delete("/api/os/:id/fotos/:foto", responder((req) => comLinks(req, oficina.removerFoto(req.params.id, req.params.foto))));
  app.delete("/api/os/:id/itens/:item", responder((req) => comLinks(req, oficina.removerItem(req.params.id, req.params.item))));
  app.post("/api/os/:id/status", responder((req) => comLinks(req, oficina.mudarStatus(req.params.id, (req.body || {}).status))));
  app.post("/api/os/:id/pagamento", responder((req) => comLinks(req, oficina.registrarPagamento(req.params.id, (req.body || {}).forma))));
  app.get("/api/veiculos/:placa/historico", responder((req) => oficina.historico(req.params.placa)));
  app.get("/api/agenda", responder(() => oficina.agenda()));
  app.get("/api/agenda/lembretes", responder(() => oficina.lembretes()));
  app.get("/api/mecanicos", responder(() => oficina.mecanicos()));
  app.post("/api/os/:id/mecanico", responder((req) => comLinks(req, oficina.definirMecanico(req.params.id, (req.body || {}).mecanico))));
  app.post("/api/agenda", responder((req) => oficina.agendar(req.body)));
  app.post("/api/agenda/:id/chegou", responder((req) => comLinks(req, oficina.chegou(req.params.id))));
  app.delete("/api/agenda/:id", responder((req) => oficina.desmarcar(req.params.id)));
  app.get("/api/estoque", responder(() => oficina.listarEstoque()));
  app.post("/api/estoque", responder((req) => oficina.cadastrarPeca(req.body)));
  app.post("/api/estoque/:id/ajuste", responder((req) => oficina.ajustarEstoque(req.params.id, (req.body || {}).delta)));
  // A página pública do cliente: só o código do link, sem login.
  app.get("/api/aprovacao/:codigo", responder((req) => oficina.verAprovacao(req.params.codigo)));
  app.post("/api/aprovacao/:codigo", responder((req) => oficina.aprovar(req.params.codigo)));
  // Corpo grande demais ou JSON quebrado: frase inteira, não a página de erro do Express.
  app.use("/api", (err, req, res, next) => {
    if (err && err.type === "entity.too.large") return res.status(413).json({ erro: "A foto ficou grande demais. Tire de novo, mais de perto." });
    if (err && err.type === "entity.parse.failed") return res.status(400).json({ erro: "Os dados chegaram quebrados. Tente de novo." });
    next(err);
  });
  app.use("/api", (req, res) => res.status(404).json({ erro: "Esse endereço da API não existe." }));

  app.use(express.static(path.join(__dirname, "public")));
  app.locals.banco = banco;
  return app;
}

if (require.main === module) {
  const porta = Number(process.env.PORT) || 3000;
  montarApp({ dbPath: process.env.DB_PATH, demo: process.env.DEMO === "1" })
    .listen(porta, () => console.log(`Rampa no ar em http://localhost:${porta}`));
}

module.exports = { montarApp };
