// O que as conferências no navegador dividem: contar, medir a rolagem e o tamanho dos alvos de toque.
const assert = require("node:assert");


let conferidas = 0;
async function conferir(nome, fn) {
  try { await fn(); conferidas++; console.log("ok  " + nome); }
  catch (e) { console.error("FALHOU  " + nome + "\n" + e.stack); process.exitCode = 1; throw e; }
}
async function semRolagemLateral(page) {
  const largo = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(largo <= 0, "rolagem lateral de " + largo + "px");
}
async function alvosGrandes(page) {
  const pequenos = await page.$$eval("main button, main a.botao, .topo a, main .cartao, .voltar a, .tipo input, .abas a, .botao-qtd, main summary, main input[type=file]", (els) =>
    els.filter((e) => e.offsetParent).map((e) => [e.textContent.trim().slice(0, 30), Math.round(e.getBoundingClientRect().height)]).filter(([, h]) => h < 48));
  assert.deepStrictEqual(pequenos, [], "alvos de toque menores que 48px");
}

module.exports = { assert, conferir, semRolagemLateral, alvosGrandes, conferidas: () => conferidas };
