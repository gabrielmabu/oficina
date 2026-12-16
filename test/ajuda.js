// O que os testes do servidor dividem: subir o app num banco em memória e falar com a API.
const { montarApp } = require("../server");
const Oficina = require("../lib/oficina");

async function subir(demo = false) {
  const app = montarApp({ dbPath: ":memory:", demo });
  const srv = await new Promise((ok) => { const s = app.listen(0, () => ok(s)); });
  const base = `http://127.0.0.1:${srv.address().port}`;
  const pedir = async (metodo, url, corpo) => {
    const r = await fetch(base + url, { method: metodo, headers: { "Content-Type": "application/json" }, body: corpo ? JSON.stringify(corpo) : undefined });
    return { status: r.status, dados: await r.json() };
  };
  return { pedir, fechar: () => new Promise((ok) => srv.close(ok)) };
}

const NOVA = { placa: "abc-1d23", modelo: "Onix 2021", nome: "Ana Dias", telefone: "(11) 98765-4321", km: "48.210", queixa: "Barulho no freio" };

module.exports = { subir, NOVA, Oficina };
