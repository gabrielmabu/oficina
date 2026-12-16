// A ordem de serviço do começo ao fim: pátio, abrir, orçamento, WhatsApp, aprovação, histórico.
const { assert, conferir, semRolagemLateral, alvosGrandes } = require("./e2e-ajuda");

module.exports = async function (page, base) {
  await conferir("pátio agrupa as ordens por andamento", async () => {
    await page.goto(base + "/");
    await page.waitForSelector(".grupo[data-status=aguardando] .cartao");
    const titulos = await page.$$eval(".grupo h2", (h) => h.map((x) => x.firstChild.textContent.trim()));
    assert.deepStrictEqual(titulos, ["Em orçamento", "Aguardando aprovação", "Em execução", "Pronto pra retirar"]);
    assert.match(await page.textContent(".grupo[data-status=aguardando] .cartao"), /RIO2A18[\s\S]*R\$ 381,90/);
    await semRolagemLateral(page);
    await alvosGrandes(page);
  });

  await conferir("abre ordem de serviço com cliente, veículo e relato", async () => {
    await page.click("#nova-os");
    await page.waitForSelector("#form-nova");
    await page.click("#form-nova button[type=submit]");
    assert.match(await page.textContent("#erro-nova"), /Preencha placa/);
    assert.strictEqual(await page.getAttribute("#placa", "aria-invalid"), "true");
    await page.fill("#placa", "1234");
    await page.fill("#nome", "Ana Dias");
    await page.fill("#queixa", "<b>Barulho</b> no freio ao parar");
    await page.click("#form-nova button[type=submit]");
    await page.waitForFunction(() => /Confira a placa/.test(document.querySelector("#erro-nova").textContent));
    await page.fill("#placa", "abc1d23");
    await page.fill("#modelo", "Onix 1.0 2021");
    await page.fill("#km", "48210");
    await page.fill("#telefone", "11 98765-4321");
    await semRolagemLateral(page);
    await page.click("#form-nova button[type=submit]");
    await page.waitForSelector(".cabeca-os");
    assert.match(await page.textContent(".cabeca-os h1"), /ABC1D23/);
    assert.match(await page.textContent(".cabeca-os"), /Ana Dias[\s\S]*<b>Barulho<\/b> no freio/);
    assert.strictEqual(await page.$(".cabeca-os .queixa b"), null, "HTML do relato vira texto, não marcação");
    assert.strictEqual((await page.textContent(".andamento")).trim(), "Em orçamento");
  });

  await conferir("orçamento soma peças e mão de obra", async () => {
    await page.fill("#descricao", "Pastilha de freio");
    await page.fill("#valor", "189,90");
    await page.dblclick("#form-item button[type=submit]");
    await page.waitForFunction(() => document.querySelectorAll(".itens li").length >= 1);
    await page.waitForTimeout(300);
    assert.strictEqual(await page.$$eval(".itens li", (l) => l.length), 1, "toque duplo pôs o item duas vezes");
    await page.check("#tipo-servico");
    await page.fill("#descricao", "Troca das pastilhas");
    await page.fill("#qtd", "1");
    await page.fill("#valor", "150");
    await page.click("#form-item button[type=submit]");
    await page.waitForFunction(() => document.querySelectorAll(".itens li").length === 2);
    assert.strictEqual(await page.textContent("#total"), "R$ 339,90");
    await page.fill("#descricao", "Coisa");
    await page.fill("#valor", "abc");
    await page.click("#form-item button[type=submit]");
    await page.waitForFunction(() => /Confira o valor/.test(document.querySelector("#erro-item").textContent));
    await page.click(".itens li:first-child [data-remover]");
    await page.waitForFunction(() => document.querySelectorAll(".itens li").length === 1);
    assert.strictEqual(await page.textContent("#total"), "R$ 150,00");
    await semRolagemLateral(page);
  });

  await conferir("manda orçamento pelo WhatsApp", async () => {
    assert.match(await page.textContent(".cabeca-os"), /\(11\) 98765-4321/);
    const link = new URL(await page.getAttribute("#whats-orcamento", "href"));
    assert.strictEqual(link.origin + link.pathname, "https://wa.me/5511987654321");
    assert.match(link.searchParams.get("text"), /Troca das pastilhas[\s\S]*Total: R\$ 150,00/);
    assert.strictEqual(await page.getAttribute("#whats-orcamento", "target"), "_blank");
    await alvosGrandes(page);
  });

  await conferir("cliente aprova o orçamento pelo link", async () => {
    // No servidor, o link da OS que acabou de ser aberta. Na demonstração cada página começa do zero, então o
    // cliente abre o link fixo da OS de exemplo que está aguardando aprovação.
    const demo = /\/oficina\/app/.test(page.url());
    const link = demo ? base + "/aprovar.html?c=demo0000000000000001"
      : await page.evaluate(() => new URL(document.querySelector("#whats-orcamento").href).searchParams.get("text").match(/toque aqui: (\S+)/)[1]);
    const [nome, placa, item, total] = demo ? ["Mariana", "RIO2A18", "Troca das pastilhas e sangria", "R$ 381,90"] : ["Ana", "ABC1D23", "Troca das pastilhas", "R$ 150,00"];
    const cliente = await page.context().newPage();
    await cliente.goto(link);
    await cliente.waitForSelector("#aprovar");
    assert.strictEqual(await cliente.textContent("h1"), `Olá, ${nome}!`);
    assert.match(await cliente.textContent("main"), new RegExp(`${placa}[\\s\\S]*${item}`));
    assert.doesNotMatch(await cliente.textContent("main"), /98765|Dias|Souza|21987/, "sem telefone nem sobrenome na página pública");
    assert.strictEqual(await cliente.textContent("#aprovar"), `Aprovar orçamento de ${total}`);
    assert.ok(await cliente.$(".placa svg.icone-carro"), "a página do cliente usa os mesmos ícones");
    await semRolagemLateral(cliente);
    await alvosGrandes(cliente);
    assert.ok(await cliente.$(".cabeca-cliente svg.ilustracao-prancheta"), "página do cliente com a prancheta");
    assert.strictEqual((await cliente.textContent(".topo .marca")).trim(), "Rampa", "o nome da marca também na página do cliente");
    await cliente.click("#aprovar");
    await cliente.waitForSelector("#resposta");
    assert.ok(await cliente.$("#resposta svg.ilustracao-aprovado"), "aprovado com a folha e o check");
    assert.match(await cliente.textContent("#resposta"), /Orçamento aprovado em/);
    await cliente.close();
    if (!demo) {
      await page.reload();
      await page.waitForSelector("#aprovado-em");
      assert.match(await page.textContent(".andamento"), /execução/);
      assert.strictEqual(await page.$("#whats-orcamento"), null, "aprovado não pede de novo");
    }
  });

  await conferir("ícones de um conjunto só", async () => {
    const icones = async () => page.$$eval("svg.icone", (l) => l.map((x) => [...x.classList].find((c) => c.startsWith("icone-"))));
    const naOrdem = await icones();
    for (const n of ["icone-carro", "icone-relato", "icone-peca", "icone-mao_de_obra", "icone-lixeira", "icone-voltar", "icone-mais"]) assert.ok(naOrdem.includes(n) || n === "icone-peca" && naOrdem.includes("icone-mao_de_obra"), "falta " + n);
    assert.ok((await page.$$eval("svg.icone", (l) => l.every((x) => x.getAttribute("aria-hidden") === "true"))), "ícone é decorativo");
    // uma cor de destaque: só um botão cheio (laranja) por vez na cabeça da OS
    assert.ok((await page.$$(".cabeca-os .botao-cheio")).length <= 1, "mais de uma ação principal");
  });

  await conferir("ordem anda de orçamento até pronto e aparece no pátio", async () => {
    if (await page.$("[data-status-para=aguardando]")) {
      await page.click("[data-status-para=aguardando]");
      await page.waitForFunction(() => document.querySelector(".andamento").textContent.includes("Aguardando"));
      await page.click("[data-status-para=execucao]");
      await page.waitForFunction(() => document.querySelector(".andamento").textContent.includes("execução"));
    }
    assert.strictEqual(await page.$("#whats-orcamento"), null, "aprovado não pede de novo");
    await page.click("[data-status-para=pronto]");
    await page.waitForFunction(() => document.querySelector(".andamento").textContent.includes("Pronto"));
  });

  await conferir("avisa carro pronto pelo WhatsApp", async () => {
    const link = new URL(await page.getAttribute("#whats-pronto", "href"));
    assert.strictEqual(link.origin + link.pathname, "https://wa.me/5511987654321");
    assert.match(link.searchParams.get("text"), /está pronto pra retirar[\s\S]*R\$ 150,00/);
    await alvosGrandes(page);
    await page.click(".voltar a");
    await page.waitForSelector(".grupo[data-status=pronto] .cartao");
    assert.match(await page.textContent(".grupo[data-status=pronto]"), /ABC1D23/);
  });

  await conferir("histórico do veículo pela placa", async () => {
    await page.evaluate(() => { location.hash = "#/"; }); // sem recarregar: na demonstração recarregar zera os dados
    await page.waitForSelector("#busca-placa");
    await page.fill("#placa-busca", "zzz9z99");
    await page.click("#busca-placa button");
    await page.waitForSelector(".aviso-erro");
    assert.match(await page.textContent(".aviso-erro"), /ZZZ9Z99 ainda não passou pela oficina/);
    await page.evaluate(() => { location.hash = "#/"; }); // sem recarregar: na demonstração recarregar zera os dados
    await page.waitForSelector("#busca-placa");
    await page.fill("#placa-busca", "rio-2a18");
    await page.click("#busca-placa button");
    await page.waitForSelector(".historico .cartao");
    assert.match(await page.textContent("#resumo-historico"), /2 visitas/);
    const cartoes = await page.$$eval(".historico .cartao", (l) => l.map((c) => c.textContent));
    assert.match(cartoes[0], /Aguardando aprovação/);
    assert.match(cartoes[1], /38\.950 km[\s\S]*Entregue[\s\S]*Revisão dos 40 mil km[\s\S]*Filtro de óleo/);
    const icones = await page.$$eval(".historico .cartao", (l) => l.map((c) => [...c.querySelectorAll("svg.icone")].map((i) => i.getAttribute("class").replace("icone icone-", ""))));
    assert.deepStrictEqual(icones[1], ["calendario", "relato", "mao_de_obra"], "data, relato e o que foi feito com ícone");
    assert.ok(await page.$(".cabeca-os .icone-cliente"), "o cliente com ícone no cabeçalho");
    await semRolagemLateral(page);
    await alvosGrandes(page);
    await page.click(".historico li:first-child .cartao");
    await page.waitForSelector("#ver-historico");
    assert.match(await page.textContent(".cabeca-os h1"), /RIO2A18/);
    await page.click("#ver-historico");
    await page.waitForSelector(".historico .cartao");
  });

  await conferir("cliente que volta", async () => {
    // Mesma placa digitada com traço e minúscula, outra queixa, sem telefone e sem modelo: o histórico junta tudo e o
    // telefone antigo fica.
    await page.evaluate(() => { location.hash = "#/nova"; });
    await page.waitForSelector("#form-nova");
    await page.fill("#placa", "rio-2a18");
    await page.fill("#nome", "Mariana Souza");
    await page.fill("#queixa", "Troca de óleo e filtro, " + "barulho estranho ".repeat(20));
    await page.click("#form-nova button[type=submit]");
    await page.waitForSelector(".cabeca-os");
    assert.match(await page.textContent(".cabeca-os"), /Onix 1\.0 2021[\s\S]*Mariana Souza · \(21\) 98765-4321/, "modelo e telefone de antes ficam");
    await page.click("#ver-historico");
    await page.waitForSelector(".historico .cartao");
    assert.match(await page.textContent("#resumo-historico"), /3 visitas/);
    const primeira = await page.textContent(".historico li:first-child .cartao");
    assert.match(primeira, /Em orçamento[\s\S]*Troca de óleo e filtro/, "a visita nova vem primeiro");
    assert.ok(await page.$(".historico li:first-child .icone-relato"));
    await semRolagemLateral(page);
    await alvosGrandes(page);
  });

};
