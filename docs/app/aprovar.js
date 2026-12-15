// A página que o cliente abre pelo link do WhatsApp: vê o orçamento e aprova com um toque. Sem login: o código
// sorteado no link é a chave.
(function () {
  "use strict";
  const tela = document.getElementById("tela");
  const codigo = new URLSearchParams(location.search).get("c") || "";
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const reais = (c) => "R$ " + (Number(c) / 100).toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const qtdVista = (q) => (Number.isInteger(q) ? String(q) : String(q).replace(".", ","));
  const quando = (iso) => new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).replace(", ", " às ");

  function mostrar(a) {
    const resposta = a.aprovada_em
      ? `<div class="resposta" role="status" id="resposta">${ilustracao("aprovado", 160)}<p>${icone("aprovado")}Orçamento aprovado em ${esc(quando(a.aprovada_em))}.</p><p>A oficina já pode começar o serviço. Avisamos pelo WhatsApp quando o carro estiver pronto.</p></div>`
      : a.pode_aprovar
        ? `<p id="erro" class="erro" role="alert" hidden></p><button type="button" class="botao botao-cheio" id="aprovar">Aprovar orçamento de ${reais(a.total)}</button>
           <p class="letra-miuda">Quer mudar alguma coisa? Responda a mensagem da oficina no WhatsApp antes de aprovar.</p>`
        : `<div class="resposta" role="status" id="resposta"><p>Este orçamento não está esperando aprovação agora (${esc(a.status_nome)}). Fale com a oficina.</p></div>`;
    tela.innerHTML = `
      <section class="cabeca-cliente">${a.aprovada_em ? "" : ilustracao("prancheta", 120)}
        <h1>Olá${a.cliente ? ", " + esc(a.cliente) : ""}!</h1>
        <p>Orçamento do <strong>${esc(a.modelo || "seu veículo")}</strong>, placa <span class="placa">${icone("carro")}${esc(a.placa_vista)}</span> · OS ${a.os}</p>
      </section>
      <section class="orcamento" aria-labelledby="titulo-orc">
        <h2 id="titulo-orc">O que vai ser feito</h2>
        <ul class="itens">${a.itens.map((i) => `
          <li><span class="item-desc"><span class="etiqueta ${i.tipo}">${icone(i.tipo === "peca" ? "peca" : "mao_de_obra", 16)}${i.tipo === "peca" ? "Peça" : "Mão de obra"}</span> ${esc(i.descricao)}</span>
          <span class="item-valor">${qtdVista(i.qtd)} × ${reais(i.valor_centavos)} = <strong>${reais(i.subtotal)}</strong></span></li>`).join("")}</ul>
        <dl class="totais">
          <div><dt>Peças</dt><dd>${reais(a.pecas)}</dd></div>
          <div><dt>Mão de obra</dt><dd>${reais(a.servicos)}</dd></div>
          <div class="total"><dt>Total</dt><dd id="total">${reais(a.total)}</dd></div>
        </dl>
      </section>
      ${resposta}`;
    const botao = document.getElementById("aprovar");
    if (botao) botao.addEventListener("click", async () => {
      botao.disabled = true;
      try { mostrar(await API.aprovar(codigo)); document.getElementById("resposta").focus?.(); }
      catch (e) { const er = document.getElementById("erro"); er.textContent = e.message; er.hidden = false; botao.disabled = false; }
    });
  }

  API.verAprovacao(codigo).then(mostrar).catch((e) => {
    tela.innerHTML = `<section class="aviso-erro" role="alert"><h1>Não deu pra abrir</h1><p>${esc(e.message)}</p></section>`;
  });
})();
