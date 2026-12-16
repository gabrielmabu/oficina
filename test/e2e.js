// O caminho de quem usa, no Chromium, num celular de 327px: primeiro no servidor, depois na demonstração do Pages.
const assert = require("node:assert");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const express = require("express");
const { chromium } = require("playwright");
const { montarApp } = require("../server");

let conferidas = 0;
async function conferir(nome, fn) {
  try { await fn(); conferidas++; console.log("ok  " + nome); }
  catch (e) { console.error("FALHOU  " + nome + "\n" + e.stack); process.exitCode = 1; throw e; }
}
const ouvir = (app) => new Promise((ok) => { const s = app.listen(0, () => ok(s)); });

async function semRolagemLateral(page) {
  const largo = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(largo <= 0, "rolagem lateral de " + largo + "px");
}
async function alvosGrandes(page) {
  const pequenos = await page.$$eval("main button, main a.botao, .topo a, main .cartao, .voltar a, .tipo input, .abas a, .botao-qtd, main summary, main input[type=file]", (els) =>
    els.filter((e) => e.offsetParent).map((e) => [e.textContent.trim().slice(0, 30), Math.round(e.getBoundingClientRect().height)]).filter(([, h]) => h < 48));
  assert.deepStrictEqual(pequenos, [], "alvos de toque menores que 48px");
}

async function caminhoDaOficina(page, base) {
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
  console.log(`${conferidas} conferências — tudo certo`);
})().catch((e) => { console.error(e.message); process.exit(1); });
