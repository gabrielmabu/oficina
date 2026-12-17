const { test } = require("node:test");
const assert = require("node:assert");
const { subir, NOVA, Oficina } = require("./ajuda");
const { abrirBanco } = require("../lib/banco");

test("lista as OS entregues dos últimos 30 dias", async (t) => {
  const s = await subir(true); t.after(s.fechar);
  const r = await s.pedir("GET", "/api/os/entregues");
  assert.strictEqual(r.status, 200);
  assert.deepStrictEqual(r.dados.ordens.map((o) => o.placa), ["VWX2F34", "PQR5C67", "STU8D90"], "a mais recente primeiro; a revisão de 6 meses atrás fica de fora");
  assert.strictEqual(r.dados.faturado, 9500 + 2 * 38900 + 12000 + 48000);
  const { dados: lista } = await s.pedir("GET", "/api/os");
  assert.ok(!lista.grupos.some((g) => g.ordens.some((o) => o.placa === "PQR5C67")), "entregue não fica no pátio");
});

test("entregues: o limite de 30 dias conta pela data da entrega", () => {
  const { abrirBanco } = require("../lib/banco");
  let agora = new Date("2026-01-01T12:00:00Z");
  const o = Oficina.criar(abrirBanco(":memory:"), () => agora);
  const a = o.abrir({ placa: "AAA1A11", nome: "A", queixa: "x" });
  o.mudarStatus(a.id, "entregue");
  agora = new Date("2026-01-31T11:00:00Z");
  assert.strictEqual(o.entregues(30).ordens.length, 1, "29 dias e 23 horas: ainda aparece");
  agora = new Date("2026-01-31T13:00:00Z");
  assert.strictEqual(o.entregues(30).ordens.length, 0, "30 dias e 1 hora: sai");
});

test("caixa da oficina: entregar com a forma de pagamento, e o fiado recebido depois", async (t) => {
  const s = await subir(true); t.after(s.fechar);
  let r = await s.pedir("POST", "/api/os/1/pagamento", { forma: "pix" });
  assert.strictEqual(r.status, 400, "aguardando aprovação ainda não paga");
  assert.match(r.dados.erro, /carro está pronto/);
  r = await s.pedir("POST", "/api/os/4/pagamento", { forma: "cheque" });
  assert.strictEqual(r.status, 400);
  assert.match(r.dados.erro, /dinheiro, Pix, cartão ou fiado/);
  r = await s.pedir("POST", "/api/os/4/pagamento", { forma: "fiado" });
  assert.strictEqual(r.dados.status, "entregue");
  assert.strictEqual(r.dados.pagamento_nome, "Fiado");
  let { dados: e } = await s.pedir("GET", "/api/os/entregues");
  assert.strictEqual(e.fiado, 22000 + 48000, "a Strada e o Corolla");
  assert.strictEqual(e.recebido, 2 * 38900 + 12000 + 9500, "o Argo no Pix e o Ka no dinheiro");
  const entregaEm = e.ordens.find((o) => o.id === 4).entregue_em;
  r = await s.pedir("POST", "/api/os/4/pagamento", { forma: "dinheiro" });
  assert.strictEqual(r.dados.pagamento, "dinheiro");
  ({ dados: e } = await s.pedir("GET", "/api/os/entregues"));
  assert.strictEqual(e.fiado, 48000);
  assert.strictEqual(e.recebido, 2 * 38900 + 12000 + 9500 + 22000);
  assert.strictEqual(e.ordens.find((o) => o.id === 4).entregue_em, entregaEm, "receber o fiado não muda a data da entrega");
});

