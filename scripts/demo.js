// npm run demo: escreve em $DEMO_SAIDA (padrão: demo/) a Rampa inteira rodando no navegador, sem servidor —
// é o que o GitHub Pages publica em /app/.
const fs = require("node:fs");
const path = require("node:path");

const raiz = path.join(__dirname, "..");
const saida = path.resolve(process.env.DEMO_SAIDA || path.join(raiz, "demo"));
const sqljs = path.dirname(require.resolve("sql.js/dist/sql-wasm.js"));

fs.rmSync(saida, { recursive: true, force: true });
fs.mkdirSync(saida, { recursive: true });
for (const f of ["comum.js", "telas-dinheiro.js", "telas-agenda.js", "app.js", "aprovar.js", "icones.js", "ilustracoes.js", "estilo.css"]) fs.copyFileSync(path.join(raiz, "public", f), path.join(saida, f));
fs.copyFileSync(path.join(sqljs, "sql-wasm.wasm"), path.join(saida, "sql-wasm.wasm"));
const html = fs.readFileSync(path.join(raiz, "public", "index.html"), "utf8")
  .replace("<main", '<p class="faixa-demo">Demonstração: os dados são de exemplo e voltam ao começo quando a página recarrega.</p>\n  <main');
fs.writeFileSync(path.join(saida, "index.html"), html);
fs.writeFileSync(path.join(saida, "aprovar.html"), fs.readFileSync(path.join(raiz, "public", "aprovar.html"), "utf8")
  .replace("<main", '<p class="faixa-demo">Demonstração: o que você aprovar aqui volta ao começo quando a página recarrega.</p>\n  <main'));
fs.appendFileSync(path.join(saida, "estilo.css"), "\n.faixa-demo { margin: 0; padding: 8px 16px; background: #fff4d6; color: #5c4400; font-size: 14px; text-align: center; }\n");
fs.writeFileSync(path.join(saida, "api.js"), [
  fs.readFileSync(path.join(sqljs, "sql-wasm.js"), "utf8"),
  fs.readFileSync(path.join(raiz, "lib", "dinheiro.js"), "utf8"),
  fs.readFileSync(path.join(raiz, "lib", "exemplo.js"), "utf8"),
  fs.readFileSync(path.join(raiz, "lib", "agenda.js"), "utf8"),
  fs.readFileSync(path.join(raiz, "lib", "oficina.js"), "utf8"),
  fs.readFileSync(path.join(__dirname, "demo-api.js"), "utf8"),
].join("\n;\n"));
console.log("demonstração escrita em " + path.relative(process.cwd(), saida));
