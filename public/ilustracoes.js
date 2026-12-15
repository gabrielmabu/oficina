// Ilustrações da Rampa, desenhadas pra ela (SVG em linha, livres, sem rede): traço simples nas cores da marca —
// azul-marinho (#1f3a5f), laranja (#c2570c) e cinzas. Decorativas: o texto ao lado diz o que importa.
(function () {
  const A = "#1f3a5f", L = "#c2570c", C = "#d5dbe3", F = "#e8eef6";
  const DESENHOS = {
    // Um carro erguido no elevador da oficina.
    elevador: `<rect x="8" y="128" width="224" height="6" rx="3" fill="${C}"/>
      <rect x="40" y="40" width="10" height="90" rx="3" fill="${A}"/><rect x="190" y="40" width="10" height="90" rx="3" fill="${A}"/>
      <rect x="36" y="84" width="168" height="8" rx="4" fill="${A}"/>
      <path d="M62 80c0-6 4-10 10-11l14-2 16-17c3-3 7-5 11-5h34c5 0 9 2 12 6l12 15 18 3c6 1 10 6 10 12v3H62z" fill="${L}"/>
      <path d="M108 52h22v15h-34l9-11c1-2 2-4 3-4zm28 0h12c3 0 5 1 7 3l9 12h-28z" fill="${F}"/>
      <circle cx="92" cy="82" r="11" fill="${A}"/><circle cx="92" cy="82" r="4" fill="${F}"/>
      <circle cx="164" cy="82" r="11" fill="${A}"/><circle cx="164" cy="82" r="4" fill="${F}"/>`,
    // A prancheta da ordem de serviço, com o lápis.
    prancheta: `<rect x="8" y="128" width="224" height="6" rx="3" fill="${C}"/>
      <rect x="78" y="22" width="84" height="104" rx="8" fill="${F}" stroke="${A}" stroke-width="4"/>
      <rect x="100" y="14" width="40" height="16" rx="4" fill="${A}"/>
      <path d="M94 54h52M94 72h52M94 90h32" stroke="${A}" stroke-width="4" stroke-linecap="round"/>
      <path d="M150 112l34-34 8 8-34 34-11 3z" fill="${L}"/>`,
    // O orçamento aprovado: a folha com o check laranja.
    aprovado: `<rect x="8" y="128" width="224" height="6" rx="3" fill="${C}"/>
      <rect x="70" y="18" width="80" height="104" rx="8" fill="${F}" stroke="${A}" stroke-width="4"/>
      <path d="M86 44h48M86 60h48M86 76h28" stroke="${A}" stroke-width="4" stroke-linecap="round"/>
      <circle cx="152" cy="96" r="26" fill="${L}"/><path d="M140 96l9 9 16-17" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
  };
  // ilustracao("elevador", 120) → <svg> com largura 120 (proporção 240×140), decorativo.
  window.ilustracao = (nome, largura = 160) =>
    `<svg class="ilustracao ilustracao-${nome}" width="${largura}" height="${Math.round(largura * 140 / 240)}" viewBox="0 0 240 140" aria-hidden="true" focusable="false">${DESENHOS[nome]}</svg>`;
})();
