// As telas da Rampa: pátio (#/), nova ordem (#/nova) e a ordem com o orçamento (#/os/<id>).
(function () {
  "use strict";
  const { tela, esc, reais, telVisto, qtdVista, abas, mostrar, falha } = window.Rampa;
  const { entregues, estoque, agenda } = window.Rampa.telas;
  document.getElementById("nova-os").innerHTML = icone("mais") + "Nova OS";

  // O próximo passo de cada andamento: o botão principal da ordem.
  const PROXIMO = {
    orcamento: [{ para: "aguardando", texto: "Mandar pra aprovação" }],
    aguardando: [{ para: "execucao", texto: "Cliente aprovou: começar" }, { para: "orcamento", texto: "Voltar pro orçamento", claro: true }],
    execucao: [{ para: "pronto", texto: "Serviço pronto" }],
    pronto: [],
    entregue: [],
  };

  // ---------- Pátio ----------
  async function patio() {
    const [{ grupos, abertas }, ag] = await Promise.all([API.listar(), API.agenda()]);
    const agendaHoje = ag.de_hoje.length ? `<a class="agenda-hoje" id="agenda-hoje" href="#/agenda">${icone("calendario")}<span><strong>Hoje na agenda:</strong> ${ag.de_hoje.map((a) => `${esc(a.hora)} ${esc(a.modelo ? a.modelo.split(" ")[0] : a.placa_vista)}`).join(", ")}</span></a>` : "";
    if (!abertas) {
      mostrar(`${abas("patio")}<h1>Pátio</h1><form id="busca-placa" class="busca" role="search" novalidate>
        <label for="placa-busca">Histórico pela placa</label>
        <span class="busca-linha"><input id="placa-busca" name="placa" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="8" placeholder="ABC1D23" enterkeyhint="search"><button class="botao" type="submit">Buscar</button></span>
      </form><section class="vazio">${ilustracao("elevador", 200)}<p>Nenhum veículo no pátio agora.</p><p>Quando um cliente chegar, abra a ordem de serviço.</p><a class="botao" href="#/nova">Abrir ordem de serviço</a></section>`, "Pátio");
      return ligarBusca();
    }
    const blocos = grupos.map((g) => `
      <section class="grupo" data-status="${g.id}">
        <h2>${esc(g.nome)} <span class="contagem">${g.ordens.length}</span></h2>
        ${g.ordens.length ? `<ul class="cartoes compacto">${g.ordens.map((o) => `
          <li><a class="cartao" href="#/os/${o.id}"><span class="cartao-texto">
            <span class="linha1"><strong class="placa">${icone("carro")}${esc(o.placa_vista)}</strong>${o.total ? `<span class="valor">${reais(o.total)}</span>` : `<span class="valor sem-valor">sem orçamento</span>`}</span>
            <span class="linha2">${esc(o.modelo || "Veículo")} · ${esc(o.cliente)}</span>
          </span>${icone("abrir")}</a></li>`).join("")}</ul>` : `<p class="nada">Nenhum veículo nesta etapa.</p>`}
      </section>`).join("");
    mostrar(`${abas("patio")}<div class="titulo-com-desenho"><h1>Pátio <span class="contagem">${abertas} ${abertas === 1 ? "veículo" : "veículos"}</span></h1>${ilustracao("elevador", 96)}</div><form id="busca-placa" class="busca" role="search" novalidate>
        <label for="placa-busca">Histórico pela placa</label>
        <span class="busca-linha"><input id="placa-busca" name="placa" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="8" placeholder="ABC1D23" enterkeyhint="search"><button class="botao" type="submit">Buscar</button></span>
      </form>${agendaHoje}${blocos}`, "Pátio");
    ligarBusca();
  }

  function ligarBusca() {
    document.getElementById("busca-placa").addEventListener("submit", (ev) => {
      ev.preventDefault();
      const p = document.getElementById("placa-busca").value.toUpperCase().replace(/[^A-Z0-9]/g, "");
      location.hash = "#/placa/" + encodeURIComponent(p);
    });
  }

  // ---------- Histórico do veículo ----------
  async function historico(placa) {
    const h = await API.historico(placa);
    const data = (iso) => new Date(iso).toLocaleDateString("pt-BR");
    mostrar(`
      <p class="voltar"><a href="#/">${icone("voltar")}Pátio</a></p>
      <section class="cabeca-os">
        <h1><span class="placa">${icone("carro", 24)}${esc(h.placa_vista)}</span></h1>
        <p class="modelo">${esc(h.modelo || "Veículo")}</p>
        <p class="com-icone">${icone("cliente")}${esc(h.cliente)}</p>
        <p id="resumo-historico">${h.ordens.length} ${h.ordens.length === 1 ? "visita" : "visitas"} · ${reais(h.gasto_total)} no total</p>
      </section>
      <h2>Histórico</h2>
      <ul class="cartoes historico">${h.ordens.map((o) => `
        <li><a class="cartao" href="#/os/${o.id}">
          <span class="linha1"><strong class="com-icone">${icone("calendario", 18)}${data(o.criada_em)}${o.km != null ? ` · ${o.km.toLocaleString("pt-BR")} km` : ""}</strong><span class="valor">${o.total ? reais(o.total) : "sem orçamento"}</span></span>
          <span class="modelo">OS ${o.id} · ${esc(o.status_nome)}</span>
          <span class="queixa com-icone">${icone("relato", 18)}${esc(o.queixa)}</span>
          ${o.itens.length ? `<span class="feito com-icone">${icone("mao_de_obra", 18)}${esc(o.itens.map((i) => i.descricao).join(" · "))}</span>` : ""}
        </a></li>`).join("")}</ul>`, "Histórico " + h.placa_vista);
  }

  // ---------- Nova ordem ----------
  function nova() {
    mostrar(`
      <div class="titulo-com-desenho"><h1 id="titulo-nova">Nova ordem de serviço</h1>${ilustracao("prancheta", 96)}</div>
      <form id="form-nova" class="formulario" aria-labelledby="titulo-nova" novalidate>
        <fieldset><legend>${icone("carro")}Veículo</legend>
          <label for="placa">Placa <span class="obrig">(obrigatório)</span></label>
          <input id="placa" name="placa" required autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="8" placeholder="ABC1D23" enterkeyhint="next" aria-describedby="placa-ajuda">
          <small id="placa-ajuda" class="ajuda">ABC-1234 ou Mercosul ABC1D23</small>
          <label for="modelo">Modelo e ano <span class="obrig">(opcional)</span></label>
          <input id="modelo" name="modelo" maxlength="60" placeholder="Onix 1.0 2021" enterkeyhint="next">
          <label for="km">Quilometragem <span class="obrig">(opcional)</span></label>
          <input id="km" name="km" inputmode="numeric" maxlength="9" placeholder="48210" enterkeyhint="next">
        </fieldset>
        <fieldset><legend>${icone("cliente")}Cliente</legend>
          <label for="nome">Nome <span class="obrig">(obrigatório)</span></label>
          <input id="nome" name="nome" required maxlength="80" autocomplete="name" enterkeyhint="next">
          <label for="telefone">WhatsApp <span class="obrig">(opcional, pra mandar o orçamento)</span></label>
          <input id="telefone" name="telefone" type="tel" inputmode="tel" autocomplete="tel" maxlength="16" placeholder="11 98765-4321" enterkeyhint="next">
        </fieldset>
        <label for="queixa">${icone("relato")}O que o cliente relatou <span class="obrig">(obrigatório)</span></label>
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

  // Entregar e receber: com o carro pronto, a forma de pagamento entrega; entregue fiado, dá pra marcar o recebido.
  const FORMAS = [["dinheiro", "Dinheiro"], ["pix", "Pix"], ["cartao", "Cartão"], ["fiado", "Fiado"]];
  function pagamento(o) {
    const botoes = (formas) => formas.map(([f, n]) => `<button type="button" class="botao botao-claro" data-pagar="${f}">${n}</button>`).join("");
    if (o.status === "pronto") return `<fieldset class="pagar"><legend>Entregar ao cliente: como ele pagou?</legend><div class="formas">${botoes(FORMAS)}</div></fieldset>`;
    if (o.status !== "entregue") return "";
    const situacao = o.pagamento === "fiado" ? `Fiado: ${reais(o.total)} ainda a receber` : o.pagamento ? `Pago com ${esc(o.pagamento_nome)}` : "Pagamento não marcado";
    const aReceber = !o.pagamento || o.pagamento === "fiado";
    return `<p class="pago${aReceber ? " a-receber" : ""}" id="pagamento">${situacao}</p>${aReceber ? `<fieldset class="pagar"><legend>Recebi agora, com:</legend><div class="formas">${botoes(FORMAS.slice(0, 3))}</div></fieldset>` : ""}`;
  }

  // ---------- A ordem ----------
  // ---------- Entrada do veículo (na ordem) ----------
  const COMBUSTIVEIS = [["reserva", "Reserva"], ["1/4", "1/4"], ["1/2", "1/2"], ["3/4", "3/4"], ["cheio", "Cheio"]];
  function entradaDoVeiculo(o, fechada) {
    const e = o.entrada;
    const resumo = [e.combustivel_nome ? `combustível ${e.combustivel_nome.toLowerCase()}` : "", o.fotos.length ? `${o.fotos.length} ${o.fotos.length === 1 ? "foto" : "fotos"}` : ""].filter(Boolean).join(" · ") || "ainda não anotada";
    const fotos = o.fotos.length ? `<ul class="fotos">${o.fotos.map((f, n) => `<li><img src="${esc(f.imagem)}" alt="Foto ${n + 1} da entrada do veículo" width="96" height="96">${fechada ? "" : `<button type="button" class="botao-remover" data-tirar-foto="${f.id}" aria-label="Apagar a foto ${n + 1}">${icone("lixeira", 18)}</button>`}</li>`).join("")}</ul>` : "";
    const impressao = `<p class="so-impressao" id="entrada-impressa"><strong>Entrada do veículo:</strong> ${esc(resumo)}${e.avarias ? `. Já tinha: ${esc(e.avarias)}` : ""}.</p>`;
    if (fechada) return `<section class="entrada" aria-labelledby="t-entrada"><h2 id="t-entrada">Entrada do veículo</h2><p class="modelo">${esc(resumo)}</p>${e.avarias ? `<p>Já tinha: ${esc(e.avarias)}</p>` : ""}${fotos}</section>${impressao}`;
    const aberta = !e.combustivel && !e.avarias && !o.fotos.length && o.status === "orcamento";
    return `<details class="entrada" id="entrada"${aberta ? " open" : ""}>
        <summary><span><strong>Entrada do veículo</strong> <span class="modelo" id="resumo-entrada">${esc(resumo)}</span></span>${icone("abrir")}</summary>
        <form id="form-entrada" class="formulario" novalidate>
          <fieldset class="tipo combustivel"><legend>Combustível</legend>
            ${COMBUSTIVEIS.map(([v, nome]) => `<span><input type="radio" id="comb-${v.replace("/", "-")}" name="combustivel" value="${v}"${e.combustivel === v ? " checked" : ""}><label for="comb-${v.replace("/", "-")}">${nome}</label></span>`).join("")}
          </fieldset>
          <label for="avarias">Riscos e avarias que já tinha <span class="obrig">(opcional)</span></label>
          <textarea id="avarias" name="avarias" rows="2" maxlength="500" placeholder="Risco na porta traseira direita">${esc(e.avarias)}</textarea>
          <p id="erro-entrada" class="erro" role="alert" hidden></p>
          <button class="botao botao-claro" type="submit">Guardar a entrada</button>
        </form>
        <h3>Fotos de quando chegou</h3>
        ${fotos}
        ${o.fotos.length < 8 ? `<label class="botao botao-claro botao-foto">${icone("camera")}Tirar ou escolher foto<input type="file" id="foto-entrada" accept="image/*" capture="environment" multiple></label>` : `<p class="modelo">Já tem 8 fotos: apague uma pra pôr outra.</p>`}
        <p id="erro-foto" class="erro" role="alert" hidden></p>
      </details>${impressao}`;
  }
  // A foto sai do celular já reduzida (lado maior de 1280 px, JPEG), pra subir rápido e caber no banco.
  async function reduzirFoto(arquivo) {
    const bmp = await createImageBitmap(arquivo);
    const escala = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * escala); c.height = Math.round(bmp.height * escala);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.7);
  }
  function ligarMecanico(o) {
    const form = document.getElementById("form-mecanico");
    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const botao = form.querySelector("button");
      botao.disabled = true;
      try { await API.mecanico(o.id, form.elements.mecanico.value); await ordem(o.id); document.getElementById("mecanico").focus(); }
      catch (e) { const er = document.getElementById("erro-mecanico"); er.textContent = e.message; er.hidden = false; botao.disabled = false; }
    });
  }
  function ligarEntrada(o) {
    const form = document.getElementById("form-entrada");
    if (!form) return;
    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const botao = form.querySelector("button[type=submit]");
      botao.disabled = true;
      try { await API.entrada(o.id, Object.fromEntries(new FormData(form))); await ordem(o.id); document.querySelector("#entrada summary")?.focus(); }
      catch (e) { const er = document.getElementById("erro-entrada"); er.textContent = e.message; er.hidden = false; botao.disabled = false; }
    });
    document.getElementById("foto-entrada")?.addEventListener("change", async (ev) => {
      try {
        for (const arq of [...ev.target.files]) await API.porFoto(o.id, await reduzirFoto(arq));
        await ordem(o.id);
        document.getElementById("entrada").open = true;
      } catch (e) {
        // Redesenha primeiro (pode ter subido parte das fotos) e só então mostra a frase, senão ela some.
        await ordem(o.id).catch(() => {});
        document.getElementById("entrada").open = true;
        const er = document.getElementById("erro-foto");
        er.textContent = e instanceof Error && e.message && !/^(InvalidStateError|The source image)/.test(e.message) && !(e instanceof DOMException) ? e.message : "Essa foto não abriu. Tire de novo ou escolha outra da galeria.";
        er.hidden = false;
        er.focus?.();
      }
    });
    tela.querySelectorAll("[data-tirar-foto]").forEach((b) => b.addEventListener("click", async () => {
      b.disabled = true;
      try { await API.tirarFoto(o.id, b.dataset.tirarFoto); await ordem(o.id); document.getElementById("entrada").open = true; }
      catch (e) { falha(e); }
    }));
  }

  // O último item tirado do orçamento, pra desfazer o toque errado (vale enquanto se está na mesma ordem).
  let tirado = null;
  async function ordem(id) {
    const [o, nomes] = await Promise.all([API.obter(id), API.mecanicos()]);
    if (tirado && tirado.os !== o.id) tirado = null;
    const estoque = o.status === "entregue" ? { pecas: [] } : await API.estoque();
    const fechada = o.status === "entregue";
    const itens = o.itens.length
      ? `<ul class="itens">${o.itens.map((i) => `
          <li data-item="${i.id}">
            <span class="item-desc"><span class="etiqueta ${i.tipo}">${icone(i.tipo === "peca" ? "peca" : "mao_de_obra", 16)}${i.tipo === "peca" ? "Peça" : "Mão de obra"}</span> ${esc(i.descricao)}</span>
            <span class="item-valor">${qtdVista(i.qtd)} × ${reais(i.valor_centavos)} = <strong>${reais(i.subtotal)}</strong>${i.peca_id ? `<span class="do-estoque">${o.estoque_baixado ? "saiu do estoque" : "do estoque"}</span>` : ""}</span>
            ${fechada ? "" : `<button type="button" class="botao-remover" data-remover="${i.id}" aria-label="Tirar ${esc(i.descricao)} do orçamento">${icone("lixeira", 18)}Tirar</button>`}
          </li>`).join("")}</ul>`
      : `<p class="nada">Nenhum item ainda. Ponha as peças e a mão de obra abaixo.</p>`;
    const folha = o.status === "orcamento" || o.status === "aguardando" ? "Orçamento" : "Ordem de serviço";
    const dataBr = (iso) => new Date(iso).toLocaleDateString("pt-BR");
    mostrar(`
      <p class="voltar"><a href="#/">${icone("voltar")}Pátio</a></p>
      <div class="so-impressao" id="folha-cabeca">
        <p class="folha-marca">Rampa · oficina mecânica</p>
        <p class="folha-titulo">${folha} nº ${o.id} · aberta em ${dataBr(o.criada_em)}</p>
      </div>
      <section class="cabeca-os">
        <h1><span class="placa">${icone("carro", 24)}${esc(o.placa_vista)}</span> <span class="numero-os">OS ${o.id}</span></h1>
        <p class="modelo">${esc(o.modelo || "Veículo")}${o.km != null ? ` · ${o.km.toLocaleString("pt-BR")} km` : ""}</p>
        <p><a class="link-historico" id="ver-historico" href="#/placa/${esc(o.placa)}">Ver histórico do veículo</a></p>
        <p>${esc(o.cliente)}${o.telefone ? ` · <a href="tel:${esc(o.telefone)}">${esc(telVisto(o.telefone))}</a>` : ""}</p>
        <p class="queixa">${icone("relato")}<strong>Relato:</strong> ${esc(o.queixa)}</p>
        <p class="andamento" data-status="${o.status}">${esc(o.status_nome)}</p>
        ${o.aprovada_em ? `<p class="aprovado" id="aprovado-em">${icone("aprovado")}Aprovado pelo cliente pelo link em ${esc(new Date(o.aprovada_em).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }))}</p>` : ""}
        <div class="acoes">${o.whatsapp_pronto ? `<a class="botao botao-cheio" id="whats-pronto" href="${esc(o.whatsapp_pronto)}" target="_blank" rel="noopener">${icone("mensagem")}Avisar que está pronto pelo WhatsApp</a>` : ""}${o.whatsapp_orcamento ? `<a class="botao botao-cheio" id="whats-orcamento" href="${esc(o.whatsapp_orcamento)}" target="_blank" rel="noopener">${icone("mensagem")}Mandar orçamento pelo WhatsApp</a>` : ""}${PROXIMO[o.status].map((p) => `<button type="button" class="botao ${p.claro || o.whatsapp_orcamento || o.whatsapp_pronto ? "botao-claro" : "botao-cheio"}" data-status-para="${p.para}">${esc(p.texto)}</button>`).join("")}</div>
        ${pagamento(o)}
        <p id="erro-status" class="erro" role="alert" hidden></p>
        <form id="form-mecanico" class="mecanico" novalidate>
          <label for="mecanico">Mecânico <span class="obrig">(quem fez o serviço)</span></label>
          <span class="campo-e-botao"><input id="mecanico" name="mecanico" list="lista-mecanicos" maxlength="60" autocomplete="off" value="${esc(o.mecanico || "")}" placeholder="Nome">
            <button class="botao botao-claro" type="submit">Guardar</button></span>
          <datalist id="lista-mecanicos">${nomes.map((n) => `<option value="${esc(n)}"></option>`).join("")}</datalist>
          <p id="erro-mecanico" class="erro" role="alert" hidden></p>
        </form>
      </section>
      ${entradaDoVeiculo(o, fechada)}
      <section class="orcamento" aria-labelledby="titulo-orc">
        <h2 id="titulo-orc">Orçamento</h2>
        ${tirado ? `<p class="desfazer" role="status"><span>Você tirou “${esc(tirado.item.descricao)}”.</span><button type="button" class="botao botao-claro" id="desfazer">Desfazer</button></p>` : ""}
        ${itens}
        <dl class="totais">
          <div><dt>Peças</dt><dd>${reais(o.pecas)}</dd></div>
          <div><dt>Mão de obra</dt><dd>${reais(o.servicos)}</dd></div>
          <div class="total"><dt>Total</dt><dd id="total">${reais(o.total)}</dd></div>
        </dl>
        <div class="so-impressao folha-rodape">
          <p>${o.status === "orcamento" || o.status === "aguardando" ? "Orçamento válido por 7 dias. Os valores podem mudar se aparecer outro defeito na desmontagem." : `Situação: ${esc(o.status_nome)}${o.pagamento_nome ? ` · pago com ${esc(o.pagamento_nome)}` : ""}.`}</p>
          <p class="assinatura">Assinatura do cliente</p>
        </div>
        ${o.itens.length ? `<button type="button" class="botao botao-claro" id="imprimir">${icone("imprimir")}Imprimir ou salvar em PDF</button>` : ""}
      </section>
      ${fechada ? "" : `
      <form id="form-item" class="formulario" aria-labelledby="titulo-item" novalidate>
        <h2 id="titulo-item">Pôr item no orçamento</h2>
        <fieldset class="tipo"><legend>Tipo</legend>
          <span><input type="radio" id="tipo-peca" name="tipo" value="peca" checked><label for="tipo-peca">Peça</label></span>
          <span><input type="radio" id="tipo-servico" name="tipo" value="servico"><label for="tipo-servico">Mão de obra</label></span>
        </fieldset>
        <span id="campo-estoque" class="campo-estoque">
          <label for="peca-estoque">Do estoque</label>
          <select id="peca-estoque" name="peca_id">
            <option value="">Peça avulsa (fora do estoque)</option>
            ${estoque.pecas.map((p) => `<option value="${p.id}" data-nome="${esc(p.nome)}" data-preco="${p.preco_centavos}">${esc(p.nome)} · tem ${qtdVista(p.quantidade)}</option>`).join("")}
          </select>
        </span>
        <label for="descricao">Descrição</label>
        <input id="descricao" name="descricao" required maxlength="120" placeholder="Pastilha de freio dianteira" enterkeyhint="next">
        <div class="lado-a-lado">
          <span><label for="qtd">Quantidade</label><input id="qtd" name="qtd" inputmode="decimal" value="1" maxlength="6" enterkeyhint="next"></span>
          <span><label for="valor">Valor (R$)</label><input id="valor" name="valor" required inputmode="decimal" maxlength="12" placeholder="120,50" enterkeyhint="done"></span>
        </div>
        <p id="erro-item" class="erro" role="alert" hidden></p>
        <button class="botao botao-cheio" type="submit">Pôr no orçamento</button>
      </form>`}`, `OS ${o.id} · ${o.placa_vista}`);

    tela.querySelectorAll("[data-pagar]").forEach((b) => b.addEventListener("click", async () => {
      tela.querySelectorAll("[data-pagar]").forEach((x) => { x.disabled = true; });
      try { await API.pagar(o.id, b.dataset.pagar); ordem(o.id).catch(falha); }
      catch (e) { const er = document.getElementById("erro-status"); er.textContent = e.message; er.hidden = false; tela.querySelectorAll("[data-pagar]").forEach((x) => { x.disabled = false; }); }
    }));
    document.getElementById("imprimir")?.addEventListener("click", () => window.print());
    ligarEntrada(o);
    ligarMecanico(o);
    tela.querySelectorAll("[data-status-para]").forEach((b) => b.addEventListener("click", async () => {
      b.disabled = true;
      try { await API.mudarStatus(o.id, b.dataset.statusPara); ordem(o.id).catch(falha); }
      catch (e) { const er = document.getElementById("erro-status"); er.textContent = e.message; er.hidden = false; b.disabled = false; }
    }));
    tela.querySelectorAll("[data-remover]").forEach((b) => b.addEventListener("click", async () => {
      b.disabled = true;
      const i = o.itens.find((x) => String(x.id) === b.dataset.remover);
      try {
        await API.removerItem(o.id, b.dataset.remover);
        tirado = { os: o.id, item: { tipo: i.tipo, descricao: i.descricao, qtd: i.qtd, valor_centavos: i.valor_centavos, peca_id: i.peca_id } };
        await ordem(o.id);
        document.getElementById("desfazer")?.focus();
      } catch (e) { falha(e); }
    }));
    document.getElementById("desfazer")?.addEventListener("click", async (ev) => {
      ev.currentTarget.disabled = true;
      const { item } = tirado;
      tirado = null;
      try { await API.adicionarItem(o.id, item); ordem(o.id).catch(falha); }
      catch (e) { falha(e); }
    });
    const form = document.getElementById("form-item");
    if (form) {
      // Peça do estoque: escolher preenche a descrição e o preço; mão de obra não tem estoque.
      const sel = document.getElementById("peca-estoque");
      sel.addEventListener("change", () => {
        const op = sel.selectedOptions[0];
        if (!op.value) return;
        document.getElementById("descricao").value = op.dataset.nome;
        if (Number(op.dataset.preco)) document.getElementById("valor").value = (Number(op.dataset.preco) / 100).toFixed(2).replace(".", ",");
      });
      form.querySelectorAll("input[name=tipo]").forEach((r) => r.addEventListener("change", () => {
        const peca = form.querySelector("input[name=tipo]:checked").value === "peca";
        document.getElementById("campo-estoque").hidden = !peca;
        if (!peca) sel.value = "";
      }));
    }
    if (form) form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const erro = document.getElementById("erro-item");
      const botao = form.querySelector("button[type=submit]");
      botao.disabled = true;
      try {
        await API.adicionarItem(o.id, Object.fromEntries(new FormData(form)));
        tirado = null;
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
    const feito = m ? ordem(m[1]) : p ? historico(decodeURIComponent(p[1])) : h === "/nova" ? Promise.resolve(nova()) : h === "/entregues" ? entregues() : h === "/estoque" ? estoque() : h === "/agenda" ? agenda() : patio();
    Promise.resolve(feito).catch(falha).then(() => window.scrollTo(0, 0));
  }
  window.addEventListener("hashchange", rotear);
  rotear();
})();
