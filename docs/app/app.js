// As telas da Rampa: pátio (#/), nova ordem (#/nova) e a ordem com o orçamento (#/os/<id>).
(function () {
  "use strict";
  const tela = document.getElementById("tela");
  document.getElementById("nova-os").innerHTML = icone("mais") + "Nova OS";

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const reais = (c) => "R$ " + (Number(c) / 100).toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const telVisto = (t) => (/^\d{10,11}$/.test(t) ? `(${t.slice(0, 2)}) ${t.slice(2, -4)}-${t.slice(-4)}` : t);
  const qtdVista = (q) => (Number.isInteger(q) ? String(q) : String(q).replace(".", ","));

  // O próximo passo de cada andamento: o botão principal da ordem.
  const PROXIMO = {
    orcamento: [{ para: "aguardando", texto: "Mandar pra aprovação" }],
    aguardando: [{ para: "execucao", texto: "Cliente aprovou: começar" }, { para: "orcamento", texto: "Voltar pro orçamento", claro: true }],
    execucao: [{ para: "pronto", texto: "Serviço pronto" }],
    pronto: [{ para: "entregue", texto: "Entregar ao cliente" }],
    entregue: [],
  };

  function mostrar(html, titulo) {
    tela.innerHTML = html;
    document.title = (titulo ? titulo + " — " : "") + "Rampa";
  }
  function falha(e) {
    mostrar(`<section class="aviso-erro" role="alert"><h1>Não deu pra abrir</h1><p>${esc(e.message)}</p><a class="botao" href="#/">Voltar pro pátio</a></section>`, "Erro");
  }

  // ---------- Pátio ----------
  async function patio() {
    const { grupos, abertas } = await API.listar();
    if (!abertas) {
      mostrar(`<nav class="abas" aria-label="Ordens de serviço"><a href="#/" aria-current="page">No pátio</a><a href="#/entregues">Entregues</a></nav><h1>Pátio</h1><form id="busca-placa" class="busca" role="search" novalidate>
        <label for="placa-busca">Histórico pela placa</label>
        <span class="busca-linha"><input id="placa-busca" name="placa" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="8" placeholder="ABC1D23" enterkeyhint="search"><button class="botao" type="submit">Buscar</button></span>
      </form><section class="vazio"><p>Nenhum veículo no pátio agora.</p><p>Quando um cliente chegar, abra a ordem de serviço.</p><a class="botao" href="#/nova">Abrir ordem de serviço</a></section>`, "Pátio");
      return ligarBusca();
    }
    const blocos = grupos.map((g) => `
      <section class="grupo" data-status="${g.id}">
        <h2>${esc(g.nome)} <span class="contagem">${g.ordens.length}</span></h2>
        ${g.ordens.length ? `<ul class="cartoes">${g.ordens.map((o) => `
          <li><a class="cartao" href="#/os/${o.id}">
            <span class="linha1"><strong class="placa">${icone("carro")}${esc(o.placa_vista)}</strong><span class="valor">${o.total ? reais(o.total) : "sem orçamento"}</span></span>
            <span class="modelo">${esc(o.modelo || "Veículo")} · ${esc(o.cliente)}</span>
            <span class="queixa">${esc(o.queixa)}</span>
          </a></li>`).join("")}</ul>` : `<p class="nada">Nenhum veículo nesta etapa.</p>`}
      </section>`).join("");
    mostrar(`<nav class="abas" aria-label="Ordens de serviço"><a href="#/" aria-current="page">No pátio</a><a href="#/entregues">Entregues</a></nav><h1>Pátio <span class="contagem">${abertas} ${abertas === 1 ? "veículo" : "veículos"}</span></h1><form id="busca-placa" class="busca" role="search" novalidate>
        <label for="placa-busca">Histórico pela placa</label>
        <span class="busca-linha"><input id="placa-busca" name="placa" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="8" placeholder="ABC1D23" enterkeyhint="search"><button class="botao" type="submit">Buscar</button></span>
      </form>${blocos}`, "Pátio");
    ligarBusca();
  }

  function ligarBusca() {
    document.getElementById("busca-placa").addEventListener("submit", (ev) => {
      ev.preventDefault();
      const p = document.getElementById("placa-busca").value.toUpperCase().replace(/[^A-Z0-9]/g, "");
      location.hash = "#/placa/" + encodeURIComponent(p);
    });
  }

  // ---------- Entregues ----------
  async function entregues() {
    const { dias, ordens, faturado } = await API.entregues();
    const data = (iso) => new Date(iso).toLocaleDateString("pt-BR");
    mostrar(`<nav class="abas" aria-label="Ordens de serviço"><a href="#/">No pátio</a><a href="#/entregues" aria-current="page">Entregues</a></nav>
      <h1>Entregues <span class="contagem">${ordens.length}</span></h1>
      <p class="modelo" id="resumo-entregues">Últimos ${dias} dias · ${reais(faturado)} em serviços</p>
      ${ordens.length ? `<ul class="cartoes">${ordens.map((o) => `
        <li><a class="cartao" href="#/os/${o.id}">
          <span class="linha1"><strong class="placa">${icone("carro")}${esc(o.placa_vista)}</strong><span class="valor">${reais(o.total)}</span></span>
          <span class="modelo">${esc(o.modelo || "Veículo")} · ${esc(o.cliente)}</span>
          <span class="queixa">Entregue em ${data(o.entregue_em)} · ${esc(o.queixa)}</span>
        </a></li>`).join("")}</ul>`
        : `<section class="vazio"><p>Nenhum carro entregue nos últimos ${dias} dias.</p></section>`}`, "Entregues");
  }

  // ---------- Histórico do veículo ----------
  async function historico(placa) {
    const h = await API.historico(placa);
    const data = (iso) => new Date(iso).toLocaleDateString("pt-BR");
    mostrar(`
      <p class="voltar"><a href="#/">${icone("voltar")}Pátio</a></p>
      <section class="cabeca-os">
        <h1><span class="placa">${icone("carro", 24)}${esc(h.placa_vista)}</span></h1>
        <p class="modelo">${esc(h.modelo || "Veículo")} · ${esc(h.cliente)}</p>
        <p id="resumo-historico">${h.ordens.length} ${h.ordens.length === 1 ? "visita" : "visitas"} · ${reais(h.gasto_total)} no total</p>
      </section>
      <h2>Histórico</h2>
      <ul class="cartoes historico">${h.ordens.map((o) => `
        <li><a class="cartao" href="#/os/${o.id}">
          <span class="linha1"><strong>${data(o.criada_em)}${o.km != null ? ` · ${o.km.toLocaleString("pt-BR")} km` : ""}</strong><span class="valor">${o.total ? reais(o.total) : "sem orçamento"}</span></span>
          <span class="modelo">OS ${o.id} · ${esc(o.status_nome)}</span>
          <span class="queixa">${esc(o.queixa)}</span>
          ${o.itens.length ? `<span class="feito">${esc(o.itens.map((i) => i.descricao).join(" · "))}</span>` : ""}
        </a></li>`).join("")}</ul>`, "Histórico " + h.placa_vista);
  }

  // ---------- Nova ordem ----------
  function nova() {
    mostrar(`
      <h1 id="titulo-nova">Nova ordem de serviço</h1>
      <form id="form-nova" class="formulario" aria-labelledby="titulo-nova" novalidate>
        <fieldset><legend>Veículo</legend>
          <label for="placa">Placa <span class="obrig">(obrigatório)</span></label>
          <input id="placa" name="placa" required autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="8" placeholder="ABC1D23" enterkeyhint="next" aria-describedby="placa-ajuda">
          <small id="placa-ajuda" class="ajuda">ABC-1234 ou Mercosul ABC1D23</small>
          <label for="modelo">Modelo e ano <span class="obrig">(opcional)</span></label>
          <input id="modelo" name="modelo" maxlength="60" placeholder="Onix 1.0 2021" enterkeyhint="next">
          <label for="km">Quilometragem <span class="obrig">(opcional)</span></label>
          <input id="km" name="km" inputmode="numeric" maxlength="9" placeholder="48210" enterkeyhint="next">
        </fieldset>
        <fieldset><legend>Cliente</legend>
          <label for="nome">Nome <span class="obrig">(obrigatório)</span></label>
          <input id="nome" name="nome" required maxlength="80" autocomplete="name" enterkeyhint="next">
          <label for="telefone">WhatsApp <span class="obrig">(opcional, pra mandar o orçamento)</span></label>
          <input id="telefone" name="telefone" type="tel" inputmode="tel" autocomplete="tel" maxlength="16" placeholder="11 98765-4321" enterkeyhint="next">
        </fieldset>
        <label for="queixa">O que o cliente relatou <span class="obrig">(obrigatório)</span></label>
        <textarea id="queixa" name="queixa" required maxlength="500" rows="3" placeholder="Barulho no freio ao parar"></textarea>
        <p id="erro-nova" class="erro" role="alert" hidden></p>
        <button class="botao botao-cheio" type="submit">Abrir ordem de serviço</button>
      </form>`, "Nova ordem");
    const form = document.getElementById("form-nova");
    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const erro = document.getElementById("erro-nova");
      const vazio = [...form.querySelectorAll("[required]")].find((c) => !c.value.trim());
      form.querySelectorAll("[aria-invalid]").forEach((c) => c.removeAttribute("aria-invalid"));
      if (vazio) {
        vazio.setAttribute("aria-invalid", "true");
        erro.textContent = "Preencha " + form.querySelector(`label[for="${vazio.id}"]`).firstChild.textContent.trim().toLowerCase() + ".";
        erro.hidden = false;
        return vazio.focus();
      }
      const botao = form.querySelector("button[type=submit]");
      botao.disabled = true;
      try {
        const os = await API.abrir(Object.fromEntries(new FormData(form)));
        location.hash = "#/os/" + os.id;
      } catch (e) {
        erro.textContent = e.message;
        erro.hidden = false;
        botao.disabled = false;
      }
    });
    document.getElementById("placa").focus();
  }

  // ---------- A ordem ----------
  async function ordem(id) {
    const o = await API.obter(id);
    const fechada = o.status === "entregue";
    const itens = o.itens.length
      ? `<ul class="itens">${o.itens.map((i) => `
          <li data-item="${i.id}">
            <span class="item-desc"><span class="etiqueta ${i.tipo}">${icone(i.tipo === "peca" ? "peca" : "mao_de_obra", 16)}${i.tipo === "peca" ? "Peça" : "Mão de obra"}</span> ${esc(i.descricao)}</span>
            <span class="item-valor">${qtdVista(i.qtd)} × ${reais(i.valor_centavos)} = <strong>${reais(i.subtotal)}</strong></span>
            ${fechada ? "" : `<button type="button" class="botao-remover" data-remover="${i.id}" aria-label="Tirar ${esc(i.descricao)} do orçamento">${icone("lixeira", 18)}Tirar</button>`}
          </li>`).join("")}</ul>`
      : `<p class="nada">Nenhum item ainda. Ponha as peças e a mão de obra abaixo.</p>`;
    mostrar(`
      <p class="voltar"><a href="#/">${icone("voltar")}Pátio</a></p>
      <section class="cabeca-os">
        <h1><span class="placa">${icone("carro", 24)}${esc(o.placa_vista)}</span> <span class="numero-os">OS ${o.id}</span></h1>
        <p class="modelo">${esc(o.modelo || "Veículo")}${o.km != null ? ` · ${o.km.toLocaleString("pt-BR")} km` : ""}</p>
        <p><a class="link-historico" id="ver-historico" href="#/placa/${esc(o.placa)}">Ver histórico do veículo</a></p>
        <p>${esc(o.cliente)}${o.telefone ? ` · <a href="tel:${esc(o.telefone)}">${esc(telVisto(o.telefone))}</a>` : ""}</p>
        <p class="queixa">${icone("relato")}<strong>Relato:</strong> ${esc(o.queixa)}</p>
        <p class="andamento" data-status="${o.status}">${esc(o.status_nome)}</p>
        ${o.aprovada_em ? `<p class="aprovado" id="aprovado-em">${icone("aprovado")}Aprovado pelo cliente pelo link em ${esc(new Date(o.aprovada_em).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }))}</p>` : ""}
        <div class="acoes">${o.whatsapp_pronto ? `<a class="botao botao-cheio" id="whats-pronto" href="${esc(o.whatsapp_pronto)}" target="_blank" rel="noopener">${icone("mensagem")}Avisar que está pronto pelo WhatsApp</a>` : ""}${o.whatsapp_orcamento ? `<a class="botao botao-cheio" id="whats-orcamento" href="${esc(o.whatsapp_orcamento)}" target="_blank" rel="noopener">${icone("mensagem")}Mandar orçamento pelo WhatsApp</a>` : ""}${PROXIMO[o.status].map((p) => `<button type="button" class="botao ${p.claro || o.whatsapp_orcamento || o.whatsapp_pronto ? "botao-claro" : "botao-cheio"}" data-status-para="${p.para}">${esc(p.texto)}</button>`).join("")}</div>
        <p id="erro-status" class="erro" role="alert" hidden></p>
      </section>
      <section class="orcamento" aria-labelledby="titulo-orc">
        <h2 id="titulo-orc">Orçamento</h2>
        ${itens}
        <dl class="totais">
          <div><dt>Peças</dt><dd>${reais(o.pecas)}</dd></div>
          <div><dt>Mão de obra</dt><dd>${reais(o.servicos)}</dd></div>
          <div class="total"><dt>Total</dt><dd id="total">${reais(o.total)}</dd></div>
        </dl>
      </section>
      ${fechada ? "" : `
      <form id="form-item" class="formulario" aria-labelledby="titulo-item" novalidate>
        <h2 id="titulo-item">Pôr item no orçamento</h2>
        <fieldset class="tipo"><legend>Tipo</legend>
          <span><input type="radio" id="tipo-peca" name="tipo" value="peca" checked><label for="tipo-peca">Peça</label></span>
          <span><input type="radio" id="tipo-servico" name="tipo" value="servico"><label for="tipo-servico">Mão de obra</label></span>
        </fieldset>
        <label for="descricao">Descrição</label>
        <input id="descricao" name="descricao" required maxlength="120" placeholder="Pastilha de freio dianteira" enterkeyhint="next">
        <div class="lado-a-lado">
          <span><label for="qtd">Quantidade</label><input id="qtd" name="qtd" inputmode="decimal" value="1" maxlength="6" enterkeyhint="next"></span>
          <span><label for="valor">Valor (R$)</label><input id="valor" name="valor" required inputmode="decimal" maxlength="12" placeholder="120,50" enterkeyhint="done"></span>
        </div>
        <p id="erro-item" class="erro" role="alert" hidden></p>
        <button class="botao botao-cheio" type="submit">Pôr no orçamento</button>
      </form>`}`, `OS ${o.id} · ${o.placa_vista}`);

    tela.querySelectorAll("[data-status-para]").forEach((b) => b.addEventListener("click", async () => {
      b.disabled = true;
      try { await API.mudarStatus(o.id, b.dataset.statusPara); ordem(o.id).catch(falha); }
      catch (e) { const er = document.getElementById("erro-status"); er.textContent = e.message; er.hidden = false; b.disabled = false; }
    }));
    tela.querySelectorAll("[data-remover]").forEach((b) => b.addEventListener("click", async () => {
      b.disabled = true;
      try { await API.removerItem(o.id, b.dataset.remover); ordem(o.id).catch(falha); }
      catch (e) { falha(e); }
    }));
    const form = document.getElementById("form-item");
    if (form) form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const erro = document.getElementById("erro-item");
      const botao = form.querySelector("button[type=submit]");
      botao.disabled = true;
      try {
        await API.adicionarItem(o.id, Object.fromEntries(new FormData(form)));
        await ordem(o.id);
        document.getElementById("descricao").focus();
      } catch (e) {
        erro.textContent = e.message;
        erro.hidden = false;
        botao.disabled = false;
      }
    });
  }

  function rotear() {
    const h = location.hash.replace(/^#/, "") || "/";
    const m = h.match(/^\/os\/(\d+)$/);
    const p = h.match(/^\/placa\/([^/]*)$/);
    const feito = m ? ordem(m[1]) : p ? historico(decodeURIComponent(p[1])) : h === "/nova" ? Promise.resolve(nova()) : h === "/entregues" ? entregues() : patio();
    Promise.resolve(feito).catch(falha).then(() => window.scrollTo(0, 0));
  }
  window.addEventListener("hashchange", rotear);
  rotear();
})();
