const { test } = require("node:test");
const assert = require("node:assert");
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

test("abre ordem de serviço com cliente, veículo e relato", async (t) => {
  const s = await subir(); t.after(s.fechar);
  const r = await s.pedir("POST", "/api/os", NOVA);
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.dados.placa, "ABC1D23");
  assert.strictEqual(r.dados.cliente, "Ana Dias");
  assert.strictEqual(r.dados.telefone, "11987654321");
  assert.strictEqual(r.dados.km, 48210);
  assert.strictEqual(r.dados.status, "orcamento");
  const lida = await s.pedir("GET", "/api/os/" + r.dados.id);
  assert.strictEqual(lida.dados.queixa, "Barulho no freio");
});

test("ordem sem placa válida, nome ou relato volta frase inteira", async (t) => {
  const s = await subir(); t.after(s.fechar);
  for (const [campo, valor, trecho] of [["placa", "12", "placa"], ["nome", " ", "nome do cliente"], ["queixa", "", "relatou"], ["telefone", "1234", "DDD"]]) {
    const r = await s.pedir("POST", "/api/os", { ...NOVA, [campo]: valor });
    assert.strictEqual(r.status, 400, campo);
    assert.match(r.dados.erro, new RegExp(trecho), campo);
    assert.match(r.dados.erro, /\.$/, "frase inteira");
  }
});

test("mesma placa volta reaproveita o veículo e o cliente", async (t) => {
  const s = await subir(); t.after(s.fechar);
  await s.pedir("POST", "/api/os", NOVA);
  const r = await s.pedir("POST", "/api/os", { ...NOVA, placa: "ABC1D23", telefone: "", queixa: "Revisão" });
  assert.strictEqual(r.dados.telefone, "11987654321");
  assert.strictEqual(r.dados.id, 2);
});

test("orçamento soma peças e mão de obra", async (t) => {
  const s = await subir(); t.after(s.fechar);
  const { dados: os } = await s.pedir("POST", "/api/os", NOVA);
  await s.pedir("POST", `/api/os/${os.id}/itens`, { tipo: "peca", descricao: "Óleo 5W30", qtd: "4", valor: "48,50" });
  await s.pedir("POST", `/api/os/${os.id}/itens`, { tipo: "peca", descricao: "Filtro", valor: "1.035,00" });
  const r = await s.pedir("POST", `/api/os/${os.id}/itens`, { tipo: "servico", descricao: "Troca", qtd: "1,5", valor: "100" });
  assert.strictEqual(r.dados.pecas, 4 * 4850 + 103500);
  assert.strictEqual(r.dados.servicos, 15000);
  assert.strictEqual(r.dados.total, 4 * 4850 + 103500 + 15000);
  assert.strictEqual(r.dados.itens.length, 3);
  const sem = await s.pedir("DELETE", `/api/os/${os.id}/itens/${r.dados.itens[0].id}`);
  assert.strictEqual(sem.dados.pecas, 103500);
  const de_novo = await s.pedir("DELETE", `/api/os/${os.id}/itens/${r.dados.itens[0].id}`);
  assert.strictEqual(de_novo.status, 404);
});

test("item com valor ou descrição errados volta frase inteira", async (t) => {
  const s = await subir(); t.after(s.fechar);
  const { dados: os } = await s.pedir("POST", "/api/os", NOVA);
  for (const corpo of [{ tipo: "peca", descricao: "X", valor: "abc" }, { tipo: "peca", descricao: "", valor: "10" }, { tipo: "x", descricao: "X", valor: "10" }, { tipo: "peca", descricao: "X", qtd: "0", valor: "10" }]) {
    const r = await s.pedir("POST", `/api/os/${os.id}/itens`, corpo);
    assert.strictEqual(r.status, 400, JSON.stringify(corpo));
    assert.match(r.dados.erro, /\.$/);
  }
});

