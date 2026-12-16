// A agenda: quem vem hoje aparece no pátio; marcar um horário, confirmar, "chegou" abre a OS, e desmarcar pergunta antes.
const { assert, conferir, semRolagemLateral, alvosGrandes } = require("./e2e-ajuda");

module.exports = async function (page) {
  await conferir("agenda de entrada", async () => {
    await page.evaluate(() => { location.hash = "#/"; });
    await page.waitForSelector("#agenda-hoje");
    assert.match(await page.textContent("#agenda-hoje"), /Hoje na agenda: 16:30 Corsa/);
    await page.click("#agenda-hoje");
    await page.waitForSelector("#form-agenda");
    assert.strictEqual(await page.getAttribute(".abas a[href='#/agenda']", "aria-current"), "page");
    const dias = await page.$$eval(".dia-agenda h2", (l) => l.map((h) => h.textContent));
    assert.match(dias[0], /^hoje, /);
    assert.match(dias[1], /^amanhã, /);
    assert.match(await page.textContent(".horario:has-text('Sandero')"), /10:30[\s\S]*MNO4H56[\s\S]*Rita Campos[\s\S]*Barulho na suspensão/);
    assert.strictEqual(await page.$(".horario:has-text('Sandero') a[href^='https://wa.me']"), null, "sem telefone, sem WhatsApp");
    assert.strictEqual(await page.$(".horario:has-text('Sandero') [data-chegou]"), null, "amanhã ainda não chega");
    const [dia, hora] = await page.$$eval("#ag-dia, #ag-hora", (l) => l.map((e) => e.getBoundingClientRect()));
    assert.ok(dia.right <= hora.left, `o campo do dia (até ${Math.round(dia.right)}px) não invade o da hora (de ${Math.round(hora.left)}px)`);
    await semRolagemLateral(page);
    await alvosGrandes(page);
    // Marcar sem o que vai fazer: frase inteira.
    await page.fill("#ag-hora", "17:15");
    await page.fill("#ag-placa", "def-4g56");
    await page.fill("#ag-nome", "Caio Prado");
    await page.click("#form-agenda button[type=submit]");
    await page.waitForSelector("#erro-agendar:not([hidden])");
    assert.match(await page.textContent("#erro-agendar"), /Escreva o que o cliente quer fazer/);
    await page.fill("#ag-telefone", "11 91234-5678");
    await page.fill("#ag-servico", "Alinhamento e balanceamento");
    await page.click("#form-agenda button[type=submit]");
    await page.waitForSelector(".horario:has-text('DEF4G56')");
    const hoje = await page.$$eval(".dia-agenda:first-of-type .hora", (l) => l.map((x) => x.textContent));
    assert.deepStrictEqual(hoje, ["16:30", "17:15"], "o novo entra na ordem da hora");
    assert.match(await page.getAttribute(".horario:has-text('DEF4G56') a[href^='https://wa.me']", "href"), /^https:\/\/wa\.me\/5511912345678\?text=Ol%C3%A1%2C%20Caio/);
    // Desmarcar pergunta antes; cancelando, fica.
    page.once("dialog", (d) => d.dismiss());
    await page.click(".horario:has-text('Corsa') [data-desmarcar]");
    assert.ok(await page.$(".horario:has-text('Corsa')"), "cancelou: o horário fica");
    page.once("dialog", (d) => { assert.match(d.message(), /Desmarcar 16:30 de Paulo Nunes\?/); d.accept(); });
    await page.click(".horario:has-text('Corsa') [data-desmarcar]");
    await page.waitForFunction(() => !document.querySelector(".horario[data-agendamento] .modelo") || ![...document.querySelectorAll(".horario")].some((h) => h.textContent.includes("Corsa")));
    // O carro chegou: abre a OS com o que já se sabia.
    await page.click(".horario:has-text('DEF4G56') [data-chegou]");
    await page.waitForSelector(".cabeca-os");
    assert.match(await page.textContent(".cabeca-os h1"), /DEF4G56/);
    assert.match(await page.textContent(".cabeca-os"), /Caio Prado[\s\S]*Alinhamento e balanceamento/);
    await page.evaluate(() => { location.hash = "#/"; });
    await page.waitForSelector(".grupo");
    assert.strictEqual(await page.$("#agenda-hoje"), null, "ninguém mais na agenda de hoje");
  });

  await conferir("lembrete de revisão", async () => {
    await page.evaluate(() => { location.hash = "#/agenda"; });
    await page.waitForSelector(".lembrete");
    assert.match(await page.textContent("#titulo-revisao"), /Hora da revisão\s*2/);
    // Pelos km: o Polo trocou o óleo há 3 meses, mas pela média dele já rodou uns 14.900 km.
    const polo = ".lembrete:has-text('PQR5K67')";
    assert.match(await page.textContent(`${polo} .meses`), /^há 3 meses · uns 14\.900 km$/);
    assert.match(new URL(await page.getAttribute(`${polo} a[href^='https://wa.me']`, "href")).searchParams.get("text"),
      /^Olá, Lúcia! Pelas nossas contas, o Polo 1\.0 TSI 2022 \(placa PQR5K67\) já rodou uns 14\.900 km desde a última visita/);
    assert.strictEqual(await page.$eval(`${polo} .meses`, (e) => e.scrollWidth <= e.clientWidth + 1), true, "o km cabe sem cortar em 327px");
    const uno = ".lembrete:has-text('UVW7J89')";
    assert.match(await page.textContent(uno), /há 7 meses[\s\S]*Uno 1\.0 2015 · Gustavo Reis[\s\S]*Última vez: Revisão dos 70 mil km/);
    const link = new URL(await page.getAttribute(`${uno} a[href^='https://wa.me']`, "href"));
    assert.strictEqual(link.pathname, "/5531944443333");
    assert.match(link.searchParams.get("text"), /^Olá, Gustavo! Já faz 7 meses da última visita do Uno 1\.0 2015 \(placa UVW7J89\)/);
    const [modelo, ultima] = await page.$$eval(`${uno} .modelo, ${uno} .queixa`, (l) => l.map((e) => e.getBoundingClientRect()));
    assert.ok(ultima.top >= modelo.bottom - 1, "a última vez fica embaixo do modelo, não na mesma linha");
    assert.notStrictEqual(await page.$eval(uno, (e) => getComputedStyle(e).borderTopStyle), "none", "o lembrete é um cartão, como os horários");
    await semRolagemLateral(page);
    await alvosGrandes(page);
    // Marcar na agenda: o formulário já vem com o carro e o cliente; falta só o dia e a hora.
    await page.click(`${uno} [data-marcar]`);
    assert.strictEqual(await page.evaluate(() => document.activeElement.id), "ag-hora");
    assert.deepStrictEqual(await page.$$eval("#ag-placa, #ag-nome, #ag-telefone, #ag-servico", (l) => l.map((e) => e.value)),
      ["UVW7J89", "Gustavo Reis", "31944443333", "Revisão"]);
    await page.fill("#ag-hora", "17:45");
    await page.click("#form-agenda button[type=submit]");
    await page.waitForSelector(".horario:has-text('UVW7J89')");
    assert.strictEqual(await page.$(uno), null, "marcou: sai da hora da revisão");
    assert.ok(await page.$(polo), "o outro continua");
  });
};
