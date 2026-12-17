// A API da demonstração: as mesmas regras do servidor (lib/oficina.js), num SQLite em WebAssembly (sql.js) dentro
// do navegador, com os dados de exemplo. Nada sai do aparelho; recarregar a página volta tudo ao começo.
(function () {
  const pronto = initSqlJs({ locateFile: (f) => f }).then((SQL) => {
    const db = new SQL.Database();
    const banco = {
      exec: (sql) => db.exec(sql),
      all: (sql, p = []) => { const st = db.prepare(sql); st.bind(p); const r = []; while (st.step()) r.push(st.getAsObject()); st.free(); return r; },
      get: (sql, p = []) => banco.all(sql, p)[0],
      run: (sql, p = []) => { db.run(sql, p); return { id: db.exec("SELECT last_insert_rowid()")[0].values[0][0] }; },
    };
    const oficina = Oficina.criar(banco);
    oficina.semear();
    return oficina;
  });
  const comLinks = (os) => Oficina.enfeitar(os, new URL("aprovar.html?c=", location.href).href);
  const chamar = (fn) => (...a) => pronto.then((o) => {
    try { return JSON.parse(JSON.stringify(fn(o, ...a))); }
    catch (e) { throw new Error(e instanceof Oficina.ErroOficina ? e.message : "Algo deu errado. Tente de novo."); }
  });
  window.API = {
    listar: chamar((o) => o.listar()),
    entregues: chamar((o) => o.entregues(30)),
    agenda: chamar((o) => o.agenda()),
    lembretes: chamar((o) => o.lembretes()),
    agendar: chamar((o, d) => o.agendar(d)),
    chegou: chamar((o, id) => comLinks(o.chegou(id))),
    desmarcar: chamar((o, id) => o.desmarcar(id)),
    caixa: chamar((o) => o.caixa()),
    relatorio: chamar((o, mes) => o.relatorio(mes)),
    abrir: chamar((o, d) => o.abrir(d)),
    obter: chamar((o, id) => comLinks(o.obter(id))),
    adicionarItem: chamar((o, id, d) => comLinks(o.adicionarItem(id, d))),
    removerItem: chamar((o, id, item) => comLinks(o.removerItem(id, item))),
    mudarStatus: chamar((o, id, s) => comLinks(o.mudarStatus(id, s))),
    historico: chamar((o, p) => o.historico(p)),
    estoque: chamar((o) => o.listarEstoque()),
    cadastrarPeca: chamar((o, d) => o.cadastrarPeca(d)),
    ajustarEstoque: chamar((o, id, d) => o.ajustarEstoque(id, d)),
    pagar: chamar((o, id, f) => comLinks(o.registrarPagamento(id, f))),
    entrada: chamar((o, id, d) => comLinks(o.registrarEntrada(id, d))),
    mecanico: chamar((o, id, nome) => comLinks(o.definirMecanico(id, nome))),
    mecanicos: chamar((o) => o.mecanicos()),
    porFoto: chamar((o, id, img) => comLinks(o.adicionarFoto(id, img))),
    tirarFoto: chamar((o, id, f) => comLinks(o.removerFoto(id, f))),
    verAprovacao: chamar((o, c) => o.verAprovacao(c)),
    aprovar: chamar((o, c) => o.aprovar(c)),
  };
})();