test("andamento da ordem: aprovação pede orçamento e entregue trava o orçamento", async (t) => {
  const s = await subir(); t.after(s.fechar);
  const { dados: os } = await s.pedir("POST", "/api/os", NOVA);
  let r = await s.pedir("POST", `/api/os/${os.id}/status`, { status: "aguardando" });
  assert.strictEqual(r.status, 400);
  assert.match(r.dados.erro, /pelo menos um item/);
  await s.pedir("POST", `/api/os/${os.id}/itens`, { tipo: "servico", descricao: "Diagnóstico", valor: "90" });
  for (const st of ["aguardando", "execucao", "pronto", "entregue"]) {
    r = await s.pedir("POST", `/api/os/${os.id}/status`, { status: st });
    assert.strictEqual(r.dados.status, st);
  }
  r = await s.pedir("POST", `/api/os/${os.id}/itens`, { tipo: "peca", descricao: "X", valor: "1" });
  assert.strictEqual(r.status, 400);
  r = await s.pedir("POST", `/api/os/${os.id}/status`, { status: "voando" });
  assert.strictEqual(r.status, 400);
});

test("pátio agrupa as ordens por andamento", async (t) => {
  const s = await subir(true); t.after(s.fechar);
  const { dados } = await s.pedir("GET", "/api/os");
  assert.deepStrictEqual(dados.grupos.map((g) => g.id), ["orcamento", "aguardando", "execucao", "pronto"]);
  assert.strictEqual(dados.abertas, 4);
  const aguardando = dados.grupos.find((g) => g.id === "aguardando").ordens[0];
  assert.strictEqual(aguardando.placa_vista, "RIO2A18");
  assert.strictEqual(aguardando.total, 18990 + 4200 + 15000);
});

test("ordem que não existe e rota desconhecida voltam frase inteira", async (t) => {
  const s = await subir(); t.after(s.fechar);
  const r = await s.pedir("GET", "/api/os/999");
  assert.strictEqual(r.status, 404);
  assert.match(r.dados.erro, /Não achei/);
  const x = await s.pedir("GET", "/api/nada");
  assert.strictEqual(x.status, 404);
});

test("placa antiga e Mercosul, e valores em reais", () => {
  assert.strictEqual(Oficina.normalizarPlaca("ghi-4521"), "GHI4521");
  assert.strictEqual(Oficina.normalizarPlaca("BRA 3E45"), "BRA3E45");
  assert.strictEqual(Oficina.normalizarPlaca("AB12345"), null);
  assert.strictEqual(Oficina.mostrarPlaca("GHI4521"), "GHI-4521");
  assert.strictEqual(Oficina.paraCentavos("1.234,56"), 123456);
  assert.strictEqual(Oficina.paraCentavos("R$ 89,9"), 8990);
  assert.strictEqual(Oficina.paraCentavos("12,345"), null);
  assert.strictEqual(Oficina.reais(123456), "R$ 1.234,56");
});

test("manda orçamento pelo WhatsApp com itens e total", async (t) => {
  const s = await subir(); t.after(s.fechar);
  const { dados: os } = await s.pedir("POST", "/api/os", NOVA);
  assert.strictEqual(os.whatsapp_orcamento, null, "sem item não tem o que mandar");
  const r = await s.pedir("POST", `/api/os/${os.id}/itens`, { tipo: "peca", descricao: "Pastilha", qtd: "2", valor: "100,50" });
  const link = new URL(r.dados.whatsapp_orcamento);
  assert.strictEqual(link.origin + link.pathname, "https://wa.me/5511987654321");
  const texto = link.searchParams.get("text");
  assert.match(texto, /^Olá, Ana! Segue o orçamento do Onix 2021 \(placa ABC1D23\), OS 1:/);
  assert.match(texto, /• Pastilha: 2 × R\$ 100,50 = R\$ 201,00/);
  assert.match(texto, /\*Total: R\$ 201,00\*/);
  const sem = await s.pedir("POST", "/api/os", { ...NOVA, placa: "XYZ9876", telefone: "" });
  const r2 = await s.pedir("POST", `/api/os/${sem.dados.id}/itens`, { tipo: "peca", descricao: "X", valor: "1" });
  assert.strictEqual(r2.dados.whatsapp_orcamento, null, "sem telefone não tem link");
  await s.pedir("POST", `/api/os/${os.id}/status`, { status: "execucao" });
  const em = await s.pedir("GET", `/api/os/${os.id}`);
  assert.strictEqual(em.dados.whatsapp_orcamento, null, "em execução o orçamento já foi aprovado");
});

