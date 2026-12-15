// O banco do servidor: node:sqlite (embutido no Node 22), com a mesma interface que a demonstração usa no navegador.
const { DatabaseSync } = require("node:sqlite");

function abrirBanco(caminho = process.env.DB_PATH || "oficina.db") {
  const db = new DatabaseSync(caminho);
  db.exec("PRAGMA foreign_keys = ON");
  return {
    exec: (sql) => db.exec(sql),
    all: (sql, p = []) => db.prepare(sql).all(...p),
    get: (sql, p = []) => db.prepare(sql).get(...p),
    run: (sql, p = []) => ({ id: Number(db.prepare(sql).run(...p).lastInsertRowid) }),
    fechar: () => db.close(),
  };
}

module.exports = { abrirBanco };
