// A ponte das telas com a oficina: aqui, pelo servidor. A demonstração do Pages troca este arquivo por um que
// atende tudo dentro do navegador, com as mesmas regras (lib/oficina.js).
(function () {
  async function chamar(metodo, url, corpo) {
    let r;
    try {
      r = await fetch(url, { method: metodo, headers: corpo ? { "Content-Type": "application/json" } : {}, body: corpo ? JSON.stringify(corpo) : undefined });
    } catch {
      throw new Error("Sem conexão com a oficina. Confira a internet e tente de novo.");
    }
    const dados = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(dados.erro || "Algo deu errado. Tente de novo.");
    return dados;
  }
  window.API = {
    listar: () => chamar("GET", "/api/os"),
    entregues: () => chamar("GET", "/api/os/entregues"),
    caixa: () => chamar("GET", "/api/caixa"),
    relatorio: (mes) => chamar("GET", "/api/relatorio" + (mes ? "?mes=" + encodeURIComponent(mes) : "")),
    abrir: (d) => chamar("POST", "/api/os", d),
    obter: (id) => chamar("GET", "/api/os/" + id),
    adicionarItem: (id, d) => chamar("POST", "/api/os/" + id + "/itens", d),
    removerItem: (id, item) => chamar("DELETE", "/api/os/" + id + "/itens/" + item),
    mudarStatus: (id, status) => chamar("POST", "/api/os/" + id + "/status", { status }),
    historico: (placa) => chamar("GET", "/api/veiculos/" + encodeURIComponent(placa) + "/historico"),
    agenda: () => chamar("GET", "/api/agenda"),
    lembretes: () => chamar("GET", "/api/agenda/lembretes"),
    agendar: (d) => chamar("POST", "/api/agenda", d),
    chegou: (id) => chamar("POST", "/api/agenda/" + id + "/chegou"),
    desmarcar: (id) => chamar("DELETE", "/api/agenda/" + id),
    estoque: () => chamar("GET", "/api/estoque"),
    cadastrarPeca: (d) => chamar("POST", "/api/estoque", d),
    ajustarEstoque: (id, delta) => chamar("POST", "/api/estoque/" + id + "/ajuste", { delta }),
    entrada: (id, d) => chamar("POST", "/api/os/" + id + "/entrada", d),
    mecanico: (id, nome) => chamar("POST", "/api/os/" + id + "/mecanico", { mecanico: nome }),
    mecanicos: () => chamar("GET", "/api/mecanicos"),
    porFoto: (id, imagem) => chamar("POST", "/api/os/" + id + "/fotos", { imagem }),
    tirarFoto: (id, foto) => chamar("DELETE", "/api/os/" + id + "/fotos/" + foto),
    pagar: (id, forma) => chamar("POST", "/api/os/" + id + "/pagamento", { forma }),
    verAprovacao: (codigo) => chamar("GET", "/api/aprovacao/" + encodeURIComponent(codigo)),
    aprovar: (codigo) => chamar("POST", "/api/aprovacao/" + encodeURIComponent(codigo)),
  };
})();
