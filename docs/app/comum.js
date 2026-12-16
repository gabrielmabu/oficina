// O que as telas da Rampa dividem: o lugar da tela, escapar texto, dinheiro, as abas e a frase de erro.
(function () {
  "use strict";
  const tela = document.getElementById("tela");
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const reais = (c) => "R$ " + (Number(c) / 100).toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const telVisto = (t) => (/^\d{10,11}$/.test(t) ? `(${t.slice(0, 2)}) ${t.slice(2, -4)}-${t.slice(-4)}` : t);
  const qtdVista = (q) => (Number.isInteger(q) ? String(q) : String(q).replace(".", ","));

  // As abas do alto: o pátio, as entregues, o estoque e a agenda.
  const ABAS = [["patio", "#/", "Pátio"], ["entregues", "#/entregues", "Entregues"], ["estoque", "#/estoque", "Estoque"], ["agenda", "#/agenda", "Agenda"]];
  const abas = (atual) => `<nav class="abas" aria-label="Seções da oficina">${ABAS.map(([id, href, nome]) => `<a href="${href}"${id === atual ? ' aria-current="page"' : ""}>${nome}</a>`).join("")}</nav>`;

  function mostrar(html, titulo) {
    tela.innerHTML = html;
    document.title = (titulo ? titulo + " — " : "") + "Rampa";
  }
  function falha(e) {
    mostrar(`<section class="aviso-erro" role="alert"><h1>Não deu pra abrir</h1><p>${esc(e.message)}</p><a class="botao" href="#/">Voltar pro pátio</a></section>`, "Erro");
  }

  window.Rampa = { tela, esc, reais, telVisto, qtdVista, abas, mostrar, falha, telas: {} };
})();