test("caixa do dia: o que entrou hoje por forma, e quem está devendo com o WhatsApp pra cobrar", async (t) => {
  const s = await subir(true); t.after(s.fechar);
  let { dados: c } = await s.pedir("GET", "/api/caixa");
  assert.deepStrictEqual(c.por_forma.map((f) => [f.forma, f.total, f.qtd]), [["dinheiro", 9500, 1], ["pix", 0, 0], ["cartao", 0, 0]],
    "só o Ka entrou hoje; o Pix do Argo foi anteontem");
  assert.strictEqual(c.entrou_hoje, 9500);
  assert.deepStrictEqual(c.devendo.map((o) => [o.placa_vista, o.total, o.dias]), [["STU8D90", 48000, 12]]);
  assert.strictEqual(c.total_devendo, 48000);
  const link = new URL(c.devendo[0].whatsapp_cobrar);
  assert.strictEqual(link.pathname, "/5571966554433");
  assert.match(link.searchParams.get("text"), /^Olá, Roberto! Tudo bem\?\nPassando pra lembrar do serviço no Corolla 2\.0 2018 \(placa STU8D90\), entregue em \d\d\/\d\d\/\d{4}: \*R\$ 480,00\* \(OS 7\)\./);
  // A Strada sai fiado: entra na lista (por último, é a mais nova) e não no caixa.
  await s.pedir("POST", "/api/os/4/pagamento", { forma: "fiado" });
  ({ dados: c } = await s.pedir("GET", "/api/caixa"));
  assert.deepStrictEqual(c.devendo.map((o) => o.id), [7, 4]);
  assert.strictEqual(c.entrou_hoje, 9500);
  // O Corolla paga hoje no Pix: sai da lista e entra no caixa de hoje, mesmo entregue há 12 dias.
  await s.pedir("POST", "/api/os/7/pagamento", { forma: "pix" });
  ({ dados: c } = await s.pedir("GET", "/api/caixa"));
  assert.deepStrictEqual(c.devendo.map((o) => o.id), [4]);
  assert.strictEqual(c.por_forma.find((f) => f.forma === "pix").total, 48000);
  assert.strictEqual(c.entrou_hoje, 9500 + 48000);
  // Corrigir a forma (Pix era cartão) não tira do caixa de hoje nem muda o dia.
  await s.pedir("POST", "/api/os/7/pagamento", { forma: "cartao" });
  ({ dados: c } = await s.pedir("GET", "/api/caixa"));
  assert.deepStrictEqual(c.por_forma.map((f) => f.total), [9500, 0, 48000]);
});

test("caixa do dia: o dia vira à meia-noite de Brasília, não de Greenwich", () => {
  const { abrirBanco } = require("../lib/banco");
  let agora = new Date("2026-03-10T23:30:00-03:00");
  const o = Oficina.criar(abrirBanco(":memory:"), () => agora);
  const a = o.abrir({ placa: "AAA1A11", nome: "A", queixa: "x" });
  o.adicionarItem(a.id, { tipo: "servico", descricao: "Serviço", qtd: 1, valor: "100,00" });
  o.mudarStatus(a.id, "pronto");
  o.registrarPagamento(a.id, "dinheiro");
  agora = new Date("2026-03-10T23:59:00-03:00"); // já é dia 11 em Greenwich
  assert.strictEqual(o.caixa().entrou_hoje, 10000, "ainda é o mesmo dia em Brasília");
  agora = new Date("2026-03-11T00:01:00-03:00");
  assert.strictEqual(o.caixa().entrou_hoje, 0, "virou o dia: o caixa recomeça");
});

test("caixa do dia: banco de antes ganha a data do pagamento pela data da entrega", () => {
  const { abrirBanco } = require("../lib/banco");
  const db = abrirBanco(":memory:");
  let o = Oficina.criar(db);
  const a = o.abrir({ placa: "AAA1A11", nome: "A", queixa: "x" });
  o.mudarStatus(a.id, "pronto");
  o.registrarPagamento(a.id, "pix");
  db.exec("ALTER TABLE ordens DROP COLUMN pago_em");
  o = Oficina.criar(db);
  assert.ok(o.obter(a.id).pago_em, "o pago antigo ganha a data");
  assert.strictEqual(o.caixa().por_forma.find((f) => f.forma === "pix").qtd, 1);
});

