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

test("hora da revisão: carro entregue há 6 meses ou mais, sem OS aberta nem horário marcado, com o lembrete pelo WhatsApp", async () => {
  let agora = new Date("2026-06-01T10:00:00-03:00");
  const o = Oficina.criar(abrirBanco(":memory:"), () => agora);
  const entregar = (d) => { const os = o.abrir(d); o.adicionarItem(os.id, { tipo: "servico", descricao: "Troca de óleo", qtd: 1, valor: "150,00" }); o.mudarStatus(os.id, "pronto"); o.registrarPagamento(os.id, "pix"); return os; };
  entregar({ placa: "AAA1A11", modelo: "Uno 1.0", nome: "Gustavo Reis", telefone: "31944443333", km: 70000, queixa: "Revisão dos 70 mil" });
  entregar({ placa: "BBB2B22", modelo: "Gol", nome: "Bia", telefone: "", queixa: "Freio" });
  agora = new Date("2026-07-01T10:00:00-03:00");
  entregar({ placa: "CCC3C33", modelo: "Ka", nome: "Caio", telefone: "11911112222", queixa: "Óleo" }); // só 5 meses depois
  entregar({ placa: "DDD4D44", modelo: "Argo", nome: "Dora", telefone: "11933334444", queixa: "Óleo" });
  agora = new Date("2026-12-10T10:00:00-03:00");
  assert.deepStrictEqual(o.lembretes().map((l) => l.placa), ["AAA1A11", "BBB2B22"], "5 meses e pouco ainda não; o mais esquecido primeiro");
  const [uno, gol] = o.lembretes();
  assert.deepStrictEqual([uno.meses, uno.ultimo_servico, uno.km, uno.placa_vista], [6, "Revisão dos 70 mil", 70000, "AAA1A11"]);
  assert.strictEqual(new URL(uno.whatsapp_lembrar).searchParams.get("text"),
    "Olá, Gustavo! Já faz 6 meses da última visita do Uno 1.0 (placa AAA1A11) aqui na oficina.\nQue tal marcar a revisão? É só responder com o melhor dia e horário.");
  assert.strictEqual(gol.whatsapp_lembrar, null, "sem telefone, sem link");
  agora = new Date("2027-01-02T10:00:00-03:00");
  assert.ok(o.lembretes().some((l) => l.placa === "DDD4D44"), "passou de 6 meses: entra");
  // Voltou (OS aberta) ou já marcou: sai da lista.
  o.abrir({ placa: "DDD4D44", nome: "Dora", queixa: "Barulho" });
  o.agendar({ dia: "2027-01-05", hora: "09:00", placa: "aaa-1a11", nome: "Gustavo Reis", servico: "Revisão" });
  assert.deepStrictEqual(o.lembretes().map((l) => l.placa), ["BBB2B22", "CCC3C33"]);
  // A rota
  const { pedir, fechar } = await subir(true);
  try {
    const r = await pedir("GET", "/api/agenda/lembretes");
    assert.strictEqual(r.status, 200);
    assert.deepStrictEqual(r.dados.map((l) => [l.placa, l.nome, l.meses]), [["UVW7J89", "Gustavo Reis", 7], ["PQR5K67", "Lúcia Andrade", 3]], "no exemplo: o Uno de 7 meses e o Polo que rodou muito");
  } finally { await fechar(); }
});

