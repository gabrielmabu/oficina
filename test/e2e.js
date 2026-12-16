// O caminho de quem usa, no Chromium, num celular de 327px: primeiro no servidor, depois na demonstração do Pages.
const assert = require("node:assert");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const express = require("express");
const { chromium } = require("playwright");
const { montarApp } = require("../server");
const { conferir, semRolagemLateral, alvosGrandes, conferidas } = require("./e2e-ajuda");
const ouvir = (app) => new Promise((ok) => { const s = app.listen(0, () => ok(s)); });

// O caminho inteiro, na ordem (cada parte usa o que a anterior deixou nos dados).
async function caminhoDaOficina(page, base) {
  await require("./e2e-ordem")(page, base);
  await require("./e2e-dinheiro")(page, base);
  await require("./e2e-bancada")(page, base);
  await require("./e2e-agenda")(page, base);
}

(async () => {
  const navegador = await chromium.launch();
  const contexto = { viewport: { width: 327, height: 740 }, isMobile: true, hasTouch: true };
  const servidor = await ouvir(montarApp({ dbPath: ":memory:", demo: true }));
  const saida = path.join(__dirname, "..", "demo");
  try {
    const page = await (await navegador.newContext(contexto)).newPage();
    const erros = [];
    page.on("pageerror", (e) => erros.push(e.message));
    await caminhoDaOficina(page, `http://127.0.0.1:${servidor.address().port}`);
    await conferir("ordem que não existe mostra frase inteira", async () => {
      await page.goto(`http://127.0.0.1:${servidor.address().port}/#/os/999`);
      await page.waitForSelector(".aviso-erro");
      assert.match(await page.textContent(".aviso-erro"), /Não achei essa ordem de serviço/);
    });
    await conferir("pátio vazio no primeiro dia mostra o desenho e o caminho", async () => {
      const vazio = await ouvir(montarApp({ dbPath: ":memory:" }));
      try {
        await page.goto(`http://127.0.0.1:${vazio.address().port}/`);
        await page.waitForSelector(".vazio");
        assert.match(await page.textContent(".vazio"), /Nenhum veículo no pátio agora/);
        assert.ok(await page.$(".vazio svg.ilustracao-elevador"));
        await page.click(".vazio a.botao");
        await page.waitForSelector("#form-nova");
        await page.goto(`http://127.0.0.1:${vazio.address().port}/#/estoque`);
        await page.waitForSelector(".vazio");
        assert.match(await page.textContent(".vazio"), /Nenhuma peça no estoque ainda/);
        await semRolagemLateral(page);
        await alvosGrandes(page);
      } finally { vazio.close(); }
    });
    assert.deepStrictEqual(erros, []);

    // A demonstração do Pages: sem servidor de API, tudo no navegador.
    execFileSync(process.execPath, [path.join(__dirname, "..", "scripts", "demo.js")], { env: { ...process.env, DEMO_SAIDA: saida }, stdio: "pipe" });
    const estatico = await ouvir(express().use("/oficina/app", express.static(saida)));
    try {
      const demo = await (await navegador.newContext(contexto)).newPage();
      demo.on("pageerror", (e) => erros.push(e.message));
      await conferir("demonstração do Pages abre o pátio e uma ordem nova sem servidor", async () => {
        await demo.goto(`http://127.0.0.1:${estatico.address().port}/oficina/app/`);
        await caminhoDaOficina(demo, `http://127.0.0.1:${estatico.address().port}/oficina/app`);
        assert.match(await demo.textContent(".faixa-demo"), /Demonstração/);
      });
      assert.deepStrictEqual(erros, []);
    } finally { estatico.close(); }
  } finally {
    await navegador.close();
    servidor.close();
  }
  console.log(`${conferidas()} conferências — tudo certo`);
})().catch((e) => { console.error(e.message); process.exit(1); });
