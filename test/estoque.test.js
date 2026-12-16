const { test } = require("node:test");
const assert = require("node:assert");
const { subir, NOVA, Oficina } = require("./ajuda");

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
