// A agenda da oficina: quem vem quando, o que vai fazer, a confirmação pelo WhatsApp e, quando o carro chega, a OS.
// O dia e a hora são os de Brasília, guardados como texto ("2026-12-17" e "08:30"). Nada aqui sabe de HTTP nem de tela.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.OficinaAgenda = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const SEMANA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
  const DIAS_A_FRENTE = 14;

  function criar({ db, relogio, ErroOficina, primeiroNome, abrir, normalizarPlaca, mostrarPlaca, texto, linkWhatsapp }) {
    db.exec(`CREATE TABLE IF NOT EXISTS agendamentos (id INTEGER PRIMARY KEY, dia TEXT NOT NULL, hora TEXT NOT NULL, placa TEXT NOT NULL,
      modelo TEXT NOT NULL DEFAULT '', nome TEXT NOT NULL, telefone TEXT NOT NULL DEFAULT '', servico TEXT NOT NULL, os_id INTEGER, criado_em TEXT NOT NULL)`);
    const hoje = () => new Date(relogio().getTime() - 3 * 36e5).toISOString().slice(0, 10);
    const somar = (dia, n) => new Date(Date.parse(dia + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
    const diaVisto = (dia) => {
      const d = new Date(dia + "T12:00:00Z");
      const curto = `${SEMANA[d.getUTCDay()]}, ${dia.slice(8, 10)}/${dia.slice(5, 7)}`;
      return dia === hoje() ? `hoje, ${curto}` : dia === somar(hoje(), 1) ? `amanhã, ${curto}` : curto;
    };
    const mensagem = (a) => [
      `Olá${primeiroNome(a.nome) ? ", " + primeiroNome(a.nome) : ""}! Confirmando o seu horário na oficina: ${diaVisto(a.dia)}, às ${a.hora}, com o ${a.modelo || "veículo"} (placa ${mostrarPlaca(a.placa)}) — ${a.servico}.`,
      "Se precisar mudar, é só responder aqui. Até lá!",
    ].join("\n");
    const enfeitar = (a) => ({ ...a, placa_vista: mostrarPlaca(a.placa), dia_visto: diaVisto(a.dia), whatsapp_confirmar: linkWhatsapp(a.telefone, mensagem(a)) });

    function agendar(d = {}) {
      const dia = String(d.dia || ""), hora = String(d.hora || "");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dia) || Number.isNaN(Date.parse(dia + "T12:00:00Z")) || new Date(dia + "T12:00:00Z").toISOString().slice(0, 10) !== dia)
        throw new ErroOficina("Escolha o dia da visita.");
      if (dia < hoje()) throw new ErroOficina("Esse dia já passou. Escolha hoje ou um dia que vem.");
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(hora)) throw new ErroOficina("Escolha a hora da visita (ex.: 08:30).");
      const placa = normalizarPlaca(d.placa);
      if (!placa) throw new ErroOficina("Confira a placa: são 3 letras e 4 números (ABC-1234) ou o padrão Mercosul (ABC1D23).");
      const nome = texto(d.nome, 80);
      if (!nome) throw new ErroOficina("Escreva o nome do cliente.");
      const servico = texto(d.servico, 200);
      if (!servico) throw new ErroOficina("Escreva o que o cliente quer fazer (ex.: revisão dos 40 mil).");
      const telefone = String(d.telefone || "").replace(/\D/g, "").slice(0, 13);
      if (telefone && telefone.length < 10) throw new ErroOficina("O telefone precisa do DDD e do número (ex.: 11 98765-4321).");
      const id = db.run("INSERT INTO agendamentos (dia, hora, placa, modelo, nome, telefone, servico, criado_em) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        [dia, hora, placa, texto(d.modelo, 60), nome, telefone, servico, relogio().toISOString()]).id;
      return pegar(id);
    }
    function pegar(id) {
      const a = db.get("SELECT * FROM agendamentos WHERE id = ?", [Number(id)]);
      if (!a) throw new ErroOficina("Esse horário não está mais na agenda.", 404);
      return enfeitar(a);
    }
    // De hoje até duas semanas pra frente, só quem ainda não chegou, por dia e hora.
    function agenda() {
      const ate = somar(hoje(), DIAS_A_FRENTE);
      const lista = db.all("SELECT * FROM agendamentos WHERE os_id IS NULL AND dia >= ? AND dia <= ? ORDER BY dia, hora, id", [hoje(), ate]).map(enfeitar);
      const dias = [];
      for (const a of lista) {
        if (!dias.length || dias[dias.length - 1].dia !== a.dia) dias.push({ dia: a.dia, dia_visto: a.dia_visto, itens: [] });
        dias[dias.length - 1].itens.push(a);
      }
      return { hoje: hoje(), dias, de_hoje: lista.filter((a) => a.dia === hoje()) };
    }
    // O carro chegou: a OS abre com o que já se sabia, e o horário sai da agenda.
    function chegou(id) {
      const a = pegar(id);
      if (a.os_id) throw new ErroOficina(`Esse carro já chegou: a OS ${a.os_id} foi aberta.`);
      const os = abrir({ placa: a.placa, modelo: a.modelo, nome: a.nome, telefone: a.telefone, queixa: a.servico });
      db.run("UPDATE agendamentos SET os_id = ? WHERE id = ? AND os_id IS NULL", [os.id, a.id]);
      return os;
    }
    function desmarcar(id) {
      const a = pegar(id);
      if (a.os_id) throw new ErroOficina("Esse carro já chegou: o horário não sai mais da agenda.");
      db.run("DELETE FROM agendamentos WHERE id = ?", [a.id]);
      return agenda();
    }
    // Hora da revisão: carro sem OS aberta e sem horário marcado cuja última visita entregue foi há 6 meses ou mais —
    // ou que, pela média de km por mês do próprio carro (as visitas entregues com km), já rodou 10 mil km desde ela
    // (a troca de óleo). O mais esquecido primeiro, com a mensagem pronta pra lembrar pelo WhatsApp.
    const MESES_REVISAO = 6, KM_REVISAO = 10000, MES = 30.44 * 864e5;
    const kmVisto = (km) => "uns " + (Math.round(km / 100) * 100).toLocaleString("pt-BR") + " km";
    function lembretes() {
      const agora = relogio().getTime();
      const linhas = db.all(
        `SELECT v.id, v.placa, v.modelo, c.nome, c.telefone, MAX(o.atualizada_em) AS ultima
           FROM veiculos v JOIN clientes c ON c.id = v.cliente_id JOIN ordens o ON o.veiculo_id = v.id AND o.status = 'entregue'
          WHERE NOT EXISTS (SELECT 1 FROM ordens a WHERE a.veiculo_id = v.id AND a.status <> 'entregue')
            AND NOT EXISTS (SELECT 1 FROM agendamentos g WHERE g.placa = v.placa AND g.os_id IS NULL AND g.dia >= ?)
          GROUP BY v.id ORDER BY ultima ASC`, [hoje()]);
      const lista = [];
      for (const l of linhas) {
        const visitas = db.all("SELECT queixa, km, atualizada_em AS quando FROM ordens WHERE veiculo_id = ? AND status = 'entregue' ORDER BY atualizada_em, id", [l.id]);
        const ultima = visitas[visitas.length - 1];
        const meses = Math.round((agora - Date.parse(l.ultima)) / MES);
        // A média de km por mês: da primeira à última visita com km, se passou pelo menos um mês entre elas e o km subiu.
        const comKm = visitas.filter((v) => v.km != null && Number(v.km) > 0);
        let kmRodado = null;
        if (comKm.length >= 2) {
          const a = comKm[0], b = comKm[comKm.length - 1];
          const mesesEntre = (Date.parse(b.quando) - Date.parse(a.quando)) / MES;
          if (mesesEntre >= 1 && Number(b.km) > Number(a.km)) kmRodado = Math.round(((Number(b.km) - Number(a.km)) / mesesEntre) * ((agora - Date.parse(l.ultima)) / MES));
        }
        const pelosKm = kmRodado != null && kmRodado >= KM_REVISAO;
        if (agora - Date.parse(l.ultima) < MESES_REVISAO * MES && !pelosKm) continue;
        const r = { placa: l.placa, placa_vista: mostrarPlaca(l.placa), modelo: l.modelo, nome: l.nome, telefone: l.telefone, ultima: l.ultima,
          ultimo_servico: ultima.queixa || "", km: ultima.km != null ? Number(ultima.km) : null, meses, km_rodado: kmRodado,
          km_rodado_visto: kmRodado != null ? kmVisto(kmRodado) : null, pelos_km: pelosKm };
        const ola = `Olá${primeiroNome(l.nome) ? ", " + primeiroNome(l.nome) : ""}!`;
        const carro = `${l.modelo || "seu veículo"} (placa ${r.placa_vista})`;
        r.whatsapp_lembrar = linkWhatsapp(l.telefone, [
          pelosKm
            ? `${ola} Pelas nossas contas, o ${carro} já rodou ${r.km_rodado_visto} desde a última visita aqui na oficina, há ${meses} ${meses === 1 ? "mês" : "meses"}: é hora da troca de óleo.`
            : `${ola} Já faz ${meses} meses da última visita do ${carro} aqui na oficina.`,
          "Que tal marcar a revisão? É só responder com o melhor dia e horário.",
        ].join("\n"));
        lista.push(r);
      }
      return lista;
    }
    return { agendar, agenda, chegou, desmarcar, lembretes };
  }

  return { criar };
});
