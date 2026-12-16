// As regras da oficina: ordem de serviço, orçamento e pátio. Roda igual no servidor (node:sqlite) e na demonstração
// do navegador (sql.js) — quem chama entrega um "banco" com exec(sql), all(sql, params), get(sql, params) e
// run(sql, params) → { id }. Nada aqui sabe de HTTP nem de tela.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.Oficina = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const STATUS = [
    { id: "orcamento", nome: "Em orçamento" },
    { id: "aguardando", nome: "Aguardando aprovação" },
    { id: "execucao", nome: "Em execução" },
    { id: "pronto", nome: "Pronto pra retirar" },
    { id: "entregue", nome: "Entregue" },
  ];
  const NOME_STATUS = Object.fromEntries(STATUS.map((s) => [s.id, s.nome]));
  const COMBUSTIVEL = { reserva: "Na reserva", "1/4": "1/4", "1/2": "Meio tanque", "3/4": "3/4", cheio: "Cheio" };
  const MAX_FOTOS = 8, MAX_FOTO = 900_000; // ~650 KB de imagem: a foto é reduzida no celular antes de subir
  const PAGAMENTOS = { dinheiro: "Dinheiro", pix: "Pix", cartao: "Cartão", fiado: "Fiado" };
  const TIPOS = { peca: "Peça", servico: "Mão de obra" };

  class ErroOficina extends Error {
    constructor(frase, status = 400) { super(frase); this.status = status; }
  }

  const ESQUEMA = `
    CREATE TABLE IF NOT EXISTS pecas (id INTEGER PRIMARY KEY, nome TEXT NOT NULL UNIQUE COLLATE NOCASE, quantidade REAL NOT NULL DEFAULT 0,
      minimo REAL NOT NULL DEFAULT 1, preco_centavos INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS clientes (id INTEGER PRIMARY KEY, nome TEXT NOT NULL, telefone TEXT NOT NULL DEFAULT '');
    CREATE TABLE IF NOT EXISTS veiculos (id INTEGER PRIMARY KEY, placa TEXT NOT NULL UNIQUE, modelo TEXT NOT NULL DEFAULT '',
      cliente_id INTEGER NOT NULL REFERENCES clientes(id));
    CREATE TABLE IF NOT EXISTS ordens (id INTEGER PRIMARY KEY, veiculo_id INTEGER NOT NULL REFERENCES veiculos(id),
      queixa TEXT NOT NULL, km INTEGER, status TEXT NOT NULL DEFAULT 'orcamento', criada_em TEXT NOT NULL, atualizada_em TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS itens (id INTEGER PRIMARY KEY, ordem_id INTEGER NOT NULL REFERENCES ordens(id),
      tipo TEXT NOT NULL, descricao TEXT NOT NULL, qtd REAL NOT NULL, valor_centavos INTEGER NOT NULL);
  `;

  const texto = (v, max) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, max);

  // Placa no padrão antigo (ABC1234) ou Mercosul (ABC1D23); aceita traço, espaço e minúscula.
  function normalizarPlaca(v) {
    const p = String(v || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    return /^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(p) ? p : null;
  }
  const mostrarPlaca = (p) => (/^[A-Z]{3}[0-9]{4}$/.test(p) ? p.slice(0, 3) + "-" + p.slice(3) : p);

  // "1.234,50", "120", "89,9" → centavos. Devolve null se não for um valor de dinheiro.
  function paraCentavos(v) {
    if (typeof v === "number") return Number.isFinite(v) && v >= 0 ? Math.round(v * 100) : null;
    let s = String(v || "").replace(/[R$\s]/g, "");
    if (!s) return null;
    if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
    if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
    return Math.round(Number(s) * 100);
  }
  // Código do link de aprovação: 20 letras e números sorteados (mais de 100 bits), impossível de adivinhar.
  function sortearCodigo() {
    const b = new Uint8Array(20);
    globalThis.crypto.getRandomValues(b);
    return Array.from(b, (x) => "abcdefghijklmnopqrstuvwxyz0123456789"[x % 36]).join("");
  }
  const reais = (c) => "R$ " + (c / 100).toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".");

  // O link do WhatsApp (wa.me, sem chave nem cadastro) com o orçamento pronto pra mandar. Telefone sem o 55 ganha o 55.
  function linkWhatsapp(telefone, texto) {
    const t = String(telefone || "").replace(/\D/g, "");
    if (t.length < 10) return null;
    return "https://wa.me/" + (t.length <= 11 ? "55" + t : t) + "?text=" + encodeURIComponent(texto);
  }
  // Os links da OS pra falar com o cliente. `base` é o endereço da página de aprovação até o "c=" (ex.:
  // https://oficina.exemplo/aprovar.html?c=); sem ela, o orçamento vai sem o link de aprovar.
  function enfeitar(os, base) {
    const podeMandar = os.itens.length > 0 && (os.status === "orcamento" || os.status === "aguardando");
    os.link_aprovacao = base && podeMandar ? base + os.codigo : null;
    os.whatsapp_orcamento = podeMandar ? linkWhatsapp(os.telefone, mensagemOrcamento(os, os.link_aprovacao)) : null;
    os.whatsapp_pronto = os.status === "pronto" ? linkWhatsapp(os.telefone, mensagemPronto(os)) : null;
    return os;
  }
  // A cobrança do fiado: gentil, com o valor e a data da entrega.
  function mensagemCobranca(o) {
    const primeiro = String(o.cliente || "").split(" ")[0];
    const data = new Date(o.entregue_em).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
    return [
      `Olá${primeiro ? ", " + primeiro : ""}! Tudo bem?`,
      `Passando pra lembrar do serviço no ${o.modelo || "seu veículo"} (placa ${o.placa_vista}), entregue em ${data}: *${reais(o.total)}* (OS ${o.id}).`,
      "Dá pra pagar no dinheiro, Pix ou cartão aqui na oficina. Obrigado!",
    ].join("\n");
  }
  function mensagemPronto(o) {
    const primeiro = String(o.cliente || "").split(" ")[0];
    return [
      `Olá${primeiro ? ", " + primeiro : ""}! O ${o.modelo || "seu veículo"} (placa ${o.placa_vista}) está pronto pra retirar. 🚗`,
      o.total ? `Valor do serviço (OS ${o.id}): *${reais(o.total)}*` : `OS ${o.id}`,
      "",
      "Te esperamos na oficina!",
    ].join("\n");
  }
  function mensagemOrcamento(o, linkAprovacao) {
    const qtd = (q) => (Number.isInteger(q) ? String(q) : String(q).replace(".", ","));
    const primeiro = String(o.cliente || "").split(" ")[0];
    return [
      `Olá${primeiro ? ", " + primeiro : ""}! Segue o orçamento do ${o.modelo || "seu veículo"} (placa ${o.placa_vista}), OS ${o.id}:`,
      "",
      ...o.itens.map((i) => `• ${i.descricao}: ${qtd(i.qtd)} × ${reais(i.valor_centavos)} = ${reais(i.subtotal)}`),
      "",
      `Peças: ${reais(o.pecas)}`,
      `Mão de obra: ${reais(o.servicos)}`,
      `*Total: ${reais(o.total)}*`,
      "",
      linkAprovacao ? `Pra aprovar, toque aqui: ${linkAprovacao}` : "Posso começar o serviço? É só responder esta mensagem.",
    ].join("\n");
  }

  function criar(db, relogio = () => new Date()) {
    db.exec(ESQUEMA);
    // Bancos de antes do link de aprovação ganham as colunas novas (e um código pra cada OS antiga).
    const colunas = db.all("PRAGMA table_info(ordens)", []).map((c) => c.name);
    if (!colunas.includes("codigo")) db.exec("ALTER TABLE ordens ADD COLUMN codigo TEXT");
    if (!colunas.includes("aprovada_em")) db.exec("ALTER TABLE ordens ADD COLUMN aprovada_em TEXT");
    for (const { id } of db.all("SELECT id FROM ordens WHERE codigo IS NULL", [])) db.run("UPDATE ordens SET codigo = ? WHERE id = ?", [sortearCodigo(), id]);
    db.exec("CREATE UNIQUE INDEX IF NOT EXISTS ordens_codigo ON ordens(codigo)");
    // A baixa do estoque: o item lembra de qual peça veio, e a OS lembra se a baixa já foi feita.
    if (!colunas.includes("pagamento")) db.exec("ALTER TABLE ordens ADD COLUMN pagamento TEXT");
    if (!colunas.includes("estoque_baixado")) db.exec("ALTER TABLE ordens ADD COLUMN estoque_baixado INTEGER NOT NULL DEFAULT 0");
    // O dia em que o dinheiro entrou (o fiado recebido depois entra no caixa do dia em que foi pago).
    if (!colunas.includes("pago_em")) {
      db.exec("ALTER TABLE ordens ADD COLUMN pago_em TEXT");
      db.exec("UPDATE ordens SET pago_em = atualizada_em WHERE pagamento IS NOT NULL AND pagamento <> 'fiado'");
    }
    // A entrada do veículo: combustível, o que ele já tinha de risco ou avaria, e as fotos de quando chegou.
    if (!colunas.includes("entrada_combustivel")) db.exec("ALTER TABLE ordens ADD COLUMN entrada_combustivel TEXT");
    if (!colunas.includes("entrada_avarias")) db.exec("ALTER TABLE ordens ADD COLUMN entrada_avarias TEXT");
    db.exec("CREATE TABLE IF NOT EXISTS fotos (id INTEGER PRIMARY KEY, ordem_id INTEGER NOT NULL REFERENCES ordens(id), imagem TEXT NOT NULL, criada_em TEXT NOT NULL)");
    if (!db.all("PRAGMA table_info(itens)", []).some((c) => c.name === "peca_id")) db.exec("ALTER TABLE itens ADD COLUMN peca_id INTEGER REFERENCES pecas(id)");
    const agora = () => relogio().toISOString();

    function totais(ordemId) {
      const r = db.get(
        `SELECT COALESCE(SUM(CASE WHEN tipo='peca' THEN ROUND(qtd*valor_centavos) END),0) AS pecas,
                COALESCE(SUM(CASE WHEN tipo='servico' THEN ROUND(qtd*valor_centavos) END),0) AS servicos
           FROM itens WHERE ordem_id = ?`, [ordemId]);
      const pecas = Number(r.pecas), servicos = Number(r.servicos);
      return { pecas, servicos, total: pecas + servicos };
    }

    function obter(id) {
      const o = db.get(
        `SELECT o.id, o.codigo, o.aprovada_em, o.estoque_baixado, o.pagamento, o.pago_em, o.entrada_combustivel, o.entrada_avarias, o.queixa, o.km, o.status, o.criada_em, o.atualizada_em, v.placa, v.modelo, c.nome AS cliente, c.telefone
           FROM ordens o JOIN veiculos v ON v.id = o.veiculo_id JOIN clientes c ON c.id = v.cliente_id WHERE o.id = ?`, [Number(id)]);
      if (!o) throw new ErroOficina("Não achei essa ordem de serviço. Ela pode ter sido apagada.", 404);
      const itens = db.all("SELECT id, tipo, descricao, qtd, valor_centavos, peca_id FROM itens WHERE ordem_id = ? ORDER BY id", [o.id])
        .map((i) => ({ ...i, peca_id: i.peca_id == null ? null : Number(i.peca_id), qtd: Number(i.qtd), valor_centavos: Number(i.valor_centavos), subtotal: Math.round(Number(i.qtd) * Number(i.valor_centavos)) }));
      const os = { ...o, km: o.km == null ? null : Number(o.km), placa_vista: mostrarPlaca(o.placa), status_nome: NOME_STATUS[o.status], itens, ...totais(o.id) };
      os.pagamento_nome = o.pagamento ? PAGAMENTOS[o.pagamento] : null;
      os.entrada = { combustivel: o.entrada_combustivel || null, combustivel_nome: o.entrada_combustivel ? COMBUSTIVEL[o.entrada_combustivel] : null, avarias: o.entrada_avarias || "" };
      delete os.entrada_combustivel; delete os.entrada_avarias;
      os.fotos = db.all("SELECT id, imagem FROM fotos WHERE ordem_id = ? ORDER BY id", [o.id]);
      return enfeitar(os, null);
    }

    function abrir(d = {}) {
      const placa = normalizarPlaca(d.placa);
      if (!placa) throw new ErroOficina("Confira a placa: são 3 letras e 4 números (ABC-1234) ou o padrão Mercosul (ABC1D23).");
      const nome = texto(d.nome, 80);
      if (!nome) throw new ErroOficina("Escreva o nome do cliente.");
      const queixa = texto(d.queixa, 500);
      if (!queixa) throw new ErroOficina("Escreva o que o cliente relatou sobre o veículo.");
      const telefone = String(d.telefone || "").replace(/[^\d]/g, "").slice(0, 13);
      if (telefone && telefone.length < 10) throw new ErroOficina("O telefone precisa do DDD e do número (ex.: 11 98765-4321).");
      const modelo = texto(d.modelo, 60);
      let km = null;
      if (d.km !== undefined && d.km !== null && String(d.km).trim() !== "") {
        km = Number(String(d.km).replace(/\D/g, ""));
        if (!Number.isFinite(km) || km > 2_000_000) throw new ErroOficina("A quilometragem precisa ser um número (ex.: 85000).");
      }
      let v = db.get("SELECT id, cliente_id FROM veiculos WHERE placa = ?", [placa]);
      let clienteId;
      if (v) {
        clienteId = v.cliente_id;
        db.run("UPDATE clientes SET nome = ?, telefone = CASE WHEN ? <> '' THEN ? ELSE telefone END WHERE id = ?", [nome, telefone, telefone, clienteId]);
        if (modelo) db.run("UPDATE veiculos SET modelo = ? WHERE id = ?", [modelo, v.id]);
      } else {
        clienteId = db.run("INSERT INTO clientes (nome, telefone) VALUES (?, ?)", [nome, telefone]).id;
        v = { id: db.run("INSERT INTO veiculos (placa, modelo, cliente_id) VALUES (?, ?, ?)", [placa, modelo, clienteId]).id };
      }
      const t = agora();
      const id = db.run("INSERT INTO ordens (veiculo_id, queixa, km, status, criada_em, atualizada_em, codigo) VALUES (?, ?, ?, 'orcamento', ?, ?, ?)", [v.id, queixa, km, t, t, sortearCodigo()]).id;
      return obter(id);
    }

    // Tudo que a oficina já fez neste carro, da OS mais nova pra mais antiga (as entregues também).
    function historico(placaDigitada) {
      const placa = normalizarPlaca(placaDigitada);
      if (!placa) throw new ErroOficina("Confira a placa: são 3 letras e 4 números (ABC-1234) ou o padrão Mercosul (ABC1D23).");
      const v = db.get("SELECT v.id, v.placa, v.modelo, c.nome AS cliente FROM veiculos v JOIN clientes c ON c.id = v.cliente_id WHERE v.placa = ?", [placa]);
      if (!v) throw new ErroOficina(`A placa ${mostrarPlaca(placa)} ainda não passou pela oficina.`, 404);
      const ordens = db.all("SELECT id FROM ordens WHERE veiculo_id = ? ORDER BY criada_em DESC, id DESC", [v.id]).map(({ id }) => {
        const o = obter(id);
        return { id: o.id, criada_em: o.criada_em, km: o.km, queixa: o.queixa, status: o.status, status_nome: o.status_nome, total: o.total,
          itens: o.itens.map((i) => ({ tipo: i.tipo, descricao: i.descricao, qtd: i.qtd })) };
      });
      return { placa: v.placa, placa_vista: mostrarPlaca(v.placa), modelo: v.modelo, cliente: v.cliente, ordens, gasto_total: ordens.reduce((s, o) => s + o.total, 0) };
    }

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
        const ids = db.all("SELECT id FROM ordens WHERE status = 'entregue' AND atualizada_em >= ? AND atualizada_em < ?", [inicio(a, m), inicio(a, m + 1)]).map((l) => l.id);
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
          pecas: [...pecas.values()].sort((x, y) => y.qtd - x.qtd || y.total - x.total || x.descricao.localeCompare(y.descricao, "pt-BR")).slice(0, 5) };
      };
      return { mes: { chave: chave(ano, mes), ...doMes(ano, mes) }, anterior: { chave: chave(ano, mes - 1), ...doMes(ano, mes - 1) },
        proximo: ano * 12 + mes < atual[0] * 12 + atual[1] ? chave(ano, mes + 1) : null };
    }

    function listar() {
      const linhas = db.all(
        `SELECT o.id, o.queixa, o.status, o.atualizada_em, v.placa, v.modelo, c.nome AS cliente
           FROM ordens o JOIN veiculos v ON v.id = o.veiculo_id JOIN clientes c ON c.id = v.cliente_id
          WHERE o.status <> 'entregue' ORDER BY o.atualizada_em DESC, o.id DESC`, []);
      const grupos = STATUS.filter((s) => s.id !== "entregue").map((s) => ({ ...s, ordens: [] }));
      for (const l of linhas) {
        const g = grupos.find((x) => x.id === l.status);
        if (g) g.ordens.push({ ...l, placa_vista: mostrarPlaca(l.placa), total: totais(l.id).total });
      }
      return { grupos, abertas: linhas.length };
    }

    // ---------- Estoque de peças ----------
    const peca = (p) => ({ ...p, quantidade: Number(p.quantidade), minimo: Number(p.minimo), preco_centavos: Number(p.preco_centavos), acabando: Number(p.quantidade) <= Number(p.minimo) });
    function listarEstoque() {
      const pecas = db.all("SELECT id, nome, quantidade, minimo, preco_centavos FROM pecas ORDER BY (quantidade <= minimo) DESC, nome COLLATE NOCASE", []).map(peca);
      return { pecas, acabando: pecas.filter((p) => p.acabando).length };
    }
    function numero(v, padrao) {
      if (v === undefined || v === null || String(v).trim() === "") return padrao;
      const n = Number(String(v).replace(",", "."));
      return Number.isFinite(n) ? n : NaN;
    }
    function cadastrarPeca(d = {}) {
      const nome = texto(d.nome, 80);
      if (!nome) throw new ErroOficina("Escreva o nome da peça (ex.: filtro de óleo).");
      const quantidade = numero(d.quantidade, 0), minimo = numero(d.minimo, 1);
      if (!(quantidade >= 0 && quantidade <= 99999)) throw new ErroOficina("A quantidade precisa ser um número de 0 pra cima.");
      if (!(minimo >= 0 && minimo <= 99999)) throw new ErroOficina("O mínimo precisa ser um número de 0 pra cima.");
      const preco = d.preco === undefined || String(d.preco).trim() === "" ? 0 : paraCentavos(d.preco);
      if (preco == null) throw new ErroOficina("Confira o preço: use só números, como 45,90.");
      if (db.get("SELECT id FROM pecas WHERE nome = ?", [nome])) throw new ErroOficina(`A peça "${nome}" já está no estoque. Ajuste a quantidade dela na lista.`);
      const id = db.run("INSERT INTO pecas (nome, quantidade, minimo, preco_centavos) VALUES (?, ?, ?, ?)", [nome, quantidade, minimo, preco]).id;
      return peca(db.get("SELECT id, nome, quantidade, minimo, preco_centavos FROM pecas WHERE id = ?", [id]));
    }
    function ajustarEstoque(id, delta) {
      const p = db.get("SELECT id, nome, quantidade, minimo, preco_centavos FROM pecas WHERE id = ?", [Number(id)]);
      if (!p) throw new ErroOficina("Não achei essa peça no estoque.", 404);
      const d = numero(delta, NaN);
      if (!Number.isFinite(d) || d === 0 || Math.abs(d) > 99999) throw new ErroOficina("Diga quanto entra ou sai do estoque (ex.: 1 ou -1).");
      if (Number(p.quantidade) + d < 0) throw new ErroOficina(`Não dá pra tirar ${Math.abs(d)}: só tem ${Number(p.quantidade)} de ${p.nome}.`);
      db.run("UPDATE pecas SET quantidade = quantidade + ? WHERE id = ?", [d, p.id]);
      return peca(db.get("SELECT id, nome, quantidade, minimo, preco_centavos FROM pecas WHERE id = ?", [p.id]));
    }

    // As etapas em que as peças já saíram da prateleira. Entrar nelas dá baixa; voltar pro orçamento devolve.
    const COM_BAIXA = new Set(["execucao", "pronto", "entregue"]);
    function moverEstoque(ordemId, sinal, soItem) {
      const itens = db.all("SELECT peca_id, qtd FROM itens WHERE ordem_id = ? AND peca_id IS NOT NULL" + (soItem ? " AND id = ?" : ""), soItem ? [ordemId, soItem] : [ordemId]);
      for (const i of itens) db.run("UPDATE pecas SET quantidade = quantidade + ? WHERE id = ?", [sinal * Number(i.qtd), i.peca_id]);
    }
    function acertarEstoque(o, novoStatus) {
      const deve = COM_BAIXA.has(novoStatus);
      if (deve && !Number(o.estoque_baixado)) { moverEstoque(o.id, -1); db.run("UPDATE ordens SET estoque_baixado = 1 WHERE id = ?", [o.id]); }
      if (!deve && Number(o.estoque_baixado)) { moverEstoque(o.id, 1); db.run("UPDATE ordens SET estoque_baixado = 0 WHERE id = ?", [o.id]); }
    }

    function adicionarItem(id, d = {}) {
      const o = obter(id);
      if (o.status === "entregue") throw new ErroOficina("Essa ordem já foi entregue: não dá mais pra mudar o orçamento.");
      const tipo = d.tipo === "servico" ? "servico" : d.tipo === "peca" ? "peca" : null;
      if (!tipo) throw new ErroOficina("Escolha se o item é peça ou mão de obra.");
      let pecaId = null;
      if (tipo === "peca" && d.peca_id != null && String(d.peca_id) !== "") {
        const p = db.get("SELECT id, nome, preco_centavos FROM pecas WHERE id = ?", [Number(d.peca_id)]);
        if (!p) throw new ErroOficina("Essa peça não está mais no estoque. Escolha outra ou ponha como peça avulsa.");
        pecaId = p.id;
        if (!texto(d.descricao, 120)) d = { ...d, descricao: p.nome };
        if ((d.valor == null || String(d.valor).trim() === "") && d.valor_centavos == null) d = { ...d, valor_centavos: Number(p.preco_centavos) };
      }
      const descricao = texto(d.descricao, 120);
      if (!descricao) throw new ErroOficina("Escreva a descrição do item (ex.: pastilha de freio dianteira).");
      const qtd = Number(String(d.qtd == null || d.qtd === "" ? "1" : d.qtd).replace(",", "."));
      if (!Number.isFinite(qtd) || qtd <= 0 || qtd > 999) throw new ErroOficina("A quantidade precisa ser maior que zero.");
      const valor = d.valor_centavos != null ? Number(d.valor_centavos) : paraCentavos(d.valor);
      if (!Number.isInteger(valor) || valor < 0 || valor > 100_000_000) throw new ErroOficina("Confira o valor: use só números, como 120,50.");
      const item = db.run("INSERT INTO itens (ordem_id, tipo, descricao, qtd, valor_centavos, peca_id) VALUES (?, ?, ?, ?, ?, ?)", [o.id, tipo, descricao, qtd, valor, pecaId]).id;
      if (pecaId && Number(o.estoque_baixado)) moverEstoque(o.id, -1, item);
      if (o.aprovada_em && (o.status === "orcamento" || o.status === "aguardando")) db.run("UPDATE ordens SET aprovada_em = NULL WHERE id = ?", [o.id]);
      db.run("UPDATE ordens SET atualizada_em = ? WHERE id = ?", [agora(), o.id]);
      return obter(o.id);
    }

    function removerItem(id, itemId) {
      const o = obter(id);
      if (o.status === "entregue") throw new ErroOficina("Essa ordem já foi entregue: não dá mais pra mudar o orçamento.");
      if (!o.itens.some((i) => i.id === Number(itemId))) throw new ErroOficina("Esse item já não está no orçamento.", 404);
      if (Number(o.estoque_baixado)) moverEstoque(o.id, 1, Number(itemId));
      db.run("DELETE FROM itens WHERE id = ? AND ordem_id = ?", [Number(itemId), o.id]);
      db.run("UPDATE ordens SET atualizada_em = ? WHERE id = ?", [agora(), o.id]);
      return obter(o.id);
    }

    // Entregar e receber: com o carro pronto, a forma de pagamento entrega a OS; entregue, ela só muda (o fiado
    // que depois foi pago). A data da entrega não muda quando só o pagamento muda.
    function registrarPagamento(id, forma) {
      const o = obter(id);
      if (!PAGAMENTOS[forma]) throw new ErroOficina("Escolha como o cliente pagou: dinheiro, Pix, cartão ou fiado.");
      if (o.status !== "pronto" && o.status !== "entregue") throw new ErroOficina("O pagamento se marca quando o carro está pronto pra retirar.");
      const t = agora();
      // Trocar uma forma paga por outra (corrigir Pix pra dinheiro) não muda o dia em que o dinheiro entrou.
      const pagoEm = forma === "fiado" ? null : o.pagamento && o.pagamento !== "fiado" ? o.pago_em : t;
      if (o.status === "pronto") {
        acertarEstoque(o, "entregue");
        db.run("UPDATE ordens SET status = 'entregue', pagamento = ?, pago_em = ?, atualizada_em = ? WHERE id = ?", [forma, pagoEm, t, o.id]);
      } else db.run("UPDATE ordens SET pagamento = ?, pago_em = ? WHERE id = ?", [forma, pagoEm, o.id]);
      return obter(o.id);
    }

    // A entrada do veículo (pra depois não ter discussão: "esse risco já estava aí"). Entregue, fica como está.
    function registrarEntrada(id, d = {}) {
      const o = obter(id);
      if (o.status === "entregue") throw new ErroOficina("Essa ordem já foi entregue: a entrada do veículo fica como está.");
      const combustivel = d.combustivel == null || d.combustivel === "" ? null : String(d.combustivel);
      if (combustivel && !COMBUSTIVEL[combustivel]) throw new ErroOficina("Escolha o combustível: reserva, 1/4, meio tanque, 3/4 ou cheio.");
      db.run("UPDATE ordens SET entrada_combustivel = ?, entrada_avarias = ? WHERE id = ?", [combustivel, texto(d.avarias, 500), o.id]);
      return obter(o.id);
    }
    function adicionarFoto(id, imagem) {
      const o = obter(id);
      if (o.status === "entregue") throw new ErroOficina("Essa ordem já foi entregue: não dá mais pra pôr foto.");
      const img = String(imagem || "");
      if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(img)) throw new ErroOficina("Essa foto não abriu. Tire de novo ou escolha outra da galeria.");
      if (img.length > MAX_FOTO) throw new ErroOficina("A foto ficou grande demais. Tire de novo, mais de perto.");
      if (o.fotos.length >= MAX_FOTOS) throw new ErroOficina(`Cada ordem guarda até ${MAX_FOTOS} fotos. Tire uma antes de pôr outra.`);
      db.run("INSERT INTO fotos (ordem_id, imagem, criada_em) VALUES (?, ?, ?)", [o.id, img, agora()]);
      return obter(o.id);
    }
    function removerFoto(id, fotoId) {
      const o = obter(id);
      if (o.status === "entregue") throw new ErroOficina("Essa ordem já foi entregue: as fotos ficam como estão.");
      if (!o.fotos.some((f) => f.id === Number(fotoId))) throw new ErroOficina("Essa foto já não está na ordem.", 404);
      db.run("DELETE FROM fotos WHERE id = ? AND ordem_id = ?", [Number(fotoId), o.id]);
      return obter(o.id);
    }

    function mudarStatus(id, status) {
      const o = obter(id);
      if (!NOME_STATUS[status]) throw new ErroOficina("Esse andamento não existe. Escolha um dos botões da ordem.");
      if ((status === "orcamento" || status === "aguardando") && o.aprovada_em) db.run("UPDATE ordens SET aprovada_em = NULL WHERE id = ?", [o.id]);
      if (status === "aguardando" && o.itens.length === 0) throw new ErroOficina("Ponha pelo menos um item no orçamento antes de mandar pra aprovação.");
      acertarEstoque(o, status);
      db.run("UPDATE ordens SET status = ?, atualizada_em = ? WHERE id = ?", [status, agora(), o.id]);
      return obter(o.id);
    }

    // A página do cliente: só o que ele precisa pra decidir — nada de telefone nem do nome inteiro.
    function porCodigo(codigo) {
      const c = /^[a-z0-9]{20}$/.test(String(codigo || "")) ? db.get("SELECT id FROM ordens WHERE codigo = ?", [codigo]) : null;
      if (!c) throw new ErroOficina("Não achei esse orçamento. Confira se o link chegou inteiro ou peça um novo à oficina.", 404);
      return obter(c.id);
    }
    function verAprovacao(codigo) {
      const o = porCodigo(codigo);
      return {
        cliente: String(o.cliente).split(" ")[0], modelo: o.modelo, placa_vista: o.placa_vista, os: o.id,
        itens: o.itens.map(({ tipo, descricao, qtd, valor_centavos, subtotal }) => ({ tipo, descricao, qtd, valor_centavos, subtotal })),
        pecas: o.pecas, servicos: o.servicos, total: o.total, aprovada_em: o.aprovada_em,
        pode_aprovar: !o.aprovada_em && o.itens.length > 0 && (o.status === "orcamento" || o.status === "aguardando"),
        status_nome: o.status_nome,
      };
    }
    function aprovar(codigo) {
      const o = porCodigo(codigo);
      if (o.aprovada_em) return verAprovacao(codigo);
      if (!o.itens.length) throw new ErroOficina("Esse orçamento ainda está vazio. A oficina vai mandar de novo quando estiver pronto.");
      if (o.status !== "orcamento" && o.status !== "aguardando") throw new ErroOficina("Esse orçamento não está mais esperando aprovação. Fale com a oficina.");
      const t = agora();
      acertarEstoque(o, "execucao");
      db.run("UPDATE ordens SET status = 'execucao', aprovada_em = ?, atualizada_em = ? WHERE id = ?", [t, t, o.id]);
      return verAprovacao(codigo);
    }

    // Dados de demonstração: um pátio de oficina num dia comum.
    function semear() {
      if (db.get("SELECT COUNT(*) AS n FROM ordens", []).n > 0) return;
      const os1 = abrir({ placa: "RIO2A18", modelo: "Onix 1.0 2021", nome: "Mariana Souza", telefone: "21987654321", km: 48210, queixa: "Barulho no freio dianteiro ao parar" });
      adicionarItem(os1.id, { tipo: "peca", descricao: "Pastilha de freio dianteira (jogo)", qtd: 1, valor: "189,90" });
      adicionarItem(os1.id, { tipo: "peca", descricao: "Fluido de freio DOT 4 500ml", qtd: 1, valor: "42,00" });
      adicionarItem(os1.id, { tipo: "servico", descricao: "Troca das pastilhas e sangria", qtd: 1, valor: "150,00" });
      mudarStatus(os1.id, "aguardando");
      db.run("UPDATE ordens SET codigo = ? WHERE id = ?", ["demo0000000000000001", os1.id]);
      const os2 = abrir({ placa: "BRA3E45", modelo: "HB20 1.6 2019", nome: "Carlos Pereira", telefone: "11912345678", km: 91500, queixa: "Revisão dos 90 mil km" });
      adicionarItem(os2.id, { tipo: "peca", descricao: "Óleo 5W30 sintético (litro)", qtd: 4, valor: "48,50" });
      adicionarItem(os2.id, { tipo: "peca", descricao: "Filtro de óleo", qtd: 1, valor: "35,00" });
      adicionarItem(os2.id, { tipo: "servico", descricao: "Revisão completa", qtd: 1, valor: "280,00" });
      mudarStatus(os2.id, "execucao");
      registrarEntrada(os2.id, { combustivel: "1/2", avarias: "Risco no para-choque traseiro e calota dianteira esquerda trincada" });
      abrir({ placa: "GHI-4521", modelo: "Gol 1.6 2014", nome: "Joana Lima", telefone: "31999887766", km: 152300, queixa: "Luz da injeção acesa e motor falhando" });
      const os4 = abrir({ placa: "KLM7B90", modelo: "Strada 1.4 2020", nome: "Pedro Alves", telefone: "41988776655", km: 67000, queixa: "Ar-condicionado sem gelar" });
      adicionarItem(os4.id, { tipo: "servico", descricao: "Higienização e carga de gás", qtd: 1, valor: "220,00" });
      mudarStatus(os4.id, "pronto");
      // Uma visita antiga do Onix, já entregue, pra o histórico da placa ter o que mostrar.
      const antiga = abrir({ placa: "RIO2A18", modelo: "Onix 1.0 2021", nome: "Mariana Souza", telefone: "21987654321", km: 38950, queixa: "Revisão dos 40 mil km" });
      adicionarItem(antiga.id, { tipo: "peca", descricao: "Óleo 5W30 sintético (litro)", qtd: 4, valor: "45,00" });
      adicionarItem(antiga.id, { tipo: "peca", descricao: "Filtro de óleo", qtd: 1, valor: "32,00" });
      adicionarItem(antiga.id, { tipo: "servico", descricao: "Revisão completa", qtd: 1, valor: "250,00" });
      mudarStatus(antiga.id, "entregue");
      const meses = new Date(relogio().getTime() - 180 * 864e5).toISOString();
      db.run("UPDATE ordens SET criada_em = ?, atualizada_em = ? WHERE id = ?", [meses, meses, antiga.id]);
      for (const [nome, quantidade, minimo, preco] of [["Pastilha de freio dianteira (jogo)", 3, 2, "189,90"], ["Filtro de óleo", 12, 4, "35,00"],
        ["Óleo 5W30 sintético (litro)", 2, 8, "48,50"], ["Fluido de freio DOT 4 500ml", 5, 2, "42,00"], ["Pneu 175/65 R14", 0, 2, "389,00"]])
        cadastrarPeca({ nome, quantidade, minimo, preco });
      // E uma entregue anteontem, pra a aba Entregues não começar vazia.
      const recente = abrir({ placa: "PQR5C67", modelo: "Argo 1.3 2022", nome: "Lúcia Ramos", telefone: "61977665544", km: 31200, queixa: "Troca de pneus dianteiros" });
      adicionarItem(recente.id, { tipo: "peca", descricao: "Pneu 175/65 R14", qtd: 2, valor: "389,00" });
      adicionarItem(recente.id, { tipo: "servico", descricao: "Montagem, balanceamento e alinhamento", qtd: 1, valor: "120,00" });
      mudarStatus(recente.id, "pronto");
      registrarPagamento(recente.id, "pix");
      const anteontem = new Date(relogio().getTime() - 2 * 864e5).toISOString();
      db.run("UPDATE ordens SET criada_em = ?, atualizada_em = ?, pago_em = ? WHERE id = ?", [anteontem, anteontem, anteontem, recente.id]);
      // Um fiado de 12 dias atrás, pra a lista de quem está devendo, e um pago hoje no dinheiro, pra o caixa do dia.
      const fiado = abrir({ placa: "STU8D90", modelo: "Corolla 2.0 2018", nome: "Roberto Dias", telefone: "71966554433", km: 102400, queixa: "Troca da correia dentada" });
      adicionarItem(fiado.id, { tipo: "peca", descricao: "Kit correia dentada", qtd: 1, valor: "290,00" });
      adicionarItem(fiado.id, { tipo: "servico", descricao: "Troca da correia", qtd: 1, valor: "190,00" });
      mudarStatus(fiado.id, "pronto");
      registrarPagamento(fiado.id, "fiado");
      const dias12 = new Date(relogio().getTime() - 12 * 864e5).toISOString();
      db.run("UPDATE ordens SET criada_em = ?, atualizada_em = ? WHERE id = ?", [dias12, dias12, fiado.id]);
      const hoje = abrir({ placa: "VWX2F34", modelo: "Ka 1.0 2017", nome: "Sônia Melo", telefone: "81955443322", km: 88000, queixa: "Farol queimado" });
      adicionarItem(hoje.id, { tipo: "peca", descricao: "Lâmpada H4", qtd: 1, valor: "45,00" });
      adicionarItem(hoje.id, { tipo: "servico", descricao: "Troca da lâmpada", qtd: 1, valor: "50,00" });
      mudarStatus(hoje.id, "pronto");
      registrarPagamento(hoje.id, "dinheiro");
    }

    return { abrir, listar, obter, adicionarItem, removerItem, mudarStatus, verAprovacao, aprovar, historico, entregues, caixa, relatorio, registrarPagamento, registrarEntrada, adicionarFoto, removerFoto, listarEstoque, cadastrarPeca, ajustarEstoque, semear };
  }

  return { criar, STATUS, TIPOS, PAGAMENTOS, ErroOficina, normalizarPlaca, mostrarPlaca, paraCentavos, reais, linkWhatsapp, mensagemOrcamento, mensagemPronto, mensagemCobranca, enfeitar };
});
