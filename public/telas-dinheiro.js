// As telas do dinheiro e do estoque: Entregues (caixa do dia, quem deve, relatório do mês) e Estoque.
(function () {
  "use strict";
  const { tela, esc, reais, abas, mostrar, falha } = window.Rampa;

  // ---------- Relatório do mês (na aba Entregues) ----------
  const nomeMes = (n) => n.split(" ")[0];
  function relatorioMes(rel) {
    const lista = (classe, itens, vazio, rotulo) => itens.length
      ? `<ol class="ranking ${classe}">${itens.map((x) => `<li><span>${esc(x.descricao)}</span><span class="vezes">${rotulo(x)}</span></li>`).join("")}</ol>`
      : `<p class="modelo">${vazio}</p>`;
    const qtdVista = (q) => (Number.isInteger(q) ? String(q) : String(q).replace(".", ","));
    return `<section id="relatorio-mes" aria-labelledby="t-mes">
        <h2 id="t-mes" class="primeira-maiuscula">${esc(rel.mes.nome)}</h2>
        <nav class="meses" aria-label="Escolher o mês do relatório">
          <button type="button" class="botao botao-claro" data-mes="${rel.anterior.chave}">${icone("voltar")}${esc(nomeMes(rel.anterior.nome))}</button>
          ${rel.proximo ? `<button type="button" class="botao botao-claro" data-mes="${rel.proximo}">Mês seguinte</button>` : ""}
        </nav>
        <dl class="totais caixa mes">
          ${[["Faturado", reais(rel.mes.faturado), reais(rel.anterior.faturado)], ["Carros entregues", rel.mes.carros, rel.anterior.carros],
            ["Ticket médio", reais(rel.mes.ticket_medio), reais(rel.anterior.ticket_medio)]].map(([nome, agora, antes]) =>
            `<div><dt>${nome}</dt><dd><strong>${agora}</strong> <span class="antes">${esc(nomeMes(rel.anterior.nome))}: ${antes}</span></dd></div>`).join("")}
        </dl>
        <h3>Serviços que mais saíram</h3>
        ${lista("servicos-mes", rel.mes.servicos, "Nenhum serviço entregue neste mês.", (x) => `${x.vezes}×`)}
        <h3>Produção por mecânico</h3>
        ${rel.mes.por_mecanico.length ? `<ul class="ranking producao-mes">${rel.mes.por_mecanico.map((p) => `<li><span>${p.nome ? esc(p.nome) : "<em>Sem mecânico marcado</em>"}</span><span class="vezes">${reais(p.mao_de_obra)} · ${p.carros} ${p.carros === 1 ? "carro" : "carros"}</span></li>`).join("")}</ul>
          <p class="dica-mes">Só a mão de obra: peça não entra.</p>` : `<p class="modelo">Nenhum carro entregue neste mês.</p>`}
        <h3>Peças que mais saíram</h3>
        ${lista("pecas-mes", rel.mes.pecas, "Nenhuma peça entregue neste mês.", (x) => `${qtdVista(x.qtd)} un.`)}
      </section>`;
  }
  function ligarMeses() {
    tela.querySelectorAll("[data-mes]").forEach((b) => b.addEventListener("click", async () => {
      b.disabled = true;
      try {
        const rel = await API.relatorio(b.dataset.mes);
        document.getElementById("relatorio-mes").outerHTML = relatorioMes(rel);
        ligarMeses();
        document.getElementById("t-mes").setAttribute("tabindex", "-1");
        document.getElementById("t-mes").focus();
      } catch (e) { falha(e); }
    }));
  }

  // ---------- Entregues ----------
  async function entregues() {
    const [{ dias, ordens, faturado, recebido, fiado }, cx, rel] = await Promise.all([API.entregues(), API.caixa(), API.relatorio()]);
    const dia = (iso) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
    const ha = (d) => (d === 0 ? "entregue hoje" : d === 1 ? "entregue ontem" : `entregue há ${d} dias`);
    mostrar(`${abas("entregues")}
      <h1>Entregues <span class="contagem">${ordens.length}</span></h1>
      <section class="caixa" id="caixa-dia" aria-labelledby="t-caixa-dia">
        <h2 id="t-caixa-dia" class="caixa-titulo">Entrou hoje <span>${reais(cx.entrou_hoje)}</span></h2>
        <dl class="totais">${cx.por_forma.map((f) => `<div><dt>${esc(f.nome)}${f.qtd ? ` (${f.qtd})` : ""}</dt><dd>${reais(f.total)}</dd></div>`).join("")}</dl>
      </section>
      <section id="devendo" aria-labelledby="t-devendo">
        <h2 id="t-devendo">Devendo <span class="contagem">${cx.devendo.length ? reais(cx.total_devendo) : ""}</span></h2>
        ${cx.devendo.length ? `<ul class="cartoes devendo">${cx.devendo.map((o) => `
          <li class="devedor" data-devedor="${o.id}">
            <a class="devedor-os" href="#/os/${o.id}">
              <span class="linha1"><strong class="placa">${icone("carro")}${esc(o.placa_vista)}</strong><span class="valor a-receber">${reais(o.total)}</span></span>
              <span class="modelo">${esc(o.cliente)} · ${ha(o.dias)}</span>
            </a>
            ${o.whatsapp_cobrar ? `<a class="botao botao-claro" href="${esc(o.whatsapp_cobrar)}" target="_blank" rel="noopener">${icone("mensagem")}Cobrar pelo WhatsApp</a>` : `<p class="modelo">Sem telefone pra cobrar pelo WhatsApp.</p>`}
          </li>`).join("")}</ul>`
          : `<p class="modelo">Ninguém está devendo. Todo fiado já foi recebido.</p>`}
      </section>
      ${relatorioMes(rel)}
      <h2>Últimos ${dias} dias</h2>
      <p class="modelo" id="resumo-entregues">${ordens.length} ${ordens.length === 1 ? "carro entregue" : "carros entregues"} · ${reais(faturado)} faturados</p>
      <dl class="totais caixa" id="caixa">
        <div><dt>Recebido</dt><dd>${reais(recebido)}</dd></div>
        <div class="${fiado ? "a-receber" : ""}"><dt>Fiado (a receber)</dt><dd>${reais(fiado)}</dd></div>
      </dl>
      ${ordens.length ? `<ul class="cartoes compacto">${ordens.map((o) => `
        <li><a class="cartao" href="#/os/${o.id}"><span class="cartao-texto">
          <span class="linha1"><strong class="placa">${icone("carro")}${esc(o.placa_vista)}</strong><span class="valor">${reais(o.total)}</span></span>
          <span class="linha2"><span class="forma${o.pagamento === "fiado" ? " a-receber" : ""}">${o.pagamento ? esc(o.pagamento_nome) : "Sem pagamento"}</span> · ${dia(o.entregue_em)} · ${esc(o.cliente)}</span>
        </span>${icone("abrir")}</a></li>`).join("")}</ul>`
        : `<section class="vazio"><p>Nenhum carro entregue nos últimos ${dias} dias.</p></section>`}`, "Entregues");
    ligarMeses();
  }

  // ---------- Estoque ----------
  async function estoque() {
    const { pecas, acabando } = await API.estoque();
    const qtd = (q) => (Number.isInteger(q) ? String(q) : String(q).replace(".", ","));
    mostrar(`${abas("estoque")}
      <h1>Estoque <span class="contagem">${pecas.length} ${pecas.length === 1 ? "peça" : "peças"}</span></h1>
      <p class="modelo" id="resumo-estoque">${acabando ? `${acabando} ${acabando === 1 ? "peça acabando" : "peças acabando"}: compre antes de precisar` : "Nenhuma peça abaixo do mínimo"}</p>
      ${pecas.length ? `<ul class="cartoes estoque">${pecas.map((p) => `
        <li class="peca${p.acabando ? " acabando" : ""}" data-peca="${p.id}"><details>
          <summary><span class="peca-nome">${icone("peca")}${esc(p.nome)}</span><span class="peca-resumo"><output class="quantidade" aria-label="Quantidade de ${esc(p.nome)}">${qtd(p.quantidade)}</output><span class="so-leitor aviso-acabando">${p.acabando ? ", acabando" : ""}</span>${icone("abrir")}</span></summary>
          <div class="peca-ajuste">
            <span class="peca-info">${p.acabando ? `<strong class="alerta">Acabando</strong> · ` : ""}mínimo ${qtd(p.minimo)}${p.preco_centavos ? ` · ${reais(p.preco_centavos)}` : ""}</span>
            <span class="peca-qtd">
              <button type="button" class="botao-qtd" data-ajuste="-1" aria-label="Tirar 1 de ${esc(p.nome)}">−</button>
              <button type="button" class="botao-qtd" data-ajuste="1" aria-label="Pôr 1 de ${esc(p.nome)}">+</button>
            </span>
          </div>
        </details></li>`).join("")}</ul>` : `<section class="vazio">${ilustracao("elevador", 200)}<p>Nenhuma peça no estoque ainda. Cadastre abaixo as que você mais usa.</p></section>`}
      <p id="erro-estoque" class="erro" role="alert" hidden></p>
      <form id="form-peca" class="formulario" aria-labelledby="titulo-peca" novalidate>
        <div class="titulo-com-desenho"><h2 id="titulo-peca">Cadastrar peça</h2>${ilustracao("prancheta", 80)}</div>
        <label for="peca-nome">Nome da peça</label>
        <input id="peca-nome" name="nome" required maxlength="80" placeholder="Filtro de ar" enterkeyhint="next">
        <div class="lado-a-lado">
          <span><label for="peca-quantidade">Quantidade</label><input id="peca-quantidade" name="quantidade" inputmode="decimal" maxlength="6" value="1" enterkeyhint="next"></span>
          <span><label for="peca-minimo">Avisar com</label><input id="peca-minimo" name="minimo" inputmode="decimal" maxlength="6" value="1" enterkeyhint="next"></span>
        </div>
        <label for="peca-preco">Preço de venda (R$) <span class="obrig">(opcional)</span></label>
        <input id="peca-preco" name="preco" inputmode="decimal" maxlength="12" placeholder="45,90" enterkeyhint="done">
        <p id="erro-peca" class="erro" role="alert" hidden></p>
        <button class="botao botao-cheio" type="submit">Cadastrar no estoque</button>
      </form>`, "Estoque");
    tela.querySelectorAll("[data-ajuste]").forEach((b) => b.addEventListener("click", async () => {
      const li = b.closest("[data-peca]");
      b.disabled = true;
      try {
        const p = await API.ajustarEstoque(li.dataset.peca, Number(b.dataset.ajuste));
        li.querySelector(".quantidade").textContent = qtd(p.quantidade);
        li.classList.toggle("acabando", p.acabando);
        li.querySelector(".aviso-acabando").textContent = p.acabando ? ", acabando" : "";
        document.getElementById("erro-estoque").hidden = true;
      } catch (e) { const er = document.getElementById("erro-estoque"); er.textContent = e.message; er.hidden = false; }
      b.disabled = false;
    }));
    const form = document.getElementById("form-peca");
    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const botao = form.querySelector("button[type=submit]");
      botao.disabled = true;
      try { await API.cadastrarPeca(Object.fromEntries(new FormData(form))); await estoque(); }
      catch (e) { const er = document.getElementById("erro-peca"); er.textContent = e.message; er.hidden = false; botao.disabled = false; }
    });
  }

  Object.assign(window.Rampa.telas, { entregues, estoque });
})();
