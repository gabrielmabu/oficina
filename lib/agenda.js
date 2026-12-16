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
    // Hora da revisão: carro cuja última visita entregue foi há 6 meses ou mais, sem OS aberta e sem horário marcado
    // — o mais esquecido primeiro, com a mensagem pronta pra lembrar pelo WhatsApp.
    const MESES_REVISAO = 6;
    function lembretes() {
      const limite = new Date(relogio().getTime() - MESES_REVISAO * 30.44 * 864e5).toISOString();
      const linhas = db.all(
        `SELECT v.id, v.placa, v.modelo, c.nome, c.telefone, MAX(o.atualizada_em) AS ultima
           FROM veiculos v JOIN clientes c ON c.id = v.cliente_id JOIN ordens o ON o.veiculo_id = v.id AND o.status = 'entregue'
          WHERE NOT EXISTS (SELECT 1 FROM ordens a WHERE a.veiculo_id = v.id AND a.status <> 'entregue')
            AND NOT EXISTS (SELECT 1 FROM agendamentos g WHERE g.placa = v.placa AND g.os_id IS NULL AND g.dia >= ?)
          GROUP BY v.id HAVING MAX(o.atualizada_em) <= ? ORDER BY ultima ASC`, [hoje(), limite]);
      return linhas.map((l) => {
        const o = db.get("SELECT queixa, km FROM ordens WHERE veiculo_id = ? AND status = 'entregue' AND atualizada_em = ? ORDER BY id DESC", [l.id, l.ultima]);
        const meses = Math.round((relogio().getTime() - Date.parse(l.ultima)) / (30.44 * 864e5));
        const r = { placa: l.placa, placa_vista: mostrarPlaca(l.placa), modelo: l.modelo, nome: l.nome, telefone: l.telefone, ultima: l.ultima,
          ultimo_servico: o ? o.queixa : "", km: o && o.km != null ? Number(o.km) : null, meses };
        r.whatsapp_lembrar = linkWhatsapp(l.telefone, [
          `Olá${primeiroNome(l.nome) ? ", " + primeiroNome(l.nome) : ""}! Já faz ${meses} meses da última visita do ${l.modelo || "seu veículo"} (placa ${r.placa_vista}) aqui na oficina.`,
          "Que tal marcar a revisão? É só responder com o melhor dia e horário.",
        ].join("\n"));
        return r;
      });
    }
    return { agendar, agenda, chegou, desmarcar, lembretes };
  }

  return { criar };
});