test("relatório do mês: faturado, carros, ticket médio e serviços mais feitos, com o mês anterior", () => {
  const { abrirBanco } = require("../lib/banco");
  let agora = new Date("2026-11-30T23:30:00-03:00"); // ainda novembro em Brasília (já dezembro em Greenwich)
  const o = Oficina.criar(abrirBanco(":memory:"), () => agora);
  const entregar = (placa, itens, forma = "pix") => {
    const a = o.abrir({ placa, nome: "Cliente " + placa, queixa: "x" });
    for (const [tipo, descricao, valor, qtd = 1] of itens) o.adicionarItem(a.id, { tipo, descricao, valor, qtd });
    o.mudarStatus(a.id, "pronto");
    o.registrarPagamento(a.id, forma);
  };
  entregar("AAA1A11", [["servico", "Alinhamento", "80,00"]]);
  agora = new Date("2026-12-01T09:00:00-03:00");
  entregar("BBB2B22", [["servico", "Troca de óleo", "60,00"], ["peca", "Óleo", "40,00", 4]]);
  entregar("CCC3C33", [["servico", " troca de ÓLEO ", "60,00"], ["servico", "Alinhamento", "80,00"]], "fiado");
  entregar("DDD4D44", [["servico", "Balanceamento", "50,00"]]);
  const a = o.abrir({ placa: "EEE5E55", nome: "E", queixa: "x" }); // no pátio: não conta
  o.adicionarItem(a.id, { tipo: "servico", descricao: "Alinhamento", valor: "80,00" });
  agora = new Date("2026-12-20T12:00:00-03:00");
  const r = o.relatorio();
  assert.strictEqual(r.mes.nome, "dezembro de 2026");
  assert.strictEqual(r.mes.carros, 3);
  assert.strictEqual(r.mes.faturado, 6000 + 16000 + 6000 + 8000 + 5000, "o fiado também é faturado");
  assert.strictEqual(r.mes.ticket_medio, Math.round(41000 / 3));
  assert.deepStrictEqual(r.mes.servicos.map((s) => [s.descricao, s.vezes, s.total]),
    [["Troca de óleo", 2, 12000], ["Alinhamento", 1, 8000], ["Balanceamento", 1, 5000]], "o mesmo serviço escrito diferente conta junto; peça não entra");
  assert.deepStrictEqual([r.anterior.nome, r.anterior.carros, r.anterior.faturado, r.anterior.ticket_medio], ["novembro de 2026", 1, 8000, 8000]);
  agora = new Date("2027-01-01T00:30:00-03:00");
  const j = o.relatorio();
  assert.deepStrictEqual([j.mes.nome, j.mes.carros, j.mes.ticket_medio, j.mes.servicos.length], ["janeiro de 2027", 0, 0, 0], "mês vazio: zero, sem dividir por zero");
  assert.strictEqual(j.anterior.carros, 3, "a virada do ano acha dezembro");
});

test("relatório do mês pela rota bate com as entregues do mês", async (t) => {
  const s = await subir(true); t.after(s.fechar);
  const { status, dados: r } = await s.pedir("GET", "/api/relatorio");
  assert.strictEqual(status, 200);
  const { dados: e } = await s.pedir("GET", "/api/os/entregues");
  const agora = new Date(Date.now() - 3 * 36e5);
  const inicio = new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth(), 1, 3)).toISOString();
  const doMes = e.ordens.filter((o) => o.entregue_em >= inicio);
  assert.strictEqual(r.mes.carros, doMes.length);
  assert.strictEqual(r.mes.faturado, doMes.reduce((s, o) => s + o.total, 0));
  assert.ok(r.mes.servicos.length <= 5 && r.mes.servicos.some((x) => x.descricao === "Troca da lâmpada"), "o Ka entregue hoje entra");
});

test("relatório de outro mês: escolher pela chave, peças pela quantidade, e mês errado ou futuro volta frase inteira", async (t) => {
  const { abrirBanco } = require("../lib/banco");
  let agora = new Date("2026-10-10T12:00:00-03:00");
  const o = Oficina.criar(abrirBanco(":memory:"), () => agora);
  const a = o.abrir({ placa: "AAA1A11", nome: "A", queixa: "x" });
  o.adicionarItem(a.id, { tipo: "peca", descricao: "Óleo 5W30", qtd: 4, valor: "40,00" });
  o.adicionarItem(a.id, { tipo: "peca", descricao: "Filtro de óleo", qtd: 1, valor: "35,00" });
  o.adicionarItem(a.id, { tipo: "peca", descricao: "Pastilha", qtd: 1, valor: "190,00" });
  o.adicionarItem(a.id, { tipo: "servico", descricao: "Troca de óleo", valor: "60,00" });
  o.mudarStatus(a.id, "pronto");
  o.registrarPagamento(a.id, "pix");
  agora = new Date("2026-12-20T12:00:00-03:00");
  const r = o.relatorio("2026-10");
  assert.deepStrictEqual([r.mes.chave, r.mes.nome, r.mes.carros, r.anterior.chave, r.proximo], ["2026-10", "outubro de 2026", 1, "2026-09", "2026-11"]);
  assert.deepStrictEqual(r.mes.pecas.map((p) => [p.descricao, p.qtd]), [["Óleo 5W30", 4], ["Pastilha", 1], ["Filtro de óleo", 1]],
    "4 litros de óleo vêm antes; empate na quantidade, o de mais valor primeiro");
  assert.deepStrictEqual(r.mes.servicos.map((x) => x.descricao), ["Troca de óleo"], "peça não entra nos serviços");
  assert.strictEqual(o.relatorio().proximo, null, "o mês de hoje não tem seguinte");
  assert.strictEqual(o.relatorio("2026-01").anterior.chave, "2025-12", "janeiro volta pra dezembro do ano anterior");
  for (const [mes, frase] of [["2027-01", /ainda não chegou/], ["2026-13", /botões de voltar e avançar/], ["dez", /botões/]])
    assert.throws(() => o.relatorio(mes), (e) => e instanceof Oficina.ErroOficina && frase.test(e.message), mes);
});

