// O dinheiro: entregues, caixa, caixa do dia e relatório do mês.
const { assert, conferir, semRolagemLateral, alvosGrandes } = require("./e2e-ajuda");

module.exports = async function (page, base) {
  await conferir("vê as OS entregues", async () => {
    await page.evaluate(() => { location.hash = "#/"; }); // sem recarregar: na demonstração recarregar zera os dados
    await page.waitForSelector(".grupo[data-status=pronto] .cartao");
    await page.click(".grupo[data-status=pronto] li:has-text('ABC1D23') .cartao");
    await page.waitForSelector("[data-pagar=pix]");
    await page.click("[data-pagar=pix]");
    await page.waitForFunction(() => document.querySelector(".andamento").textContent.includes("Entregue"));
    await page.evaluate(() => { location.hash = "#/"; }); // sem recarregar: na demonstração recarregar zera os dados
    await page.waitForSelector(".abas");
    assert.strictEqual(await page.getAttribute(".abas a[href='#/']", "aria-current"), "page");
    await page.click(".abas a[href='#/entregues']");
    await page.waitForSelector("#resumo-entregues");
    assert.strictEqual(await page.getAttribute(".abas a[href='#/entregues']", "aria-current"), "page");
    const cartoes = await page.$$eval(".cartao", (l) => l.map((c) => c.textContent));
    assert.match(cartoes[0], /ABC1D23[\s\S]*R\$ 150,00/, "a entregue agora vem primeiro");
    assert.ok(cartoes.some((c) => /PQR5C67/.test(c)));
    assert.ok(!cartoes.some((c) => /Revisão dos 40 mil km/.test(c)), "a de 6 meses atrás fica de fora");
    await semRolagemLateral(page);
    await alvosGrandes(page);
  });

  await conferir("caixa da oficina", async () => {
    await page.evaluate(() => { location.hash = "#/os/4"; });
    await page.waitForSelector("[data-pagar=fiado]");
    assert.match(await page.textContent(".pagar legend"), /como ele pagou/);
    await page.click("[data-pagar=fiado]");
    await page.waitForSelector("#pagamento");
    assert.strictEqual(await page.textContent("#pagamento"), "Fiado: R$ 220,00 ainda a receber");
    await page.evaluate(() => { location.hash = "#/entregues"; });
    await page.waitForSelector("#caixa");
    assert.match(await page.textContent("#caixa"), /Recebido\s*R\$ 1\.143,00[\s\S]*Fiado \(a receber\)\s*R\$ 700,00/);
    assert.strictEqual(await page.textContent(".cartao:has-text('KLM7B90') .a-receber"), "Fiado", "o fiado aparece em destaque no cartão");
    await semRolagemLateral(page);
    await alvosGrandes(page);
    await page.click(".cartao:has-text('KLM7B90')");
    await page.waitForSelector("[data-pagar=pix]");
    assert.strictEqual(await page.$("[data-pagar=fiado]"), null, "recebendo o fiado não se escolhe fiado de novo");
    await page.click("[data-pagar=pix]");
    await page.waitForFunction(() => document.querySelector("#pagamento").textContent === "Pago com Pix");
    await page.evaluate(() => { location.hash = "#/entregues"; });
    await page.waitForSelector("#caixa");
    assert.match(await page.textContent("#caixa"), /Recebido\s*R\$ 1\.363,00[\s\S]*Fiado \(a receber\)\s*R\$ 480,00/);
  });

  await conferir("caixa do dia", async () => {
    // Até aqui entraram hoje: o Ka no dinheiro (dados de exemplo), o ABC1D23 e a Strada no Pix (as conferências de cima).
    await page.waitForSelector("#caixa-dia");
    assert.match(await page.textContent("#t-caixa-dia"), /Entrou hoje\s*R\$ 465,00/);
    assert.match(await page.textContent("#caixa-dia dl"), /Dinheiro \(1\)\s*R\$ 95,00[\s\S]*Pix \(2\)\s*R\$ 370,00[\s\S]*Cartão\s*R\$ 0,00/);
    const devedores = await page.$$eval("#devendo .devedor", (l) => l.map((d) => d.textContent.replace(/\s+/g, " ").trim()));
    assert.strictEqual(devedores.length, 1, "a Strada já pagou; só o Corolla deve");
    assert.match(devedores[0], /STU8D90 ?R\$ 480,00 Roberto Dias · entregue há 12 dias Cobrar pelo WhatsApp/);
    const href = await page.getAttribute("#devendo .devedor a.botao", "href");
    assert.match(href, /^https:\/\/wa\.me\/5571966554433\?text=Ol%C3%A1%2C%20Roberto/);
    await semRolagemLateral(page);
    await alvosGrandes(page);
    // O Corolla paga no cartão: sai da lista e entra no caixa de hoje.
    await page.click("#devendo .devedor-os");
    await page.waitForSelector("[data-pagar=cartao]");
    await page.click("[data-pagar=cartao]");
    await page.waitForFunction(() => document.querySelector("#pagamento").textContent === "Pago com Cartão");
    await page.evaluate(() => { location.hash = "#/entregues"; });
    await page.waitForSelector("#caixa-dia");
    assert.match(await page.textContent("#t-caixa-dia"), /R\$ 945,00/);
    assert.match(await page.textContent("#devendo"), /Ninguém está devendo/);
  });

  await conferir("relatório do mês", async () => {
    // O curioso: um serviço com 80 letras sem espaço e HTML no nome, entregue hoje — não pode empurrar a tela de lado.
    await page.evaluate(async () => {
      const o = await API.abrir({ placa: "XYZ9K87", nome: "Curioso 🚗", queixa: "teste" });
      await API.adicionarItem(o.id, { tipo: "servico", descricao: "<b>Descarbonização</b>" + "x".repeat(58), qtd: 1, valor: "900" });
      await API.mudarStatus(o.id, "pronto");
      await API.pagar(o.id, "dinheiro");
    });
    await page.evaluate(() => { location.hash = "#/"; });
    await page.waitForSelector(".abas");
    await page.evaluate(() => { location.hash = "#/entregues"; });
    await page.waitForSelector("#relatorio-mes");
    const agora = new Date(Date.now() - 3 * 36e5);
    const nome = new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth(), 15)).toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });
    assert.strictEqual(await page.textContent("#t-mes"), nome);
    const linhas = await page.$$eval("#relatorio-mes dl > div", (l) => l.map((d) => [d.querySelector("dt").textContent, d.querySelector("strong").textContent, d.querySelector(".antes").textContent]));
    assert.deepStrictEqual(linhas.map((l) => l[0]), ["Faturado", "Carros entregues", "Ticket médio"]);
    const centavos = (t) => Number(t.replace(/[^\d]/g, ""));
    const carros = Number(linhas[1][1]);
    assert.ok(carros >= 4, "o Ka, o ABC1D23, a Strada e o do curioso saíram hoje");
    assert.strictEqual(await page.$("#relatorio-mes b"), null, "HTML no nome do serviço vira texto");
    assert.strictEqual(centavos(linhas[2][1]), Math.round(centavos(linhas[0][1]) / carros), "ticket médio = faturado ÷ carros");
    assert.match(linhas[0][2], /^\p{L}+: R\$ /u, "o mês anterior ao lado");
    const servicos = await page.$$eval(".servicos-mes li", (l) => l.map((x) => [...x.children].map((c) => c.textContent).join(" ")));
    assert.ok(servicos.length >= 3 && servicos.length <= 5, servicos.join(" / "));
    assert.match(servicos[0], /^<b>Descarbonização<\/b>x{58} 1×$/, "o mais caro dos que saíram 1 vez vem primeiro, com o HTML como texto");
    assert.ok(servicos.includes("Higienização e carga de gás 1×"), servicos.join(" / "));
    assert.ok(!servicos.some((x) => x.startsWith("Troca da lâmpada")), "só os 5 primeiros: a lâmpada de R$ 50 fica de fora");
    await semRolagemLateral(page);
    await alvosGrandes(page);
  });

  await conferir("relatório de outro mês", async () => {
    await page.evaluate(() => { location.hash = "#/entregues"; });
    await page.waitForSelector("#relatorio-mes");
    const nome = (d) => d.toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });
    const agora = new Date(Date.now() - 3 * 36e5);
    const [ano, mes] = [agora.getUTCFullYear(), agora.getUTCMonth()];
    const este = nome(new Date(Date.UTC(ano, mes, 15))), antes = nome(new Date(Date.UTC(ano, mes - 1, 15)));
    assert.strictEqual(await page.$("#relatorio-mes [data-mes]:has-text('Mês seguinte')"), null, "no mês de hoje não se avança");
    assert.match(await page.textContent(".pecas-mes"), /Lâmpada H4\s*1 un\./, "as peças que mais saíram");
    await page.click("#relatorio-mes .meses button");
    await page.waitForFunction((t) => document.querySelector("#t-mes").textContent === t, antes);
    assert.strictEqual(await page.evaluate(() => document.activeElement.id), "t-mes", "o foco vai pro título do mês novo");
    assert.ok(await page.isVisible("#relatorio-mes [data-mes]:has-text('Mês seguinte')"));
    assert.match(await page.textContent("#relatorio-mes .mes"), /Faturado/);
    await semRolagemLateral(page);
    await alvosGrandes(page);
    await page.click("#relatorio-mes [data-mes]:has-text('Mês seguinte')");
    await page.waitForFunction((t) => document.querySelector("#t-mes").textContent === t, este);
    assert.match(await page.textContent("#resumo-entregues"), /carros? entregues?/, "o resto da aba fica como estava");
    // A mão suja toca duas vezes no voltar: volta um mês só.
    await page.dblclick("#relatorio-mes .meses button");
    await page.waitForTimeout(300);
    assert.strictEqual(await page.textContent("#t-mes"), antes, "toque duplo no voltar não pula dois meses");
    await page.click("#relatorio-mes [data-mes]:has-text('Mês seguinte')");
    await page.waitForFunction((t) => document.querySelector("#t-mes").textContent === t, este);
  });

};
