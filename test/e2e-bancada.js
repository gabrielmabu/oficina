// A bancada: folha de impressão, desfazer, entrada do veículo, listas, estoque e ilustração.
const { assert, conferir, semRolagemLateral, alvosGrandes } = require("./e2e-ajuda");

module.exports = async function (page, base) {
  await conferir("folha de impressão", async () => {
    await page.evaluate(() => { location.hash = "#/os/2"; });
    await page.waitForSelector("#imprimir");
    assert.strictEqual(await page.isVisible("#folha-cabeca"), false, "na tela, o cabeçalho da folha não aparece");
    await page.evaluate(() => { window.impressoes = 0; window.print = () => { window.impressoes += 1; }; });
    await page.click("#imprimir");
    assert.strictEqual(await page.evaluate(() => window.impressoes), 1, "o botão abre a impressão do navegador");
    await page.emulateMedia({ media: "print" });
    try {
      assert.match(await page.textContent(".folha-titulo"), /^(Orçamento|Ordem de serviço) nº 2 · aberta em \d\d\/\d\d\/\d{4}$/);
      for (const sel of ["#folha-cabeca", ".cabeca-os h1", ".itens li", "#total", ".assinatura"]) assert.ok(await page.isVisible(sel), sel + " sai no papel");
      for (const sel of [".topo", "#imprimir", "#form-item", ".botao-remover", ".acoes button", ".voltar"])
        assert.ok(!(await page.$$eval(sel, (l) => l.some((e) => e.offsetParent))), sel + " não sai no papel");
      assert.match(await page.textContent(".cabeca-os"), /HB20[\s\S]*Carlos Pereira[\s\S]*Revisão dos 90 mil km/);
      if (page.context().browser()?.browserType().name() === "chromium") {
        const pdf = (await page.pdf({ format: "A4" })).toString("latin1");
        assert.ok(pdf.startsWith("%PDF"), "sai um PDF");
        assert.strictEqual((pdf.match(/\/Type\s*\/Page[^s]/g) || []).length, 1, "a OS com 3 itens cabe numa folha A4");
      }
    } finally { await page.emulateMedia({ media: "screen" }); }
  });

  await conferir("desfaz remoção de item", async () => {
    // A mão suja de graxa toca em "Tirar" no item errado: dá pra desfazer na hora, com o mesmo valor e quantidade.
    await page.evaluate(() => { location.hash = "#/os/2"; });
    await page.waitForSelector(".itens li");
    const antes = await page.textContent("#total");
    const itens = async () => page.$$eval(".itens li .item-desc", (l) => l.map((x) => x.textContent.replace(/\s+/g, " ").trim()).sort());
    const listaAntes = await itens();
    assert.strictEqual(await page.$("#desfazer"), null, "sem nada tirado, sem desfazer");
    await page.click(".itens li:has-text('Óleo 5W30') [data-remover]");
    await page.waitForSelector("#desfazer");
    assert.match(await page.textContent(".desfazer"), /Você tirou “Óleo 5W30 sintético \(litro\)”/);
    assert.notStrictEqual(await page.textContent("#total"), antes);
    assert.strictEqual(await page.evaluate(() => document.activeElement.id), "desfazer", "o foco vai pro Desfazer");
    await semRolagemLateral(page);
    await alvosGrandes(page);
    await page.click("#desfazer");
    await page.waitForFunction((t) => document.querySelector("#total").textContent === t, antes);
    assert.deepStrictEqual(await itens(), listaAntes, "o item volta com a quantidade e o valor de antes");
    assert.strictEqual(await page.$("#desfazer"), null, "desfeito, o aviso some");
    // Tirar e sair da ordem: o desfazer não aparece em outra OS.
    await page.click(".itens li:has-text('Filtro de óleo') [data-remover]");
    await page.waitForSelector("#desfazer");
    await page.evaluate(() => { location.hash = "#/os/1"; });
    await page.waitForSelector(".cabeca-os h1:has-text('RIO2A18')");
    assert.strictEqual(await page.$("#desfazer"), null);
  });

  await conferir("entrada do veículo com fotos", async () => {
    // O Gol acabou de chegar: anota combustível e o risco que já tinha, e tira a foto.
    await page.evaluate(() => { location.hash = "#/os/3"; });
    await page.waitForSelector("#entrada[open]");
    assert.match(await page.textContent("#resumo-entrada"), /ainda não anotada/);
    await page.click("#comb-reserva");
    await page.fill("#avarias", "Risco na porta traseira direita");
    await page.click("#form-entrada button[type=submit]");
    await page.waitForFunction(() => /combustível na reserva/.test(document.querySelector("#resumo-entrada").textContent));
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAEElEQVR4nGM4FM4DRwzEcQDnwxJR+s1gNgAAAABJRU5ErkJggg==", "base64");
    if (!(await page.$("#entrada[open]"))) await page.click("#entrada summary");
    // Um arquivo que não é foto (o PDF que veio junto na galeria): frase inteira, e a tela continua lá.
    await page.setInputFiles("#foto-entrada", { name: "nota.png", mimeType: "image/png", buffer: Buffer.from("isto não é imagem") });
    await page.waitForSelector("#erro-foto:not([hidden])");
    assert.strictEqual(await page.textContent("#erro-foto"), "Essa foto não abriu. Tire de novo ou escolha outra da galeria.");
    await page.setInputFiles("#foto-entrada", { name: "risco.png", mimeType: "image/png", buffer: png });
    await page.waitForSelector(".fotos img");
    assert.match(await page.getAttribute(".fotos img", "src"), /^data:image\/jpeg;base64,/, "a foto sobe reduzida, em JPEG");
    assert.match(await page.textContent("#resumo-entrada"), /combustível na reserva · 1 foto/);
    assert.strictEqual(await page.inputValue("#avarias"), "Risco na porta traseira direita");
    await semRolagemLateral(page);
    await alvosGrandes(page);
    await page.emulateMedia({ media: "print" });
    try { assert.match(await page.textContent("#entrada-impressa"), /Entrada do veículo: combustível na reserva · 1 foto\. Já tinha: Risco na porta traseira direita\./);
      assert.ok(await page.isVisible("#entrada-impressa"), "a entrada sai na folha, junto da assinatura"); }
    finally { await page.emulateMedia({ media: "screen" }); }
    await page.click("[data-tirar-foto]");
    await page.waitForFunction(() => !document.querySelector(".fotos img"));
    assert.match(await page.textContent("#resumo-entrada"), /^combustível na reserva$/);
  });

  await conferir("listas compactas", async () => {
    // Em 327px, cada cartão do pátio e das entregues, e cada peça fechada do estoque, cabe em 72px.
    const alturas = async (sel) => page.$$eval(sel, (l) => l.map((c) => Math.round(c.getBoundingClientRect().height)));
    await page.evaluate(() => { location.hash = "#/"; });
    await page.waitForSelector(".grupo .cartao");
    const patio = await alturas(".grupo .cartao");
    assert.ok(patio.length >= 3 && patio.every((h) => h <= 72), `cartões do pátio: ${patio.join(", ")}px — ${(await page.$$eval(".grupo .cartao", (l) => l.map((c) => c.innerText.replace(/\s+/g, " ")))).join(" / ")}`);
    assert.strictEqual(await page.$$eval(".grupo .cartao", (l) => l.filter((c) => c.querySelectorAll(".icone-abrir").length === 1).length), patio.length, "uma seta de abrir em cada cartão");
    await page.evaluate(() => { location.hash = "#/entregues"; });
    await page.waitForSelector("#resumo-entregues");
    const entregues = await alturas(".compacto .cartao");
    assert.ok(entregues.length >= 3 && entregues.every((h) => h <= 72), `cartões das entregues: ${entregues.join(", ")}px`);
    await page.evaluate(() => { location.hash = "#/estoque"; });
    await page.waitForSelector(".estoque .peca");
    const pecas = await alturas(".estoque .peca");
    assert.ok(pecas.length >= 5 && pecas.every((h) => h <= 72), `peças do estoque: ${pecas.join(", ")}px`);
    assert.match(await page.textContent(".peca.acabando:has-text('Pneu') .so-leitor"), /acabando/, "o leitor de tela ouve que está acabando");
    await semRolagemLateral(page);
    await alvosGrandes(page);
    await page.evaluate(() => { location.hash = "#/"; });
    await page.waitForSelector(".abas");
  });

  await conferir("estoque de peças", async () => {
    await page.click(".abas a[href='#/estoque']");
    await page.waitForSelector("#resumo-estoque");
    assert.match(await page.textContent("#resumo-estoque"), /2 peças acabando/);
    const primeira = await page.$$eval(".estoque .peca .peca-nome", (l) => l.map((x) => x.textContent.trim()));
    assert.deepStrictEqual(primeira.slice(0, 2).sort(), ["Pneu 175/65 R14", "Óleo 5W30 sintético (litro)"], "as que estão acabando vêm primeiro");
    const pneu = ".peca:has-text('Pneu 175/65 R14')";
    assert.strictEqual(await page.textContent(pneu + " .quantidade"), "0");
    assert.strictEqual(await page.isVisible(pneu + " [data-ajuste='-1']"), false, "fechada, a peça mostra só o nome e a quantidade");
    await page.click(pneu + " summary");
    await page.click(pneu + " [data-ajuste='-1']");
    await page.waitForSelector("#erro-estoque:not([hidden])");
    assert.match(await page.textContent("#erro-estoque"), /Não dá pra tirar 1: só tem 0 de Pneu/);
    await page.click(pneu + " [data-ajuste='1']");
    await page.waitForFunction(() => [...document.querySelectorAll(".peca")].find((li) => li.textContent.includes("Pneu 175/65 R14")).querySelector(".quantidade").textContent === "1");
    await page.fill("#peca-nome", "Filtro de ar");
    await page.fill("#peca-quantidade", "6");
    await page.fill("#peca-minimo", "2");
    await page.fill("#peca-preco", "45,90");
    await page.click("#form-peca button[type=submit]");
    await page.waitForSelector(".peca:has-text('Filtro de ar')");
    assert.strictEqual(await page.textContent(".peca:has-text('Filtro de ar') .quantidade"), "6");
    assert.match(await page.textContent(".peca:has-text('Filtro de ar') .peca-info"), /mínimo 2 · R\$ 45,90/);
    await semRolagemLateral(page);
    await alvosGrandes(page);
  });

  await conferir("ilustração da oficina", async () => {
    const desenhos = async () => page.$$eval("svg.ilustracao", (l) => l.map((x) => [[...x.classList].find((c) => c.startsWith("ilustracao-")), x.getAttribute("aria-hidden")]));
    assert.deepStrictEqual(await desenhos(), [["ilustracao-prancheta", "true"]], "estoque: a prancheta no cadastro");
    await page.click(".abas a[href='#/']");
    await page.waitForSelector(".grupo");
    assert.deepStrictEqual(await desenhos(), [["ilustracao-elevador", "true"]], "pátio: o carro no elevador");
    await page.click("#nova-os");
    await page.waitForSelector("#form-nova");
    assert.deepStrictEqual(await desenhos(), [["ilustracao-prancheta", "true"]], "nova ordem: a prancheta");
    assert.strictEqual(await page.$$eval("#form-nova svg.icone", (l) => l.length), 3, "ícones em veículo, cliente e relato");
    await semRolagemLateral(page);
  });

  await conferir("baixa do estoque pela OS", async () => {
    await page.evaluate(() => { location.hash = "#/os/1"; });
    await page.waitForSelector("#peca-estoque");
    await page.check("#tipo-servico");
    assert.strictEqual(await page.isVisible("#peca-estoque"), false, "mão de obra não tem estoque");
    await page.check("#tipo-peca");
    await page.selectOption("#peca-estoque", { label: "Filtro de ar · tem 6" });
    assert.strictEqual(await page.inputValue("#descricao"), "Filtro de ar");
    assert.strictEqual(await page.inputValue("#valor"), "45,90");
    await page.fill("#qtd", "2");
    await page.click("#form-item button[type=submit]");
    await page.waitForSelector(".itens li:has-text('Filtro de ar') .do-estoque");
    await page.click("[data-status-para=execucao]");
    await page.waitForFunction(() => document.querySelector(".andamento").textContent.includes("execução"));
    assert.match(await page.textContent(".itens li:has-text('Filtro de ar') .do-estoque"), /saiu do estoque/);
    await page.evaluate(() => { location.hash = "#/estoque"; });
    await page.waitForSelector(".peca:has-text('Filtro de ar')");
    assert.strictEqual(await page.textContent(".peca:has-text('Filtro de ar') .quantidade"), "4");
    await alvosGrandes(page);
  });
};