test("relatório de outro mês pela rota", async (t) => {
  const s = await subir(true); t.after(s.fechar);
  const { dados: hoje } = await s.pedir("GET", "/api/relatorio");
  const r = await s.pedir("GET", "/api/relatorio?mes=" + hoje.anterior.chave);
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.dados.mes.chave, hoje.anterior.chave);
  assert.strictEqual(r.dados.proximo, hoje.mes.chave);
  assert.ok(hoje.mes.pecas.some((p) => p.descricao === "Lâmpada H4"), "a lâmpada do Ka, entregue hoje");
  const errado = await s.pedir("GET", "/api/relatorio?mes=9999-99");
  assert.strictEqual(errado.status, 400);
  assert.match(errado.dados.erro, /^Escolha o mês pelos botões de voltar e avançar\.$/);
});

test("produção por mecânico: a OS guarda quem fez, e o relatório do mês soma a mão de obra (peça não entra) e os carros de cada um", async () => {
  const agora = new Date("2026-11-20T10:00:00-03:00");
  const o = Oficina.criar(abrirBanco(":memory:"), () => agora);
  const fazer = (placa, mecanico, itens, entregar = true) => {
    const os = o.abrir({ placa, nome: "Cliente " + placa, queixa: "Revisão" });
    for (const i of itens) o.adicionarItem(os.id, i);
    if (mecanico !== undefined) o.definirMecanico(os.id, mecanico);
    if (entregar) { o.mudarStatus(os.id, "pronto"); o.registrarPagamento(os.id, "pix"); }
    return os;
  };
  const mo = (v) => ({ tipo: "servico", descricao: "Mão de obra", qtd: 1, valor: v });
  const peca = { tipo: "peca", descricao: "Pastilha", qtd: 2, valor: "100,00" };
  fazer("AAA1A11", "  Toninho ", [mo("150,00"), peca]);
  fazer("BBB2B22", "toninho", [{ tipo: "servico", descricao: "Hora", qtd: 1.5, valor: "100,00" }]);
  fazer("CCC3C33", "Marcos", [mo("400,00")]);
  fazer("DDD4D44", undefined, [mo("80,00")]); // ninguém marcou
  fazer("EEE5E55", "Marcos", [mo("999,00")], false); // ainda não entregue: não entra
  const rel = o.relatorio();
  assert.deepStrictEqual(rel.mes.por_mecanico, [
    { nome: "Marcos", carros: 1, mao_de_obra: 40000 },
    { nome: "Toninho", carros: 2, mao_de_obra: 30000 },
    { nome: null, carros: 1, mao_de_obra: 8000 },
  ], "Toninho e toninho são o mesmo; sem mecânico vai por último");
  assert.deepStrictEqual(o.mecanicos(), ["Marcos", "toninho"], "o mais usado primeiro, sem repetir (vale a grafia mais nova)");
  // Tirar o nome (vazio) e acertar depois de entregue: vale.
  assert.strictEqual(o.definirMecanico(1, "").mecanico, null);
  assert.strictEqual(o.definirMecanico(1, "Marcos").mecanico, "Marcos");
  assert.deepStrictEqual(o.relatorio().mes.por_mecanico.map((p) => [p.nome, p.carros]), [["Marcos", 2], ["toninho", 1], [null, 1]]);
  assert.throws(() => o.definirMecanico(999, "X"), /Não achei essa ordem/);
  // A rota
  const { pedir, fechar } = await subir(true);
  try {
    const r = await pedir("POST", "/api/os/3/mecanico", { mecanico: "Zé da Graxa" });
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.dados.mecanico, "Zé da Graxa");
    assert.ok((await pedir("GET", "/api/mecanicos")).dados.includes("Zé da Graxa"), "o nome novo vira opção");
    const rel2 = await pedir("GET", "/api/relatorio");
    assert.deepStrictEqual(rel2.dados.mes.por_mecanico.map((p) => p.nome), ["Marcos", "Toninho"]);
    assert.strictEqual((await pedir("POST", "/api/os/999/mecanico", { mecanico: "X" })).status, 404);
  } finally { await fechar(); }
});