test("o primeiro nome da mensagem pula emoji e símbolo: 😀 Zé \"Graxa\" vira Zé, em todas as mensagens do WhatsApp", () => {
  let agora = new Date("2026-01-01T10:00:00-03:00");
  const o = Oficina.criar(abrirBanco(":memory:"), () => agora);
  const nome = "😀 \"Zé\" Graxa da Silva";
  const os = o.abrir({ placa: "abc1d23", modelo: "Fusca", nome, telefone: "11999998888", queixa: "Óleo" });
  const comItem = o.adicionarItem(os.id, { tipo: "servico", descricao: "Óleo", qtd: 1, valor: "100,00" });
  const ola = (link) => new URL(link).searchParams.get("text").split("!")[0];
  assert.strictEqual(ola(comItem.whatsapp_orcamento), "Olá, Zé");
  o.mudarStatus(os.id, "pronto");
  assert.strictEqual(ola(o.obter(os.id).whatsapp_pronto), "Olá, Zé");
  o.registrarPagamento(os.id, "fiado");
  assert.strictEqual(ola(o.caixa().devendo[0].whatsapp_cobrar), "Olá, Zé");
  agora = new Date("2026-12-16T10:00:00-03:00");
  assert.strictEqual(ola(o.lembretes()[0].whatsapp_lembrar), "Olá, Zé");
  const ag = o.agendar({ dia: "2026-12-17", hora: "09:00", placa: "abc1d23", nome, telefone: "11999998888", servico: "Revisão" });
  assert.strictEqual(ola(ag.whatsapp_confirmar), "Olá, Zé");
  // Sem letra nenhuma no nome: cumprimenta sem nome, nunca "Olá, 😀".
  const so = o.agendar({ dia: "2026-12-17", hora: "10:00", placa: "xyz9k87", nome: "😀😀", telefone: "11999998888", servico: "Revisão" });
  assert.match(new URL(so.whatsapp_confirmar).searchParams.get("text"), /^Olá! Confirmando/);
});

test("hora da revisão pelos km: a média do próprio carro diz que já rodou 10 mil km desde a troca de óleo, antes dos 6 meses", async () => {
  let agora = new Date("2026-01-01T10:00:00-03:00");
  const o = Oficina.criar(abrirBanco(":memory:"), () => agora);
  const entregar = (d) => { const os = o.abrir(d); o.adicionarItem(os.id, { tipo: "servico", descricao: "Troca de óleo", qtd: 1, valor: "150,00" }); o.mudarStatus(os.id, "pronto"); o.registrarPagamento(os.id, "pix"); };
  const argo = { placa: "DDD4D44", modelo: "Argo", nome: "Dora Lima", telefone: "11933334444", queixa: "Troca de óleo" };
  const ka = { placa: "KKK1K11", modelo: "Ka", nome: "Kátia", telefone: "11922221111", queixa: "Troca de óleo" };
  entregar({ ...argo, km: "40.000" });
  entregar({ ...ka, km: "80.000" });
  agora = new Date("2026-03-02T10:00:00-03:00"); // 2 meses depois
  entregar({ ...argo, km: "45.000" }); // 2.500 km por mês
  entregar({ ...ka, km: "81.000" }); // 500 km por mês
  agora = new Date("2026-06-01T10:00:00-03:00"); // 3 meses depois: o Argo rodou uns 7.500
  assert.deepStrictEqual(o.lembretes(), []);
  agora = new Date("2026-06-30T10:00:00-03:00"); // 120 dias depois (o dobro dos 60 entre as visitas): uns 10.000
  const [l, ...resto] = o.lembretes();
  assert.deepStrictEqual(resto, [], "o Ka rodou pouco e ainda não fez 6 meses");
  assert.deepStrictEqual([l.placa, l.meses, l.km, l.pelos_km, l.km_rodado_visto], ["DDD4D44", 4, 45000, true, "uns 10.000 km"]);
  assert.strictEqual(new URL(l.whatsapp_lembrar).searchParams.get("text"),
    "Olá, Dora! Pelas nossas contas, o Argo (placa DDD4D44) já rodou uns 10.000 km desde a última visita aqui na oficina, há 4 meses: é hora da troca de óleo.\nQue tal marcar a revisão? É só responder com o melhor dia e horário.");
  // Visita só com um km, ou km que desceu (digitado errado): sem média, vale só a regra dos 6 meses.
  agora = new Date("2026-09-02T10:00:00-03:00");
  assert.deepStrictEqual(o.lembretes().map((x) => [x.placa, x.pelos_km]), [["DDD4D44", true], ["KKK1K11", false]], "mesmo dia da última visita: a ordem de entrada");
  // A rota, com o exemplo: o Polo de motorista de aplicativo, 3 meses depois.
  const { pedir, fechar } = await subir(true);
  try {
    const r = await pedir("GET", "/api/agenda/lembretes");
    const polo = r.dados.find((x) => x.placa === "PQR5K67");
    assert.deepStrictEqual([polo.meses, polo.pelos_km, polo.km_rodado_visto], [3, true, "uns 14.900 km"]);
  } finally { await fechar(); }
});
