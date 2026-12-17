// O dinheiro da oficina: as entregues dos últimos dias, o caixa do dia com quem está devendo, e o relatório do mês.
// Lê o mesmo banco das regras da oficina (lib/oficina.js), que entrega aqui o que precisa; nada de HTTP nem de tela.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.OficinaDinheiro = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  function criar({ db, relogio, totais, PAGAMENTOS, ErroOficina, mostrarPlaca, linkWhatsapp, mensagemCobranca }) {
    // As que já saíram da oficina nos últimos `dias` (pela data da entrega), a mais recente primeiro.
    function entregues(dias = 30) {
      const desde = new Date(relogio().getTime() - dias * 864e5).toISOString();
      const linhas = db.all(
        `SELECT o.id, o.queixa, o.status, o.atualizada_em, o.pagamento, v.placa, v.modelo, c.nome AS cliente
           FROM ordens o JOIN veiculos v ON v.id = o.veiculo_id JOIN clientes c ON c.id = v.cliente_id
          WHERE o.status = 'entregue' AND o.atualizada_em >= ? ORDER BY o.atualizada_em DESC, o.id DESC`, [desde]);
      const ordens = linhas.map((l) => ({ ...l, entregue_em: l.atualizada_em, placa_vista: mostrarPlaca(l.placa), total: totais(l.id).total,
        pagamento_nome: l.pagamento ? PAGAMENTOS[l.pagamento] : null }));
      const soma = (f) => ordens.filter(f).reduce((s, o) => s + o.total, 0);
      return { dias, ordens, faturado: soma(() => true), recebido: soma((o) => o.pagamento && o.pagamento !== "fiado"),
        fiado: soma((o) => o.pagamento === "fiado"), sem_registro: soma((o) => !o.pagamento) };
    }

    // O caixa do dia (pelo relógio de Brasília): o que entrou hoje por forma de pagamento, e quem está devendo
    // (todo fiado, de qualquer data, o mais antigo primeiro), com o link pra cobrar pelo WhatsApp.
    function caixa() {
      const local = new Date(relogio().getTime() - 3 * 36e5).toISOString().slice(0, 10);
      const desde = new Date(local + "T03:00:00.000Z").toISOString();
      const pagas = db.all("SELECT id, pagamento FROM ordens WHERE status = 'entregue' AND pago_em >= ? AND pagamento IN ('dinheiro', 'pix', 'cartao')", [desde]);
      const por_forma = ["dinheiro", "pix", "cartao"].map((forma) => {
        const delas = pagas.filter((p) => p.pagamento === forma);
        return { forma, nome: PAGAMENTOS[forma], qtd: delas.length, total: delas.reduce((s, p) => s + totais(p.id).total, 0) };
      });
      const devendo = db.all(
        `SELECT o.id, o.queixa, o.atualizada_em, v.placa, v.modelo, c.nome AS cliente, c.telefone
           FROM ordens o JOIN veiculos v ON v.id = o.veiculo_id JOIN clientes c ON c.id = v.cliente_id
          WHERE o.status = 'entregue' AND o.pagamento = 'fiado' ORDER BY o.atualizada_em ASC, o.id ASC`, []).map((l) => {
        const o = { id: l.id, placa_vista: mostrarPlaca(l.placa), modelo: l.modelo, cliente: l.cliente, queixa: l.queixa, total: totais(l.id).total,
          entregue_em: l.atualizada_em, dias: Math.max(0, Math.floor((relogio().getTime() - Date.parse(l.atualizada_em)) / 864e5)) };
        o.whatsapp_cobrar = linkWhatsapp(l.telefone, mensagemCobranca(o));
        return o;
      });
      return { dia: local, por_forma, entrou_hoje: por_forma.reduce((s, f) => s + f.total, 0), devendo, total_devendo: devendo.reduce((s, o) => s + o.total, 0) };
    }

    // O mês em números (pelo relógio de Brasília), contado pela data da entrega, com o mês anterior pra comparar:
    // faturado, carros entregues, ticket médio e os 5 serviços (mão de obra) que mais saíram.
    function relatorio(escolhido) {
      const local = new Date(relogio().getTime() - 3 * 36e5);
      const atual = [local.getUTCFullYear(), local.getUTCMonth()];
      let [ano, mes] = atual;
      if (escolhido != null && escolhido !== "") {
        const m = /^(\d{4})-(\d{2})$/.exec(String(escolhido));
        if (!m || +m[2] < 1 || +m[2] > 12) throw new ErroOficina("Escolha o mês pelos botões de voltar e avançar.");
        [ano, mes] = [+m[1], +m[2] - 1];
        if (ano * 12 + mes > atual[0] * 12 + atual[1]) throw new ErroOficina("Esse mês ainda não chegou: o relatório vai até o mês de hoje.");
      }
      const chave = (a, m) => { const d = new Date(Date.UTC(a, m, 1)); return d.toISOString().slice(0, 7); };
      const inicio = (a, m) => new Date(Date.UTC(a, m, 1, 3)).toISOString();
      const doMes = (a, m) => {
        const ordens = db.all("SELECT id, mecanico FROM ordens WHERE status = 'entregue' AND atualizada_em >= ? AND atualizada_em < ?", [inicio(a, m), inicio(a, m + 1)]);
        const ids = ordens.map((l) => l.id);
        // A produção de cada mecânico: a mão de obra (só serviço; peça não entra) e os carros que ele fez.
        const producao = new Map();
        for (const o of ordens) {
          const nome = o.mecanico ? o.mecanico.trim() : null;
          const k = nome ? nome.toLocaleLowerCase("pt-BR") : "";
          const p = producao.get(k) || { nome, carros: 0, mao_de_obra: 0 };
          p.carros += 1;
          p.mao_de_obra += totais(o.id).servicos;
          producao.set(k, p);
        }
        const faturado = ids.reduce((s, id) => s + totais(id).total, 0);
        const servicos = new Map(), pecas = new Map();
        for (const id of ids)
          for (const i of db.all("SELECT tipo, descricao, qtd, valor_centavos FROM itens WHERE ordem_id = ?", [id])) {
            const grupo = i.tipo === "servico" ? servicos : pecas;
            const k = i.descricao.trim().toLocaleLowerCase("pt-BR");
            const s = grupo.get(k) || { descricao: i.descricao.trim(), vezes: 0, qtd: 0, total: 0 };
            s.vezes += 1;
            s.qtd += Number(i.qtd);
            s.total += Math.round(i.qtd * i.valor_centavos);
            grupo.set(k, s);
          }
        const nome = new Date(Date.UTC(a, m, 15)).toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });
        return { nome, carros: ids.length, faturado, ticket_medio: ids.length ? Math.round(faturado / ids.length) : 0,
          servicos: [...servicos.values()].sort((x, y) => y.vezes - x.vezes || y.total - x.total || x.descricao.localeCompare(y.descricao, "pt-BR")).slice(0, 5),
          // Peça conta pela quantidade que saiu (4 litros de óleo valem 4), não pelo número de OS.
          // Sem mecânico marcado vai por último, pra lembrar de marcar.
          por_mecanico: [...producao.values()].sort((x, y) => (x.nome == null) - (y.nome == null) || y.mao_de_obra - x.mao_de_obra || String(x.nome).localeCompare(String(y.nome), "pt-BR")),
          pecas: [...pecas.values()].sort((x, y) => y.qtd - x.qtd || y.total - x.total || x.descricao.localeCompare(y.descricao, "pt-BR")).slice(0, 5) };
      };
      return { mes: { chave: chave(ano, mes), ...doMes(ano, mes) }, anterior: { chave: chave(ano, mes - 1), ...doMes(ano, mes - 1) },
        proximo: ano * 12 + mes < atual[0] * 12 + atual[1] ? chave(ano, mes + 1) : null };
    }

    return { entregues, caixa, relatorio };
  }

  return { criar };
});