test("link do WhatsApp mantém o código do país e recusa telefone curto", () => {
  assert.strictEqual(Oficina.linkWhatsapp("5521999998888", "oi"), "https://wa.me/5521999998888?text=oi");
  assert.strictEqual(Oficina.linkWhatsapp("1199999", "oi"), null);
});

test("avisa carro pronto pelo WhatsApp com o valor a pagar", async (t) => {
  const s = await subir(); t.after(s.fechar);
  const { dados: os } = await s.pedir("POST", "/api/os", NOVA);
  await s.pedir("POST", `/api/os/${os.id}/itens`, { tipo: "servico", descricao: "Diagnóstico", valor: "90" });
  let r = await s.pedir("POST", `/api/os/${os.id}/status`, { status: "execucao" });
  assert.strictEqual(r.dados.whatsapp_pronto, null, "em execução ainda não está pronto");
  r = await s.pedir("POST", `/api/os/${os.id}/status`, { status: "pronto" });
  const texto = new URL(r.dados.whatsapp_pronto).searchParams.get("text");
  assert.match(texto, /^Olá, Ana! O Onix 2021 \(placa ABC1D23\) está pronto pra retirar/);
  assert.match(texto, /\*R\$ 90,00\*/);
  r = await s.pedir("POST", `/api/os/${os.id}/status`, { status: "entregue" });
  assert.strictEqual(r.dados.whatsapp_pronto, null, "entregue não avisa de novo");
});

test("relato com HTML e nome com aspas e emoji voltam como texto, cortados no limite", async (t) => {
  const s = await subir(); t.after(s.fechar);
  const r = await s.pedir("POST", "/api/os", { ...NOVA, nome: 'Zé "Bigode" 🔧 ' + "x".repeat(100), queixa: "<script>alert(1)</script>   barulho\n\nno motor" });
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.dados.cliente.length, 80);
  assert.ok(r.dados.cliente.startsWith('Zé "Bigode" 🔧'));
  assert.strictEqual(r.dados.queixa, "<script>alert(1)</script> barulho no motor");
});

test("cliente aprova o orçamento pelo link", async (t) => {
  const s = await subir(); t.after(s.fechar);
  const { dados: os } = await s.pedir("POST", "/api/os", NOVA);
  assert.match(os.codigo, /^[a-z0-9]{20}$/);
  const r = await s.pedir("POST", `/api/os/${os.id}/itens`, { tipo: "servico", descricao: "Diagnóstico", valor: "90" });
  const link = new URL(r.dados.link_aprovacao);
  assert.strictEqual(link.pathname, "/aprovar.html");
  assert.strictEqual(link.searchParams.get("c"), os.codigo);
  assert.match(new URL(r.dados.whatsapp_orcamento).searchParams.get("text"), new RegExp("Pra aprovar, toque aqui: " + r.dados.link_aprovacao.replace(/[.?]/g, "\\$&")));

  const ver = await s.pedir("GET", `/api/aprovacao/${os.codigo}`);
  assert.strictEqual(ver.dados.cliente, "Ana");
  assert.strictEqual(ver.dados.total, 9000);
  assert.strictEqual(ver.dados.pode_aprovar, true);
  assert.strictEqual(ver.dados.telefone, undefined, "a página pública não mostra o telefone");
  assert.strictEqual(ver.dados.codigo, undefined);

  const ok = await s.pedir("POST", `/api/aprovacao/${os.codigo}`);
  assert.ok(ok.dados.aprovada_em);
  assert.strictEqual(ok.dados.pode_aprovar, false);
  const na_oficina = await s.pedir("GET", `/api/os/${os.id}`);
  assert.strictEqual(na_oficina.dados.status, "execucao");
  assert.strictEqual(na_oficina.dados.aprovada_em, ok.dados.aprovada_em);
  const de_novo = await s.pedir("POST", `/api/aprovacao/${os.codigo}`);
  assert.strictEqual(de_novo.dados.aprovada_em, ok.dados.aprovada_em, "tocar duas vezes não muda a hora");
});

