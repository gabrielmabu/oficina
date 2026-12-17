// Os dados de exemplo: um pátio de oficina num dia comum — o que o dono vê ao abrir a demonstração.
// Usa as mesmas regras da oficina (lib/oficina.js), que entrega aqui o banco, o relógio e as funções.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.OficinaExemplo = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  function semear({ db, relogio, abrir, adicionarItem, mudarStatus, registrarPagamento, registrarEntrada, cadastrarPeca, agendar, definirMecanico }) {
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
    definirMecanico(os4.id, "Marcos");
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
    definirMecanico(recente.id, "Toninho");
    adicionarItem(recente.id, { tipo: "peca", descricao: "Pneu 175/65 R14", qtd: 2, valor: "389,00" });
    adicionarItem(recente.id, { tipo: "servico", descricao: "Montagem, balanceamento e alinhamento", qtd: 1, valor: "120,00" });
    mudarStatus(recente.id, "pronto");
    registrarPagamento(recente.id, "pix");
    const anteontem = new Date(relogio().getTime() - 2 * 864e5).toISOString();
    db.run("UPDATE ordens SET criada_em = ?, atualizada_em = ?, pago_em = ? WHERE id = ?", [anteontem, anteontem, anteontem, recente.id]);
    // Um fiado de 12 dias atrás, pra a lista de quem está devendo, e um pago hoje no dinheiro, pra o caixa do dia.
    const fiado = abrir({ placa: "STU8D90", modelo: "Corolla 2.0 2018", nome: "Roberto Dias", telefone: "71966554433", km: 102400, queixa: "Troca da correia dentada" });
    definirMecanico(fiado.id, "Marcos");
    adicionarItem(fiado.id, { tipo: "peca", descricao: "Kit correia dentada", qtd: 1, valor: "290,00" });
    adicionarItem(fiado.id, { tipo: "servico", descricao: "Troca da correia", qtd: 1, valor: "190,00" });
    mudarStatus(fiado.id, "pronto");
    registrarPagamento(fiado.id, "fiado");
    const dias12 = new Date(relogio().getTime() - 12 * 864e5).toISOString();
    db.run("UPDATE ordens SET criada_em = ?, atualizada_em = ? WHERE id = ?", [dias12, dias12, fiado.id]);
    const hoje = abrir({ placa: "VWX2F34", modelo: "Ka 1.0 2017", nome: "Sônia Melo", telefone: "81955443322", km: 88000, queixa: "Farol queimado" });
    definirMecanico(hoje.id, "Toninho");
    adicionarItem(hoje.id, { tipo: "peca", descricao: "Lâmpada H4", qtd: 1, valor: "45,00" });
    adicionarItem(hoje.id, { tipo: "servico", descricao: "Troca da lâmpada", qtd: 1, valor: "50,00" });
    mudarStatus(hoje.id, "pronto");
    registrarPagamento(hoje.id, "dinheiro");
    // Um Uno que veio há 7 meses e não voltou: aparece na hora da revisão.
    const uno = abrir({ placa: "UVW7J89", modelo: "Uno 1.0 2015", nome: "Gustavo Reis", telefone: "31944443333", km: 72400, queixa: "Revisão dos 70 mil km" });
    adicionarItem(uno.id, { tipo: "servico", descricao: "Revisão completa", qtd: 1, valor: "260,00" });
    mudarStatus(uno.id, "pronto");
    registrarPagamento(uno.id, "pix");
    const meses7 = new Date(relogio().getTime() - 213 * 864e5).toISOString();
    db.run("UPDATE ordens SET criada_em = ?, atualizada_em = ?, pago_em = ? WHERE id = ?", [meses7, meses7, meses7, uno.id]);
    // Um Polo de motorista de aplicativo: 10 mil km em 2 meses, a última troca há 3 meses — já rodou uns 15 mil.
    for (const [diasAtras, km] of [[152, 30000], [91, 40000]]) {
      const v = abrir({ placa: "PQR5K67", modelo: "Polo 1.0 TSI 2022", nome: "Lúcia Andrade", telefone: "11955556666", km, queixa: "Troca de óleo e filtro" });
      adicionarItem(v.id, { tipo: "servico", descricao: "Troca de óleo e filtro", qtd: 1, valor: "180,00" });
      mudarStatus(v.id, "pronto");
      registrarPagamento(v.id, "pix");
      const quando = new Date(relogio().getTime() - diasAtras * 864e5).toISOString();
      db.run("UPDATE ordens SET criada_em = ?, atualizada_em = ?, pago_em = ? WHERE id = ?", [quando, quando, quando, v.id]);
    }
    // A agenda: um carro mais tarde hoje e dois amanhã.
    const dia = (n) => new Date(relogio().getTime() - 3 * 36e5 + n * 864e5).toISOString().slice(0, 10);
    agendar({ dia: dia(0), hora: "16:30", placa: "JKL3G21", modelo: "Corsa 1.4 2012", nome: "Paulo Nunes", telefone: "11955554444", servico: "Troca de óleo e filtro" });
    agendar({ dia: dia(1), hora: "08:00", placa: "RIO2A18", modelo: "Onix 1.0 2021", nome: "Mariana Souza", telefone: "21987654321", servico: "Revisão dos 50 mil km" });
    agendar({ dia: dia(1), hora: "10:30", placa: "MNO4H56", modelo: "Sandero 1.6 2016", nome: "Rita Campos", telefone: "", servico: "Barulho na suspensão dianteira" });
  }

  return { semear };
});
