const { test } = require("node:test");
const assert = require("node:assert");
const { subir, Oficina } = require("./ajuda");
const { abrirBanco } = require("../lib/banco");

test("agenda: marca, lista de hoje em diante por dia e hora, confirma pelo WhatsApp e o carro chegou abre a OS", () => {
  let agora = new Date("2026-12-16T23:30:00-03:00"); // ainda dia 16 em Brasília (já 17 em Greenwich)
  const o = Oficina.criar(abrirBanco(":memory:"), () => agora);
  const base = { placa: "abc-1d23", modelo: "Onix 1.0 2021", nome: "Ana Dias", telefone: "(11) 98765-4321", servico: "Revisão dos 40 mil km" };
  const b = o.agendar({ ...base, dia: "2026-12-17", hora: "10:30" });
  const a = o.agendar({ ...base, dia: "2026-12-17", hora: "08:00", placa: "XYZ9K87", nome: "Bia", telefone: "" });
  const h = o.agendar({ ...base, dia: "2026-12-16", hora: "23:45" });
  o.agendar({ ...base, dia: "2026-12-31", hora: "09:00" }); // 15 dias à frente: fora da lista
  const ag = o.agenda();
  assert.strictEqual(ag.hoje, "2026-12-16");
  assert.deepStrictEqual(ag.dias.map((d) => [d.dia_visto, d.itens.map((x) => x.hora)]), [["hoje, quarta, 16/12", ["23:45"]], ["amanhã, quinta, 17/12", ["08:00", "10:30"]]]);
  assert.deepStrictEqual(ag.de_hoje.map((x) => x.id), [h.id]);
  assert.strictEqual(b.placa_vista, "ABC1D23");
  const link = new URL(b.whatsapp_confirmar);
  assert.strictEqual(link.pathname, "/5511987654321");
  assert.strictEqual(link.searchParams.get("text"), "Olá, Ana! Confirmando o seu horário na oficina: amanhã, quinta, 17/12, às 10:30, com o Onix 1.0 2021 (placa ABC1D23) — Revisão dos 40 mil km.\nSe precisar mudar, é só responder aqui. Até lá!");
  assert.strictEqual(a.whatsapp_confirmar, null, "sem telefone, sem link");
  // O carro chegou: a OS abre com o que já se sabia, e o horário sai da agenda.
  const os = o.chegou(h.id);
  assert.deepStrictEqual([os.placa, os.modelo, os.cliente, os.telefone, os.queixa, os.status], ["ABC1D23", "Onix 1.0 2021", "Ana Dias", "11987654321", "Revisão dos 40 mil km", "orcamento"]);
  assert.deepStrictEqual(o.agenda().de_hoje, []);
  assert.throws(() => o.chegou(h.id), /já chegou: a OS 1 foi aberta/);
  assert.throws(() => o.desmarcar(h.id), /já chegou/);
  // Virou o dia: o de ontem que não veio sai da lista; o de amanhã vira hoje.
  agora = new Date("2026-12-17T00:10:00-03:00");
  assert.deepStrictEqual(o.agenda().de_hoje.map((x) => x.hora), ["08:00", "10:30"]);
  o.desmarcar(a.id);
  assert.deepStrictEqual(o.agenda().de_hoje.map((x) => x.hora), ["10:30"]);
  assert.throws(() => o.desmarcar(a.id), /não está mais na agenda/);
});

test("agenda: dia, hora, placa, nome, serviço e telefone errados voltam frase inteira", () => {
  const o = Oficina.criar(abrirBanco(":memory:"), () => new Date("2026-12-16T12:00:00-03:00"));
  const ok = { dia: "2026-12-17", hora: "08:00", placa: "ABC1D23", nome: "Ana", servico: "Revisão" };
  for (const [muda, frase] of [[{ dia: "" }, /^Escolha o dia da visita\.$/], [{ dia: "2026-02-30" }, /Escolha o dia/], [{ dia: "17/12/2026" }, /Escolha o dia/],
    [{ dia: "2026-12-15" }, /Esse dia já passou/], [{ hora: "24:00" }, /Escolha a hora/], [{ hora: "8h" }, /Escolha a hora/],
    [{ placa: "12" }, /Confira a placa/], [{ nome: "  " }, /nome do cliente/], [{ servico: "" }, /o que o cliente quer fazer/], [{ telefone: "1234" }, /DDD/]])
    assert.throws(() => o.agendar({ ...ok, ...muda }), (e) => e instanceof Oficina.ErroOficina && frase.test(e.message), JSON.stringify(muda));
  assert.throws(() => o.chegou(99), /não está mais na agenda/);
});

test("agenda pela rota: marcar, listar, chegou e desmarcar", async (t) => {
  const s = await subir(true); t.after(s.fechar);
  let { dados: ag } = await s.pedir("GET", "/api/agenda");
  assert.strictEqual(ag.de_hoje.length, 1, "o Corsa dos dados de exemplo, mais tarde hoje");
  const r = await s.pedir("POST", "/api/agenda", { dia: ag.hoje, hora: "17:15", placa: "DEF4G56", nome: "Caio", servico: "Alinhamento" });
  assert.strictEqual(r.status, 200);
  const errado = await s.pedir("POST", "/api/agenda", { dia: ag.hoje, hora: "25:00", placa: "DEF4G56", nome: "Caio", servico: "x" });
  assert.strictEqual(errado.status, 400);
  assert.match(errado.dados.erro, /Escolha a hora/);
  const os = await s.pedir("POST", `/api/agenda/${r.dados.id}/chegou`);
  assert.strictEqual(os.dados.queixa, "Alinhamento");
  assert.ok(os.dados.codigo, "a OS nova vem com o link de aprovação");
  const { dados: patio } = await s.pedir("GET", "/api/os");
  assert.ok(patio.grupos.some((g) => g.ordens.some((x) => x.placa === "DEF4G56")), "a OS aparece no pátio");
  const del = await s.pedir("DELETE", `/api/agenda/${ag.de_hoje[0].id}`);
  assert.strictEqual(del.dados.de_hoje.length, 0);
  assert.strictEqual((await s.pedir("DELETE", `/api/agenda/${ag.de_hoje[0].id}`)).status, 404);
});