test("link de aprovação errado, vazio ou fora de hora volta frase inteira", async (t) => {
  const s = await subir(); t.after(s.fechar);
  for (const c of ["nao-existe", "a".repeat(20), "1%27%20OR%201%3D1"]) {
    const r = await s.pedir("GET", `/api/aprovacao/${c}`);
    assert.strictEqual(r.status, 404, c);
    assert.match(r.dados.erro, /Não achei esse orçamento/);
  }
  const { dados: os } = await s.pedir("POST", "/api/os", NOVA);
  let r = await s.pedir("POST", `/api/aprovacao/${os.codigo}`);
  assert.strictEqual(r.status, 400);
  assert.match(r.dados.erro, /vazio/);
  await s.pedir("POST", `/api/os/${os.id}/itens`, { tipo: "peca", descricao: "X", valor: "10" });
  await s.pedir("POST", `/api/os/${os.id}/status`, { status: "pronto" });
  r = await s.pedir("POST", `/api/aprovacao/${os.codigo}`);
  assert.strictEqual(r.status, 400);
  assert.match(r.dados.erro, /não está mais esperando/);
});

test("mudar o orçamento depois de aprovado pede a aprovação de novo", async (t) => {
  const s = await subir(); t.after(s.fechar);
  const { dados: os } = await s.pedir("POST", "/api/os", NOVA);
  await s.pedir("POST", `/api/os/${os.id}/itens`, { tipo: "peca", descricao: "X", valor: "10" });
  await s.pedir("POST", `/api/aprovacao/${os.codigo}`);
  await s.pedir("POST", `/api/os/${os.id}/status`, { status: "orcamento" });
  const r = await s.pedir("GET", `/api/aprovacao/${os.codigo}`);
  assert.strictEqual(r.dados.aprovada_em, null);
  assert.strictEqual(r.dados.pode_aprovar, true);
});

test("banco de antes do link de aprovação ganha código nas ordens antigas", () => {
  const { abrirBanco } = require("../lib/banco");
  const db = abrirBanco(":memory:");
  db.exec(`CREATE TABLE clientes (id INTEGER PRIMARY KEY, nome TEXT NOT NULL, telefone TEXT NOT NULL DEFAULT '');
    CREATE TABLE veiculos (id INTEGER PRIMARY KEY, placa TEXT NOT NULL UNIQUE, modelo TEXT NOT NULL DEFAULT '', cliente_id INTEGER NOT NULL);
    CREATE TABLE ordens (id INTEGER PRIMARY KEY, veiculo_id INTEGER NOT NULL, queixa TEXT NOT NULL, km INTEGER, status TEXT NOT NULL DEFAULT 'orcamento', criada_em TEXT NOT NULL, atualizada_em TEXT NOT NULL);
    INSERT INTO clientes VALUES (1, 'Velho', ''); INSERT INTO veiculos VALUES (1, 'AAA1111', '', 1);
    INSERT INTO ordens VALUES (1, 1, 'antiga', NULL, 'orcamento', '2026-01-01', '2026-01-01');`);
  const o = Oficina.criar(db);
  assert.match(o.obter(1).codigo, /^[a-z0-9]{20}$/);
});

test("histórico do veículo pela placa", async (t) => {
  const s = await subir(true); t.after(s.fechar);
  const r = await s.pedir("GET", "/api/veiculos/rio-2a18/historico");
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.dados.placa, "RIO2A18");
  assert.strictEqual(r.dados.cliente, "Mariana Souza");
  assert.deepStrictEqual(r.dados.ordens.map((o) => o.status), ["aguardando", "entregue"], "a mais nova primeiro, com as entregues");
  assert.strictEqual(r.dados.ordens[1].km, 38950);
  assert.ok(r.dados.ordens[1].itens.some((i) => i.descricao === "Filtro de óleo"));
  assert.strictEqual(r.dados.gasto_total, 38190 + (4 * 4500 + 3200 + 25000));
  assert.strictEqual(r.dados.ordens[0].telefone, undefined);
});

test("histórico de placa inválida ou que nunca veio volta frase inteira", async (t) => {
  const s = await subir(); t.after(s.fechar);
  let r = await s.pedir("GET", "/api/veiculos/12/historico");
  assert.strictEqual(r.status, 400);
  assert.match(r.dados.erro, /Confira a placa/);
  r = await s.pedir("GET", "/api/veiculos/ZZZ9Z99/historico");
  assert.strictEqual(r.status, 404);
  assert.match(r.dados.erro, /ainda não passou pela oficina\.$/);
});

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

