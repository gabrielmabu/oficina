// A agenda (#/agenda): quem vem quando, confirmar pelo WhatsApp, "chegou" abre a OS, e marcar um horário novo.
(function () {
  "use strict";
  const { tela, esc, abas, mostrar, falha } = window.Rampa;

  async function agenda() {
    const [{ hoje, dias }, lembretes] = await Promise.all([API.agenda(), API.lembretes()]);
    const cartao = (a) => `
      <li class="horario" data-agendamento="${a.id}">
        <span class="linha1"><strong class="hora">${esc(a.hora)}</strong><strong class="placa">${icone("carro")}${esc(a.placa_vista)}</strong></span>
        <span class="modelo">${esc(a.modelo || "Veículo")} · ${esc(a.nome)}</span>
        <span class="queixa">${icone("relato", 18)}${esc(a.servico)}</span>
        <span class="acoes-horario">
          ${a.dia === hoje ? `<button type="button" class="botao botao-cheio" data-chegou="${a.id}">Chegou: abrir a OS</button>` : ""}
          ${a.whatsapp_confirmar ? `<a class="botao botao-claro" href="${esc(a.whatsapp_confirmar)}" target="_blank" rel="noopener">${icone("mensagem")}Confirmar pelo WhatsApp</a>` : ""}
          <button type="button" class="botao-remover" data-desmarcar="${a.id}" aria-label="Desmarcar ${esc(a.hora)} de ${esc(a.nome)}">${icone("lixeira", 18)}Desmarcar</button>
        </span>
      </li>`;
    mostrar(`${abas("agenda")}
      <h1>Agenda <span class="contagem">${dias.reduce((n, d) => n + d.itens.length, 0)}</span></h1>
      ${dias.length ? dias.map((d) => `<section class="dia-agenda" aria-labelledby="dia-${d.dia}">
          <h2 id="dia-${d.dia}" class="primeira-maiuscula">${esc(d.dia_visto)}</h2>
          <ul class="cartoes">${d.itens.map(cartao).join("")}</ul>
        </section>`).join("")
        : `<section class="vazio"><p>Ninguém marcado pros próximos 14 dias.</p><p>Marque abaixo quando um cliente ligar.</p></section>`}
      ${lembretes.length ? `<section class="revisao" aria-labelledby="titulo-revisao">
          <h2 id="titulo-revisao">Hora da revisão <span class="contagem">${lembretes.length}</span></h2>
          <p class="dica">Não voltam há 6 meses ou já rodaram uns 10 mil km (pela média de cada carro). Um lembrete traz o cliente de volta.</p>
          <ul class="cartoes">${lembretes.map((l, i) => `<li class="lembrete" data-lembrete="${i}">
            <span class="linha1"><strong class="placa">${icone("carro")}${esc(l.placa_vista)}</strong><span class="meses">há ${l.meses} ${l.meses === 1 ? "mês" : "meses"}${l.pelos_km ? ` · ${esc(l.km_rodado_visto)}` : ""}</span></span>
            <span class="modelo">${esc(l.modelo || "Veículo")} · ${esc(l.nome)}</span>
            ${l.ultimo_servico ? `<span class="queixa">${icone("relato", 18)}Última vez: ${esc(l.ultimo_servico)}</span>` : ""}
            <span class="acoes-horario">
              ${l.whatsapp_lembrar ? `<a class="botao botao-claro" href="${esc(l.whatsapp_lembrar)}" target="_blank" rel="noopener">${icone("mensagem")}Lembrar pelo WhatsApp</a>` : ""}
              <button type="button" class="botao botao-claro" data-marcar="${i}">${icone("calendario")}Marcar na agenda</button>
            </span>
          </li>`).join("")}</ul>
        </section>` : ""}
      <p id="erro-agenda" class="erro" role="alert" hidden></p>
      <form id="form-agenda" class="formulario" aria-labelledby="titulo-agendar" novalidate>
        <h2 id="titulo-agendar">Marcar horário</h2>
        <div class="lado-a-lado">
          <span><label for="ag-dia">Dia</label><input id="ag-dia" name="dia" type="date" min="${hoje}" value="${hoje}" required></span>
          <span><label for="ag-hora">Hora</label><input id="ag-hora" name="hora" type="time" step="900" required></span>
        </div>
        <label for="ag-placa">Placa</label>
        <input id="ag-placa" name="placa" required maxlength="8" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="ABC1D23">
        <label for="ag-modelo">Modelo <span class="obrig">(opcional)</span></label>
        <input id="ag-modelo" name="modelo" maxlength="60" placeholder="Onix 1.0 2021">
        <label for="ag-nome">Nome do cliente</label>
        <input id="ag-nome" name="nome" required maxlength="80" autocomplete="off">
        <label for="ag-telefone">WhatsApp <span class="obrig">(opcional)</span></label>
        <input id="ag-telefone" name="telefone" type="tel" inputmode="tel" maxlength="20" placeholder="11 98765-4321">
        <label for="ag-servico">O que vai fazer</label>
        <input id="ag-servico" name="servico" required maxlength="200" placeholder="Revisão dos 40 mil km" enterkeyhint="done">
        <p id="erro-agendar" class="erro" role="alert" hidden></p>
        <button class="botao botao-cheio" type="submit">Marcar na agenda</button>
      </form>`, "Agenda");
    const erro = (id, e) => { const er = document.getElementById(id); er.textContent = e.message; er.hidden = false; };
    tela.querySelectorAll("[data-chegou]").forEach((b) => b.addEventListener("click", async () => {
      b.disabled = true;
      try { const os = await API.chegou(b.dataset.chegou); location.hash = "#/os/" + os.id; }
      catch (e) { erro("erro-agenda", e); b.disabled = false; }
    }));
    tela.querySelectorAll("[data-desmarcar]").forEach((b) => b.addEventListener("click", async () => {
      const li = b.closest("[data-agendamento]");
      if (!confirm(`Desmarcar ${li.querySelector(".hora").textContent} de ${li.querySelector(".modelo").textContent.split(" · ")[1]}? O horário sai da agenda.`)) return;
      b.disabled = true;
      try { await API.desmarcar(b.dataset.desmarcar); await agenda(); }
      catch (e) { erro("erro-agenda", e); b.disabled = false; }
    }));
    const form = document.getElementById("form-agenda");
    tela.querySelectorAll("[data-marcar]").forEach((b) => b.addEventListener("click", () => {
      const l = lembretes[b.dataset.marcar];
      const campos = { placa: l.placa_vista, modelo: l.modelo || "", nome: l.nome, telefone: l.telefone || "", servico: "Revisão" };
      for (const [k, v] of Object.entries(campos)) form.elements[k].value = v;
      form.scrollIntoView({ block: "start" });
      document.getElementById("ag-hora").focus();
    }));
    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const botao = form.querySelector("button[type=submit]");
      botao.disabled = true;
      try { await API.agendar(Object.fromEntries(new FormData(form))); await agenda(); document.getElementById("h1-agenda")?.focus(); }
      catch (e) { erro("erro-agendar", e); botao.disabled = false; }
    });
  }

  Object.assign(window.Rampa.telas, { agenda });
})();
