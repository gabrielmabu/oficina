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
  const chamar = (fn) => (...a) => pronto.then((o) => {
    try { return JSON.parse(JSON.stringify(fn(o, ...a))); }
    catch (e) { throw new Error(e instanceof Oficina.ErroOficina ? e.message : "Algo deu errado. Tente de novo."); }
  });
  window.API = {
    listar: chamar((o) => o.listar()),
    abrir: chamar((o, d) => o.abrir(d)),
    obter: chamar((o, id) => o.obter(id)),
    adicionarItem: chamar((o, id, d) => o.adicionarItem(id, d)),
    removerItem: chamar((o, id, item) => o.removerItem(id, item)),
    mudarStatus: chamar((o, id, s) => o.mudarStatus(id, s)),
  };
})();