test("estoque de peças: cadastra, ajusta e avisa o que está acabando", async (t) => {
  const s = await subir(); t.after(s.fechar);
  let r = await s.pedir("POST", "/api/estoque", { nome: "Filtro de ar", quantidade: "3", minimo: "2", preco: "45,90" });
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.dados.preco_centavos, 4590);
  assert.strictEqual(r.dados.acabando, false);
  const id = r.dados.id;
  r = await s.pedir("POST", `/api/estoque/${id}/ajuste`, { delta: -1 });
  assert.strictEqual(r.dados.quantidade, 2);
  assert.strictEqual(r.dados.acabando, true, "no mínimo já avisa");
  r = await s.pedir("POST", `/api/estoque/${id}/ajuste`, { delta: -5 });
  assert.strictEqual(r.status, 400);
  assert.match(r.dados.erro, /só tem 2 de Filtro de ar\.$/);
  r = await s.pedir("POST", "/api/estoque", { nome: "filtro DE AR" });
  assert.strictEqual(r.status, 400, "mesmo nome com outra caixa");
  assert.match(r.dados.erro, /já está no estoque/);
  await s.pedir("POST", "/api/estoque", { nome: "Vela de ignição", quantidade: 20, minimo: 4 });
  const { dados } = await s.pedir("GET", "/api/estoque");
  assert.deepStrictEqual(dados.pecas.map((p) => p.nome), ["Filtro de ar", "Vela de ignição"], "o que está acabando vem primeiro");
  assert.strictEqual(dados.acabando, 1);
});

test("estoque com dado errado volta frase inteira", async (t) => {
  const s = await subir(); t.after(s.fechar);
  for (const corpo of [{ nome: "" }, { nome: "X", quantidade: "-1" }, { nome: "X", minimo: "abc" }, { nome: "X", preco: "1,2,3" }]) {
    const r = await s.pedir("POST", "/api/estoque", corpo);
    assert.strictEqual(r.status, 400, JSON.stringify(corpo));
    assert.match(r.dados.erro, /\.$/);
  }
  let r = await s.pedir("POST", "/api/estoque/999/ajuste", { delta: 1 });
  assert.strictEqual(r.status, 404);
  const { dados: p } = await s.pedir("POST", "/api/estoque", { nome: "Y" });
  r = await s.pedir("POST", `/api/estoque/${p.id}/ajuste`, { delta: "zero" });
  assert.strictEqual(r.status, 400);
});

test("baixa do estoque pela OS: sai na execução, volta se a OS voltar pro orçamento", async (t) => {
  const s = await subir(); t.after(s.fechar);
  const { dados: peca } = await s.pedir("POST", "/api/estoque", { nome: "Filtro de óleo", quantidade: 5, minimo: 1, preco: "35,00" });
  const { dados: os } = await s.pedir("POST", "/api/os", NOVA);
  let r = await s.pedir("POST", `/api/os/${os.id}/itens`, { tipo: "peca", peca_id: peca.id, qtd: 2 });
  assert.strictEqual(r.dados.itens[0].descricao, "Filtro de óleo", "a descrição vem do estoque");
  assert.strictEqual(r.dados.itens[0].valor_centavos, 3500, "o preço vem do estoque");
  const qtd = async () => (await s.pedir("GET", "/api/estoque")).dados.pecas.find((p) => p.id === peca.id).quantidade;
  assert.strictEqual(await qtd(), 5, "no orçamento ainda não sai");
  await s.pedir("POST", `/api/os/${os.id}/status`, { status: "execucao" });
  assert.strictEqual(await qtd(), 3, "na execução sai");
  await s.pedir("POST", `/api/os/${os.id}/status`, { status: "pronto" });
  assert.strictEqual(await qtd(), 3, "não sai duas vezes");
  r = await s.pedir("POST", `/api/os/${os.id}/itens`, { tipo: "peca", peca_id: peca.id, qtd: 1 });
  assert.strictEqual(await qtd(), 2, "item novo com a OS andando sai na hora");
  await s.pedir("DELETE", `/api/os/${os.id}/itens/${r.dados.itens[1].id}`);
  assert.strictEqual(await qtd(), 3, "tirar o item devolve");
  await s.pedir("POST", `/api/os/${os.id}/status`, { status: "orcamento" });
  assert.strictEqual(await qtd(), 5, "voltar pro orçamento devolve tudo");
});

test("aprovação do cliente pelo link também dá baixa no estoque", async (t) => {
  const s = await subir(); t.after(s.fechar);
  const { dados: peca } = await s.pedir("POST", "/api/estoque", { nome: "Vela", quantidade: 4 });
  const { dados: os } = await s.pedir("POST", "/api/os", NOVA);
  await s.pedir("POST", `/api/os/${os.id}/itens`, { tipo: "peca", peca_id: peca.id, qtd: 4, valor: "20" });
  await s.pedir("POST", `/api/aprovacao/${os.codigo}`);
  const { dados } = await s.pedir("GET", "/api/estoque");
  assert.strictEqual(dados.pecas[0].quantidade, 0);
  assert.strictEqual(dados.pecas[0].acabando, true);
  const r = await s.pedir("POST", `/api/os/${os.id}/itens`, { tipo: "peca", peca_id: 999, valor: "1" });
  assert.strictEqual(r.status, 400);
  assert.match(r.dados.erro, /não está mais no estoque/);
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

test("entrada do veículo: combustível, avarias e fotos, com frase inteira pro que não pode", async (t) => {
  const s = await subir(true); t.after(s.fechar);
  const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
  let r = await s.pedir("POST", "/api/os/3/entrada", { combustivel: "1/4", avarias: "  Risco   na porta  " });
  assert.deepStrictEqual(r.dados.entrada, { combustivel: "1/4", combustivel_nome: "1/4", avarias: "Risco na porta" });
  r = await s.pedir("POST", "/api/os/3/entrada", { combustivel: "transbordando" });
  assert.strictEqual(r.status, 400);
  assert.match(r.dados.erro, /^Escolha o combustível/);
  r = await s.pedir("POST", "/api/os/3/fotos", { imagem: png });
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.dados.fotos.length, 1);
  assert.strictEqual(r.dados.fotos[0].imagem, png);
  for (const imagem of ["javascript:alert(1)", "data:image/svg+xml;base64,PHN2Zz4=", "", null]) {
    r = await s.pedir("POST", "/api/os/3/fotos", { imagem });
    assert.strictEqual(r.status, 400, String(imagem));
    assert.match(r.dados.erro, /Essa foto não abriu/);
  }
  r = await s.pedir("POST", "/api/os/3/fotos", { imagem: "data:image/jpeg;base64," + "A".repeat(950000) });
  assert.strictEqual(r.status, 400);
  assert.match(r.dados.erro, /grande demais/);
  r = await s.pedir("POST", "/api/os/3/fotos", { imagem: "data:image/jpeg;base64," + "A".repeat(1_200_000) });
  assert.strictEqual(r.status, 413, "acima de 1 MB nem entra");
  assert.match(r.dados.erro, /^A foto ficou grande demais/);
  for (let n = 2; n <= 8; n++) assert.strictEqual((await s.pedir("POST", "/api/os/3/fotos", { imagem: png })).status, 200);
  r = await s.pedir("POST", "/api/os/3/fotos", { imagem: png });
  assert.match(r.dados.erro, /até 8 fotos/);
  const { dados: os3 } = await s.pedir("GET", "/api/os/3");
  r = await s.pedir("DELETE", `/api/os/3/fotos/${os3.fotos[0].id}`);
  assert.strictEqual(r.dados.fotos.length, 7);
  r = await s.pedir("DELETE", `/api/os/3/fotos/${os3.fotos[0].id}`);
  assert.strictEqual(r.status, 404);
  r = await s.pedir("DELETE", `/api/os/1/fotos/${os3.fotos[1].id}`);
  assert.strictEqual(r.status, 404, "foto de outra ordem não se apaga por esta");
  // Entregue, a entrada e as fotos ficam como estão.
  r = await s.pedir("POST", "/api/os/6/entrada", { combustivel: "cheio" });
  assert.match(r.dados.erro, /já foi entregue/);
  r = await s.pedir("POST", "/api/os/6/fotos", { imagem: png });
  assert.match(r.dados.erro, /já foi entregue/);
  const { dados: aprov } = await s.pedir("GET", "/api/aprovacao/demo0000000000000001");
  assert.ok(!("fotos" in aprov) && !("entrada" in aprov), "a página do cliente não mostra fotos nem avarias");
});
