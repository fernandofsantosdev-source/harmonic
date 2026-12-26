// HARMONIC — capas geradas por código (SVG puro, sem DOM, sem dependência).
// Namespace no bundle Android: CP. Ordem: …jornal (JR) → capas (CP) →
// videoaulas (VA) → videoaulas-longas-a/b → app. Não depende de nenhum
// outro módulo: recebe o artigo/curso e devolve a string do SVG.
//
// Identidade da logo oficial: preto profundo, prata e laranja, cor
// chapada (sem gradiente, sem brilho decorativo). Cada artigo do Jornal
// tem um motivo desenhado pro tema dele — espelho na harmonia negativa,
// triângulo no trítono, ondas na série harmônica, círculo de quintas de
// verdade etc. A capa é decorativa (aria-hidden): quem lê o título é o
// texto do card, não a arte.

const escSvg = s => String(s ?? '').replace(/[&<>"]/g,
  c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Esquemas de cor chapada da identidade. fg = tinta principal sobre o fundo,
// a/b = acentos (laranja e prata em algum papel), suave = linha de pauta.
export const ESQUEMAS_CAPA = [
  { nome: 'preto',   bg: '#0b0b0c', fg: '#e8eaed', a: '#ff7a00', b: '#c9ccd1', suave: '#333538' },
  { nome: 'laranja', bg: '#ff7a00', fg: '#211004', a: '#141414', b: '#f2f3f5', suave: 'rgba(33,16,4,.28)' },
  { nome: 'prata',   bg: '#d7dade', fg: '#17181a', a: '#e85d00', b: '#2b2d30', suave: 'rgba(23,24,26,.24)' },
  { nome: 'grafite', bg: '#232527', fg: '#eceef0', a: '#ff7a00', b: '#c9ccd1', suave: '#3d4043' },
  { nome: 'ambar',   bg: '#ffb020', fg: '#241600', a: '#141414', b: '#3c4043', suave: 'rgba(36,22,0,.26)' },
  { nome: 'claro',   bg: '#eceef0', fg: '#17181a', a: '#e85d00', b: '#555b61', suave: 'rgba(23,24,26,.20)' },
];

export const COR_TEMA_JORNAL = {
  harmonia: '#ff7a00', teoria: '#c9ccd1', ouvido: '#ffb020',
  ritmo: '#9aa0a6', igreja: '#e85d00', historia: '#d7dade',
};

// ---------- primitivas de desenho (viewBox 400×250) ----------
const TXT = (x, y, s, tam, cor, peso = 800, ancora = 'middle', extra = '') =>
  `<text x="${x}" y="${y}" font-family="system-ui,-apple-system,'Segoe UI',Roboto,sans-serif" ` +
  `font-size="${tam}" font-weight="${peso}" fill="${cor}" text-anchor="${ancora}" ${extra}>${escSvg(s)}</text>`;
const pauta = (p, y0 = 62) => [0, 1, 2, 3, 4].map(i =>
  `<line x1="0" y1="${y0 + i * 22}" x2="400" y2="${y0 + i * 22}" stroke="${p.suave}" stroke-width="2"/>`).join('');
const nota = (x, y, cor, r = 13, haste = 46) =>
  `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.78}" fill="${cor}" transform="rotate(-18 ${x} ${y})"/>` +
  `<line x1="${x + r - 2}" y1="${y - 2}" x2="${x + r - 2}" y2="${y - haste}" stroke="${cor}" stroke-width="5" stroke-linecap="round"/>`;
const circulo = (x, y, r, cor, larg = 0) => larg
  ? `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${cor}" stroke-width="${larg}"/>`
  : `<circle cx="${x}" cy="${y}" r="${r}" fill="${cor}"/>`;
const seta = (x1, y1, x2, y2, cor, larg = 7) => {
  const ang = Math.atan2(y2 - y1, x2 - x1), cab = 17;
  const p1 = `${x2 - cab * Math.cos(ang - 0.42)},${y2 - cab * Math.sin(ang - 0.42)}`;
  const p2 = `${x2 - cab * Math.cos(ang + 0.42)},${y2 - cab * Math.sin(ang + 0.42)}`;
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${cor}" stroke-width="${larg}" stroke-linecap="round"/>` +
    `<polygon points="${x2},${y2} ${p1} ${p2}" fill="${cor}"/>`;
};
// Barrinhas de equalizador, o motivo da logo oficial.
const eq = (p, cx, cy, alturas, corA, corB, larg = 10, passo = 22) =>
  alturas.map((h, i) => {
    const x = cx + (i - (alturas.length - 1) / 2) * passo;
    return `<rect x="${x - larg / 2}" y="${cy - h / 2}" width="${larg}" height="${h}" rx="${larg / 2}" ` +
      `fill="${i < alturas.length / 2 ? corA : corB}"/>`;
  }).join('');
// Texto legível sobre qualquer cor chapada da identidade: fundo escuro
// (preto/petróleo) pede creme; laranja/âmbar/teal/creme pede tinta escura.
const corTextoAuto = cor => {
  const m = /^#([0-9a-f]{6})$/i.exec(cor || '');
  if (!m) return '#141414';
  const n = parseInt(m[1], 16);
  const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum < 0.32 ? '#f6f0e6' : '#141414';
};
const bloco = (x, y, larg, alt, cor, rotulo, corTexto, tam = 30) =>
  `<rect x="${x}" y="${y}" width="${larg}" height="${alt}" rx="10" fill="${cor}"/>` +
  TXT(x + larg / 2, y + alt / 2 + tam * 0.36, rotulo, tam, corTextoAuto(cor));
const onda = (y, amp, cor, larg = 6, fase = 0) => {
  let d = `M-10 ${y}`;
  for (let x = 0; x <= 410; x += 10)
    d += ` L${x} ${(y + amp * Math.sin((x + fase) / 34)).toFixed(1)}`;
  return `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${larg}" stroke-linecap="round"/>`;
};

// ---------- motivo de cada artigo (desenho ligado ao tema) ----------
const MOTIVOS = {
  // Espelho vertical: I–V–vi–IV de um lado, o reflexo menor do outro.
  'harmonia-negativa': p =>
    `<line x1="200" y1="18" x2="200" y2="196" stroke="${p.fg}" stroke-width="4" stroke-dasharray="10 8"/>` +
    bloco(28, 52, 66, 56, p.a, 'I', p.bg === '#0c0c0d' ? '#211004' : p.fg) +
    bloco(106, 118, 66, 56, p.a, 'V', p.bg === '#0c0c0d' ? '#211004' : p.fg) +
    bloco(228, 118, 66, 56, p.b, 'iv', corTextoAuto(p.b), 26) +
    bloco(306, 52, 66, 56, p.b, 'i', corTextoAuto(p.b)) +
    TXT(200, 34, 'ESPELHO', 15, p.fg, 800, 'middle', 'letter-spacing="4"'),
  // Escadinha de harmônicos 1–8 subindo, com ondas por baixo.
  'serie-harmonica': p =>
    onda(196, 12, p.b, 5) + onda(214, 8, p.a, 5, 60) +
    [0, 1, 2, 3, 4, 5, 6, 7].map(i => {
      const x = 52 + i * 43, y = 168 - i * 17;
      return circulo(x, y, 15 - i * 0.7, i % 2 ? p.b : p.a) +
        TXT(x, y + 5, String(i + 1), 14, corTextoAuto(i % 2 ? p.b : p.a));
    }).join('') + TXT(200, 40, '1 · 2 · 3 · 4 · 5 · 6 · 7 · 8', 17, p.fg, 700),
  // O V como mola/seta puxando pra casa (I).
  'por-que-o-v-resolve': p =>
    bloco(46, 78, 92, 84, p.a, 'V', '#211004', 52) +
    `<path d="M150 120 q14 -34 28 0 q14 34 28 0 q14 -34 28 0" fill="none" stroke="${p.fg}" stroke-width="7" stroke-linecap="round"/>` +
    seta(242, 120, 282, 120, p.fg) +
    bloco(292, 62, 92, 116, p.b, 'I', corTextoAuto(p.b), 58),
  // Triângulo dentro do círculo: a oitava dividida ao meio, 6 semitons.
  'tritono': p =>
    circulo(200, 112, 84, p.fg, 6) +
    `<line x1="200" y1="28" x2="200" y2="196" stroke="${p.suave}" stroke-width="3" stroke-dasharray="7 7"/>` +
    `<polygon points="200,44 272,168 128,168" fill="none" stroke="${p.a}" stroke-width="9" stroke-linejoin="round"/>` +
    nota(200, 58, p.b, 12, 34) + nota(200, 176, p.a, 12, 0) +
    TXT(200, 211, '6 SEMITONS', 17, p.fg, 800, 'middle', 'letter-spacing="3"'),
  // Teclado de piano com as 12 divisões iguais marcadas.
  'temperamento-igual': p => {
    let teclas = '';
    for (let i = 0; i < 12; i++) {
      const x = 34 + i * 28;
      teclas += `<rect x="${x}" y="66" width="25" height="116" rx="4" fill="${i % 2 ? p.b : p.fg}"/>` +
        TXT(x + 12.5, 204, String(i + 1), 13, p.fg, 700);
    }
    return teclas + TXT(200, 44, '12 PARTES IGUAIS', 19, p.a, 800, 'middle', 'letter-spacing="2"');
  },
  // Círculo de quintas de verdade: 12 tons em volta.
  'circulo-de-quintas': p => {
    const tons = ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F'];
    return circulo(200, 118, 82, p.suave, 3) + tons.map((t, i) => {
      const ang = -Math.PI / 2 + i * Math.PI / 6;
      const x = 200 + 82 * Math.cos(ang), y = 118 + 82 * Math.sin(ang);
      return circulo(x, y, 19, i === 0 ? p.a : i % 2 ? p.b : p.fg) +
        TXT(x, y + 6, t, t.length > 1 ? 14 : 17, corTextoAuto(i === 0 ? p.a : i % 2 ? p.b : p.fg));
    }).join('') + TXT(200, 126, '5ª', 30, p.fg);
  },
  // Sete colunas (modos), o centro aceso muda de lugar.
  'modos-gregos': p => {
    const nomes = ['JÔN', 'DÓR', 'FRÍ', 'LÍD', 'MIX', 'EÓL', 'LÓC'];
    return nomes.map((n, i) => {
      const x = 40 + i * 47, alt = 62 + [46, 30, 14, 52, 38, 22, 6][i];
      const cor = i === 1 ? p.a : i === 4 ? p.b : p.fg;
      return `<rect x="${x}" y="${186 - alt}" width="36" height="${alt}" rx="6" fill="${cor}" opacity="${i === 1 || i === 4 ? 1 : 0.45}"/>` +
        TXT(x + 18, 210, n, 13, p.fg, 700);
    }).join('') + TXT(200, 40, 'MESMAS NOTAS, OUTRO CENTRO', 17, p.fg, 800, 'middle', 'letter-spacing="1"');
  },
  // Placa V com a seta desviando do I pro vi.
  'cadencia-de-engano': p =>
    bloco(34, 84, 84, 76, p.a, 'V', '#211004', 46) +
    `<path d="M126 104 C190 92 226 84 286 66" fill="none" stroke="${p.suave}" stroke-width="6" stroke-dasharray="10 9"/>` +
    bloco(292, 34, 76, 62, p.fg, 'I', p.bg, 36) +
    `<path d="M126 140 C196 150 240 158 292 166" fill="none" stroke="${p.b}" stroke-width="8" stroke-linecap="round"/>` +
    bloco(292, 136, 76, 62, p.b, 'vi', corTextoAuto(p.b), 34),
  // Porta entreaberta: o iv menor entrando no campo maior.
  'emprestimo-modal': p =>
    bloco(30, 92, 76, 72, p.a, 'IV', '#211004', 34) +
    `<rect x="168" y="34" width="76" height="158" rx="6" fill="none" stroke="${p.fg}" stroke-width="7"/>` +
    `<polygon points="176,44 228,66 228,180 176,192" fill="${p.b}"/>` +
    circulo(216, 124, 6, corTextoAuto(p.b)) +
    bloco(282, 92, 88, 72, p.b, 'iv', corTextoAuto(p.b), 36) +
    TXT(200, 211, 'EMPRESTADO DO MENOR', 15, p.fg, 800, 'middle', 'letter-spacing="2"'),
  // Números grandes do sistema Nashville.
  'sistema-nashville': p =>
    [['6m', p.a], ['4', p.fg], ['1', p.b], ['5', p.a]].map(([n, cor], i) =>
      bloco(30 + i * 90, 70, 78, 96, cor, n, cor === p.fg ? p.bg : '#141414', 44)).join('') +
    TXT(200, 44, 'CIFRA SÓ COM NÚMEROS', 18, p.fg, 800, 'middle', 'letter-spacing="2"') +
    TXT(200, 206, 'vale pra qualquer tom', 17, p.fg, 600),
  // Degraus subindo, o último meio tom acima aceso.
  'subida-meio-tom': p =>
    [0, 1, 2, 3].map(i => {
      const x = 44 + i * 80, y = 176 - i * 34;
      return `<rect x="${x}" y="${y}" width="72" height="18" rx="5" fill="${i === 3 ? p.a : p.fg}" opacity="${i === 3 ? 1 : 0.5 + i * 0.16}"/>` +
        nota(x + 36, y - 18, i === 3 ? p.b : p.fg, 12, 36);
    }).join('') + TXT(200, 40, '+ MEIO TOM', 24, p.a, 800, 'middle', 'letter-spacing="3"'),
  // Nota sozinha × progressão com funções.
  'ouvido-absoluto-relativo': p =>
    nota(92, 128, p.a, 26, 74) + TXT(92, 210, 'uma nota', 16, p.fg, 700) +
    `<line x1="176" y1="34" x2="176" y2="196" stroke="${p.suave}" stroke-width="3"/>` +
    [['I', p.b], ['IV', p.fg], ['V', p.a], ['I', p.b]].map(([n, cor], i) =>
      bloco(196 + (i % 2) * 92, 52 + Math.floor(i / 2) * 76, 80, 62, cor, n,
        cor === p.fg ? p.bg : '#141414', 30)).join('') +
    TXT(288, 210, 'a função', 16, p.fg, 700),
  // Tríade com a terça descendo meio tom (sol meio coberto).
  'menor-triste': p =>
    circulo(112, 92, 52, p.a) +
    `<path d="M60 92 a52 52 0 0 1 104 0 z" fill="${p.b}"/>` +
    nota(238, 158, p.fg, 15, 44) + nota(292, 122, p.b, 15, 44) + nota(346, 88, p.a, 15, 44) +
    seta(292, 84, 292, 104, p.fg, 6) +
    TXT(292, 210, 'a terça desce', 17, p.fg, 700),
  // Pilha de notas, o baixo destacado trocando de lugar.
  'baixo-e-inversao': p =>
    [0, 1, 2].map(i => nota(128 + i * 62, 84 - i * 6, p.fg, 16, 40)).join('') +
    `<rect x="52" y="150" width="296" height="14" rx="7" fill="${p.suave}"/>` +
    nota(128, 142, p.a, 20, 0) + nota(252, 142, p.b, 20, 0) +
    TXT(128, 196, 'baixo em Dó', 16, p.a, 800) + TXT(252, 196, 'baixo em Mi', 16, p.b, 800) +
    TXT(200, 42, 'C  ×  C/E', 28, p.fg),
  // Curva deslizando entre a terça menor e a maior.
  'blue-note': p =>
    `<line x1="36" y1="76" x2="364" y2="76" stroke="${p.b}" stroke-width="5" stroke-dasharray="12 9"/>` +
    `<line x1="36" y1="168" x2="364" y2="168" stroke="${p.a}" stroke-width="5" stroke-dasharray="12 9"/>` +
    TXT(364, 62, 'terça maior', 15, p.b, 700, 'end') + TXT(364, 196, 'terça menor', 15, p.a, 700, 'end') +
    `<path d="M52 168 C150 168 210 76 330 76" fill="none" stroke="${p.fg}" stroke-width="9" stroke-linecap="round"/>` +
    nota(196, 116, p.fg, 17, 44),
  // Pares de notas desiguais: longa–curta, longa–curta.
  'swing': p =>
    [0, 1, 2].map(i => {
      const x = 66 + i * 116;
      return nota(x, 128, p.a, 17, 58) + nota(x + 58, 128, p.b, 12, 58) +
        `<path d="M${x} 196 q29 22 58 0" fill="none" stroke="${p.fg}" stroke-width="5"/>`;
    }).join('') + TXT(200, 52, 'LONGA – curta · LONGA – curta', 19, p.fg, 800, 'middle', 'letter-spacing="1"'),
  // Seis pontos em dois grupos de três, com arcos de balanço.
  'seis-por-oito': p =>
    [0, 1].map(g => {
      const x0 = 62 + g * 168;
      return `<path d="M${x0 - 26} 84 q58 -52 116 0" fill="none" stroke="${g ? p.b : p.a}" stroke-width="7" stroke-linecap="round"/>` +
        [0, 1, 2].map(i => circulo(x0 + i * 58, 128, i === 0 ? 21 : 15, g ? p.b : p.a)).join('') +
        TXT(x0 + 58, 196, '1 · 2 · 3', 19, p.fg, 800);
    }).join('') + TXT(200, 42, '6/8 — DOIS PULSOS DE TRÊS', 19, p.fg, 800, 'middle', 'letter-spacing="1"'),
  // Braço do violão com o capotraste apertando as cordas.
  'capotraste': p => {
    let cordas = '', casas = '';
    for (let i = 0; i < 6; i++)
      cordas += `<line x1="30" y1="${72 + i * 20}" x2="370" y2="${72 + i * 20}" stroke="${p.fg}" stroke-width="3" opacity="0.75"/>`;
    for (let i = 0; i < 5; i++)
      casas += `<line x1="${86 + i * 64}" y1="58" x2="${86 + i * 64}" y2="186" stroke="${p.suave}" stroke-width="6"/>`;
    return casas + cordas +
      `<rect x="196" y="46" width="30" height="152" rx="12" fill="${p.a}"/>` +
      circulo(211, 122, 9, '#211004') +
      TXT(118, 211, 'forma de Sol', 17, p.fg, 700) + TXT(300, 211, 'soa Lá', 17, p.b, 800);
  },
  // Faixa da voz com a melodia morando no teto.
  'voz-e-tessitura': p =>
    `<rect x="44" y="56" width="312" height="118" rx="12" fill="${p.b}" opacity="0.32"/>` +
    `<rect x="44" y="56" width="312" height="34" rx="12" fill="${p.a}"/>` +
    `<path d="M60 150 L130 138 L196 146 L262 84 L340 74" fill="none" stroke="${p.fg}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>` +
    [60, 130, 196, 262, 340].map((x, i) => circulo(x, [150, 138, 146, 84, 74][i], 10, p.fg)).join('') +
    TXT(200, 79, 'O TETO DA VOZ', 16, corTextoAuto(p.a), 800, 'middle', 'letter-spacing="2"') +
    TXT(200, 212, 'tessitura: onde a voz mora', 17, p.fg, 700),
  // Baixo parado embaixo, acordes passeando em cima.
  'pedal-point': p =>
    [['C', p.fg], ['Dm', p.b], ['G', p.a], ['C', p.fg]].map(([n, cor], i) =>
      bloco(36 + i * 86, 48, 76, 62, cor, n, cor === p.fg ? p.bg : '#141414', 28)).join('') +
    seta(70, 140, 330, 140, p.suave, 5) +
    `<rect x="36" y="172" width="328" height="26" rx="13" fill="${p.a}"/>` +
    TXT(200, 191, 'BAIXO PARADO EM DÓ', 16, '#211004', 800, 'middle', 'letter-spacing="2"'),
  // Quatro notas em loop, seta circular.
  'ostinato': p =>
    `<path d="M200 30 a84 84 0 1 1 -59 25" fill="none" stroke="${p.fg}" stroke-width="7" stroke-linecap="round"/>` +
    `<polygon points="128,38 156,66 112,74" fill="${p.fg}"/>` +
    [[200, 44, p.a], [272, 116, p.b], [200, 188, p.a], [128, 116, p.b]]
      .map(([x, y, cor]) => nota(x, y, cor, 16, 40)).join('') +
    TXT(200, 124, 'loop', 22, p.fg, 800),
  // Duas frases: uma sobe e fica no ar, outra desce e pousa.
  'pergunta-resposta': p =>
    `<path d="M44 158 C104 158 128 84 172 72" fill="none" stroke="${p.a}" stroke-width="8" stroke-linecap="round"/>` +
    nota(178, 70, p.a, 15, 42) + TXT(104, 202, 'pergunta', 17, p.a, 800) +
    `<path d="M228 72 C272 84 296 158 340 158" fill="none" stroke="${p.b}" stroke-width="8" stroke-linecap="round"/>` +
    nota(348, 158, p.b, 15, 42) + TXT(292, 202, 'resposta', 17, p.b, 800),
  // Mesma nota, duas ondas: pura × cheia de harmônicos.
  'timbre-harmonicos': p =>
    onda(84, 26, p.b, 7) + TXT(36, 44, 'pura', 16, p.b, 800, 'start') +
    `<path d="M-10 176 ${Array.from({ length: 21 }, (_, i) =>
      `L${i * 21} ${176 + (i % 2 ? -30 : 30)}`).join(' ')}" fill="none" stroke="${p.a}" stroke-width="7" stroke-linejoin="round"/>` +
    TXT(36, 136, 'com harmônicos', 16, p.a, 800, 'start'),
  // Diapasão e o número 440 gigante.
  'a440': p =>
    `<path d="M96 40 v74 a26 26 0 0 0 52 0 V40" fill="none" stroke="${p.a}" stroke-width="13" stroke-linecap="round"/>` +
    `<line x1="122" y1="140" x2="122" y2="196" stroke="${p.a}" stroke-width="13" stroke-linecap="round"/>` +
    eq(p, 122, 108, [26, 44, 26], p.b, p.b, 7, 20) +
    TXT(268, 150, '440', 92, p.fg) + TXT(268, 192, 'Hz · o Lá de referência', 17, p.fg, 700),
  // Ciclo vi–IV–I–V girando (o refrão que gruda).
  'refrao-que-gruda': p =>
    circulo(200, 116, 78, p.suave, 4) +
    [['vi', 200, 40, p.a], ['IV', 276, 116, p.b], ['I', 200, 192, p.a], ['V', 124, 116, p.b]]
      .map(([n, x, y, cor]) => circulo(x, y, 30, cor) + TXT(x, y + 10, n, 26, corTextoAuto(cor))).join('') +
    `<path d="M248 58 a78 78 0 0 1 30 34" fill="none" stroke="${p.fg}" stroke-width="7" stroke-linecap="round"/>` +
    `<polygon points="286,102 262,84 292,76" fill="${p.fg}"/>` +
    TXT(200, 124, 'gira', 20, p.fg, 800),
  // Arco de igreja com IV → I, o amém.
  'cadencia-plagal-amem': p =>
    `<path d="M110 204 V108 a90 90 0 0 1 180 0 V204" fill="none" stroke="${p.fg}" stroke-width="10"/>` +
    `<line x1="200" y1="18" x2="200" y2="52" stroke="${p.a}" stroke-width="9" stroke-linecap="round"/>` +
    `<line x1="184" y1="34" x2="216" y2="34" stroke="${p.a}" stroke-width="9" stroke-linecap="round"/>` +
    bloco(128, 128, 62, 54, p.a, 'IV', '#211004', 28) +
    seta(196, 155, 214, 155, p.fg, 6) +
    bloco(220, 128, 52, 54, p.b, 'I', corTextoAuto(p.b), 30) +
    TXT(200, 213, 'A M É M', 15, p.fg, 800, 'middle', 'letter-spacing="6"'),
};

// Rótulo curto de capa (a manchete visual de cada artigo).
const ROTULOS = {
  'harmonia-negativa': 'I–V–vi–IV no espelho', 'serie-harmonica': 'uma nota, um acorde escondido',
  'por-que-o-v-resolve': 'a mola do dominante', 'tritono': 'o diabo na música',
  'temperamento-igual': 'desafinado de propósito', 'circulo-de-quintas': 'o mapa dos tons',
  'modos-gregos': 'sem decoreba', 'cadencia-de-engano': 'promete casa, entrega emoção',
  'emprestimo-modal': 'o iv que faz chorar', 'sistema-nashville': '1 · 4 · 5 · 6m',
  'subida-meio-tom': 'o truque do refrão final', 'ouvido-absoluto-relativo': 'nome × significado',
  'menor-triste': 'não é bem assim', 'baixo-e-inversao': 'o baixo manda',
  'blue-note': 'entre a tristeza e a alegria', 'swing': 'mancando de propósito',
  'seis-por-oito': 'a balada que balança', 'capotraste': 'a forma é a mesma',
  'voz-e-tessitura': 'o tom certo é o da voz', 'pedal-point': 'o baixo que não anda',
  'ostinato': 'repetição que vira groove', 'pergunta-resposta': 'a melodia conversa',
  'timbre-harmonicos': 'mesma nota, outra cor', 'a440': 'quem decidiu a altura?',
  'refrao-que-gruda': 'engenharia de memória', 'cadencia-plagal-amem': 'a cadência do amém',
};

const hashId = id => [...String(id)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/**
 * Capa do artigo: SVG 400×250 com motivo próprio do tema, esquema de cor
 * chapada da identidade (rotaciona por artigo, estável) e rótulo de capa.
 * Artigo desconhecido cai num motivo genérico de equalizador.
 */
export function capaArtigoSVG(artigo) {
  const id = artigo?.id || '';
  const p = ESQUEMAS_CAPA[hashId(id) % ESQUEMAS_CAPA.length];
  const motivo = MOTIVOS[id] ? MOTIVOS[id](p)
    : eq(p, 200, 116, [40, 78, 118, 150, 118, 78, 40], p.a, p.b, 16, 34);
  const rotulo = ROTULOS[id] || '';
  return `<svg viewBox="0 0 400 250" role="img" aria-hidden="true" focusable="false" ` +
    `xmlns="http://www.w3.org/2000/svg" data-capa="${escSvg(id)}">` +
    `<rect width="400" height="250" fill="${p.bg}"/>${pauta(p)}${motivo}` +
    (rotulo ? `<rect x="0" y="216" width="400" height="34" fill="${p.fg}"/>` +
      TXT(18, 239, rotulo.toUpperCase(), 15, p.bg, 800, 'start', 'letter-spacing="1.5"') : '') +
    `</svg>`;
}

// ---------- capas de curso ----------
// Motivo por curso: forma simples e reconhecível sobre fundo escuro com a
// cor do curso chapada em bloco. `curso` = { id, ico, accent, titulo }.
const MOTIVOS_CURSO = {
  'fundamentos': (p, c) => circulo(200, 112, 66, c, 10) + nota(200, 126, p.fg, 22, 62),
  'graus': (p, c) => [1, 2, 3, 4, 5, 6, 7].map(i =>
    bloco(30 + (i - 1) * 50, 150 - i * 13, 42, 44 + i * 13, i % 2 ? c : p.fg,
      ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii'][i - 1], i % 2 ? '#141414' : p.bg, i === 7 ? 15 : 19)).join(''),
  'funcoes-cadencias': (p, c) =>
    bloco(36, 84, 96, 76, c, 'T', '#141414', 46) + seta(140, 122, 172, 122, p.fg) +
    bloco(182, 84, 96, 76, p.fg, 'S', p.bg, 46) + seta(286, 122, 318, 122, p.fg) +
    bloco(326, 84, 60, 76, c, 'D', '#141414', 40),
  'campo-menor': (p, c) =>
    circulo(150, 104, 58, c) + `<path d="M92 104 a58 58 0 0 1 116 0 z" fill="${p.bg}"/>` +
    nota(268, 150, p.fg, 18, 52) + nota(322, 112, c, 18, 52),
  'ritmo': (p, c) => [0, 1, 2, 3].map(i =>
    circulo(84 + i * 78, 118, i === 0 ? 30 : 21, i === 0 ? c : p.fg)).join('') +
    TXT(200, 196, '1 · 2 · 3 · 4', 20, p.fg, 800),
  'melodia-ditado': (p, c) =>
    `<path d="M44 160 L124 96 L196 132 L268 66 L348 104" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>` +
    [[44, 160], [124, 96], [196, 132], [268, 66], [348, 104]]
      .map(([x, y]) => circulo(x, y, 12, p.fg)).join(''),
  'assembleiano': (p, c) =>
    `<path d="M128 200 V112 a72 72 0 0 1 144 0 V200" fill="none" stroke="${p.fg}" stroke-width="9"/>` +
    `<line x1="200" y1="26" x2="200" y2="56" stroke="${c}" stroke-width="8" stroke-linecap="round"/>` +
    `<line x1="186" y1="40" x2="214" y2="40" stroke="${c}" stroke-width="8" stroke-linecap="round"/>` +
    nota(200, 156, c, 20, 54),
  'leitura-partitura': (p, c) => pauta(p, 70) +
    `<text x="52" y="168" font-size="96" fill="${c}" font-family="serif">𝄞</text>` +
    nota(212, 128, p.fg, 15, 48) + nota(276, 106, c, 15, 48) + nota(338, 84, p.fg, 15, 48),
  'intervalos-escalas': (p, c) => [0, 1, 2, 3, 4, 5, 6, 7].map(i =>
    nota(52 + i * 43, 176 - i * 16, i % 2 ? c : p.fg, 13, 40)).join(''),
  'harmonia-avancada': (p, c) =>
    bloco(40, 84, 92, 76, p.fg, 'V/V', p.bg, 34) + seta(140, 122, 178, 122, c, 8) +
    bloco(188, 84, 92, 76, c, 'V', '#141414', 44) + seta(288, 122, 320, 122, p.fg) +
    bloco(328, 84, 56, 76, p.fg, 'I', p.bg, 38),
  'acordes-campo': (p, c) => [0, 1, 2, 3, 4, 5, 6].map(i =>
    bloco(28 + i * 50, 88, 42, 72, i % 2 ? p.fg : c,
      ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii'][i], i % 2 ? p.bg : '#141414', i === 6 ? 14 : 18)).join(''),
  'cifras-culto': (p, c) =>
    [['G', c], ['C', p.fg], ['D', c], ['Em', p.fg]].map(([n, cor], i) =>
      bloco(34 + i * 88, 76, 76, 84, cor, n, cor === p.fg ? p.bg : '#141414', 36)).join(''),
};

export function capaCursoSVG(curso) {
  const p = ESQUEMAS_CAPA[0]; // fundo preto da logo; a cor do curso entra chapada
  const cor = /^#[0-9a-f]{6}$/i.test(curso?.accent || '') ? curso.accent : '#ff7a00';
  const motivo = MOTIVOS_CURSO[curso?.id]
    ? MOTIVOS_CURSO[curso.id](p, cor)
    : eq(p, 200, 118, [44, 84, 124, 156, 124, 84, 44], cor, p.b, 16, 34);
  return `<svg viewBox="0 0 400 250" role="img" aria-hidden="true" focusable="false" ` +
    `xmlns="http://www.w3.org/2000/svg" data-capa-curso="${escSvg(curso?.id || '')}">` +
    `<rect width="400" height="250" fill="${p.bg}"/>${pauta(p)}${motivo}` +
    `<rect x="0" y="216" width="400" height="34" fill="${cor}"/>` +
    TXT(18, 239, String(curso?.nivel || 'CURSO').toUpperCase(), 15, '#141414', 800, 'start', 'letter-spacing="2"') +
    `</svg>`;
}


// ---------- capas de vídeo (thumbnail 16:9 estilo YouTube) ----------
// Tom em versão compacta desenhada aqui (capas não depende de videoaulas):
// cabeça laranja com equalizador, fraque, gravata prata e batuta.
const tomCapa = (x, y, escala = 1) => `<g transform="translate(${x} ${y}) scale(${escala})">` +
  `<path d="M-52 118 h104 l12 92 h-128 z" fill="#141416"/>` +
  `<path d="M-18 118 h36 l-18 52 z" fill="#f2f3f5"/>` +
  `<path d="M48 132 L96 88" stroke="#141416" stroke-width="22" stroke-linecap="round"/>` +
  `<line x1="96" y1="88" x2="138" y2="18" stroke="#d8dade" stroke-width="6" stroke-linecap="round"/>` +
  `<circle cx="98" cy="86" r="13" fill="#f2f3f5"/>` +
  `<circle cx="0" cy="34" r="74" fill="#ff7a1a"/>` +
  `<ellipse cx="-30" cy="-4" rx="30" ry="14" fill="#ffa04d" opacity="0.8" transform="rotate(-24 -30 -4)"/>` +
  `<ellipse cx="-26" cy="24" rx="8" ry="11" fill="#211004"/><ellipse cx="26" cy="24" rx="8" ry="11" fill="#211004"/>` +
  `<circle cx="-23" cy="19" r="3" fill="#fff"/><circle cx="29" cy="19" r="3" fill="#fff"/>` +
  `<path d="M-14 48 q14 10 28 0" fill="none" stroke="#211004" stroke-width="6" stroke-linecap="round"/>` +
  [16, 28, 40, 48, 40, 28, 16].map((h, i) =>
    `<rect x="${-45 + i * 15}" y="${96 - h}" width="9" height="${h}" rx="4.5" fill="#ffe9c9"/>`).join('') +
  `<g fill="#c9ccd1"><path d="M0 126 L-34 112 v28 z"/><path d="M0 126 L34 112 v28 z"/>` +
  `<rect x="-9" y="116" width="18" height="20" rx="5" fill="#8a8f98"/></g></g>`;

const tecladoCapa = (p, x, y, larg, acesas = [0, 2, 4]) => {
  const n = 10, tw = larg / n; let s = '';
  for (let i = 0; i < n; i++)
    s += `<rect x="${x + i * tw}" y="${y}" width="${tw - 3}" height="86" rx="5" fill="${acesas.includes(i) ? p.a : '#e8eaed'}"/>`;
  [0, 1, 3, 4, 5, 7, 8].forEach(i =>
    s += `<rect x="${x + (i + 1) * tw - tw * 0.28}" y="${y}" width="${tw * 0.56}" height="52" rx="4" fill="#141416"/>`);
  return s;
};
const blocosGraus = (p, rotulos, x, y, tam = 74) => rotulos.map((r, i) => {
  const cor = i % 2 ? p.b : p.a;
  return bloco(x + i * (tam + 12), y, tam, tam, cor, r, corTextoAuto(cor), r.length > 2 ? 30 : 38);
}).join('');

// Gancho curto + motivo de cada videoaula. Título grande na capa, como
// thumbnail: 2–3 linhas curtas, nunca o título inteiro da lista.
const CAPAS_VIDEO = {
  'o-que-e-grau': { linhas: ['O QUE É', 'GRAU?'], motivo: p => blocosGraus(p, ['I', 'ii', 'iii', 'IV'], 36, 196, 66) },
  'tonica-x-dominante': { linhas: ['CASA ×', 'TENSÃO'], motivo: p => blocosGraus(p, ['I', 'V'], 60, 190, 92) },
  'i-iv-v-assembleiano': { linhas: ['I – IV – V', 'RAIZ'], motivo: p => blocosGraus(p, ['I', 'IV', 'V'], 36, 196, 80) },
  'cadencia-do-amem': { linhas: ['O AMÉM', 'IV → I'], motivo: p => blocosGraus(p, ['IV', 'I'], 60, 190, 92) },
  'tirar-louvor-de-ouvido': { linhas: ['TIRAR LOUVOR', 'DE OUVIDO'], motivo: p => tecladoCapa(p, 36, 208, 300, [0, 3, 6]) },
  'subida-de-meio-tom': { linhas: ['+ MEIO TOM', 'NO REFRÃO'], motivo: p => [0, 1, 2, 3].map(i =>
    `<rect x="${40 + i * 76}" y="${268 - i * 34}" width="66" height="18" rx="5" fill="${i === 3 ? p.a : p.fg}" opacity="${i === 3 ? 1 : 0.45 + i * 0.18}"/>`).join('') },
  'longa-fundamentos-graus': { linhas: ['A CASA E OS', '7 CÔMODOS'], motivo: p => blocosGraus(p, ['I', 'ii', 'iii', 'IV', 'V'], 30, 212, 58) },
  'longa-i-iv-v-funcoes': { linhas: ['TENSÃO,', 'RESPIRO, CASA'], motivo: p => blocosGraus(p, ['I', 'IV', 'V'], 36, 196, 80) },
  'longa-ouvido-assembleiano': { linhas: ['OUVIDO', 'ASSEMBLEIANO'], motivo: p => tecladoCapa(p, 36, 208, 300, [0, 3, 6, 8]) },
  'longa-antecipacao-progressoes': { linhas: ['PREVÊ O', 'PRÓXIMO ACORDE'], motivo: p => blocosGraus(p, ['vi', 'IV', 'I', 'V'], 30, 204, 66) },
  'longa-campo-menor': { linhas: ['CAMPO MENOR', 'CORAÇÃO APERTADO'], motivo: p =>
    circulo(110, 244, 52, p.a) + `<path d="M58 244 a52 52 0 0 1 104 0 z" fill="${p.bg}"/>` +
    blocosGraus(p, ['i', 'iv', 'V'], 196, 212, 62) },
  'longa-cadencias-completas': { linhas: ['COMO A FRASE', 'PONTUA'], motivo: p => blocosGraus(p, ['V', 'I'], 60, 190, 92) +
    TXT(310, 268, '.', 90, p.a) },
  'longa-ritmo-metrica-groove': { linhas: ['RITMO E', 'GROOVE'], motivo: p => [0, 1, 2, 3].map(i =>
    circulo(76 + i * 78, 248, i === 0 ? 34 : 24, i === 0 ? p.a : p.fg)).join('') },
  'longa-melodia-ditado-intervalos': { linhas: ['NOTA POR', 'NOTA'], motivo: p =>
    `<path d="M40 286 L116 224 L188 258 L262 196 L336 232" fill="none" stroke="${p.a}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>` +
    [[40, 286], [116, 224], [188, 258], [262, 196], [336, 232]].map(([x, y]) => circulo(x, y, 13, p.fg)).join('') },
  'longa-harmonia-avancada': { linhas: ['SAIR DO CAMPO', 'SEM SE PERDER'], motivo: p => blocosGraus(p, ['V/V', 'V', 'I'], 30, 204, 80) },
  'longa-tirar-musica-de-ouvido': { linhas: ['TIRAR MÚSICA', 'DE OUVIDO'], motivo: p => tecladoCapa(p, 36, 208, 300, [1, 4, 7]) },
};

const pautaVideo = p => [0, 1, 2, 3, 4].map(i =>
  `<line x1="0" y1="${44 + i * 30}" x2="640" y2="${44 + i * 30}" stroke="${p.suave}" stroke-width="2"/>`).join('');

function thumbVideo({ id, kicker, linhas, motivo, esquema }) {
  const p = esquema;
  const tam = linhas.some(l => l.length > 13) ? 47 : 58;
  const titulo = linhas.map((l, i) =>
    TXT(36, 118 + i * (tam + 8), l, tam, p.fg, 900, 'start', 'letter-spacing="0.5"')).join('');
  return `<svg viewBox="0 0 640 360" role="img" aria-hidden="true" focusable="false" ` +
    `xmlns="http://www.w3.org/2000/svg" data-capa-video="${escSvg(id)}">` +
    `<rect width="640" height="360" fill="${p.bg}"/>${pautaVideo(p)}` +
    `<rect x="36" y="34" width="52" height="7" fill="${p.a}"/>` +
    TXT(36, 66, kicker, 19, p.a, 850, 'start', 'letter-spacing="4"') +
    titulo + motivo(p) + tomCapa(512, 96, 1.08) +
    `</svg>`;
}

/** Thumbnail 16:9 da videoaula: gancho curto, motivo do tema e o Tom. */
export function capaVideoSVG(aula) {
  const id = aula?.id || '';
  const def = CAPAS_VIDEO[id];
  const linhas = def?.linhas || [String(aula?.titulo || 'Videoaula').toUpperCase().slice(0, 18)];
  return thumbVideo({
    id, kicker: aula?.capitulos ? 'AULA LONGA · TOM' : 'AULA CURTA · TOM', linhas,
    motivo: def?.motivo || (p => tecladoCapa(p, 36, 208, 300)),
    esquema: ESQUEMAS_CAPA[hashId(id) % 2 ? 3 : 0],
  });
}

/** Thumbnail 16:9 do vídeo do Jornal: motivo do artigo + Tom apresentando. */
export function capaVideoJornalSVG(artigo) {
  const id = artigo?.id || '';
  const p = ESQUEMAS_CAPA[hashId(id) % ESQUEMAS_CAPA.length];
  const rotulo = (ROTULOS[id] || artigo?.titulo || 'Matéria do Jornal').toUpperCase();
  const palavras = rotulo.split(' ');
  const linhas = [];
  let atual = '';
  for (const w of palavras) {
    if ((atual + ' ' + w).trim().length > 16 && atual) { linhas.push(atual); atual = w; }
    else atual = (atual + ' ' + w).trim();
    if (linhas.length === 2) break;
  }
  if (atual && linhas.length < 3) linhas.push(atual);
  const motivoArtigo = MOTIVOS[id] ? MOTIVOS[id](p)
    : eq(p, 200, 116, [40, 78, 118, 150, 118, 78, 40], p.a, p.b, 16, 34);
  return thumbVideo({
    id: 'jornal-' + id, kicker: 'JORNAL · VÍDEO DO TOM', linhas: linhas.slice(0, 3),
    motivo: () => `<g transform="translate(-6 128) scale(0.86)">${motivoArtigo}</g>`,
    esquema: p,
  });
}

/** Faixa de equalizador nas cores da logo (divisor visual de seção). */
export function faixaEqSVG(alturas = [18, 34, 52, 70, 52, 34, 18]) {
  const p = ESQUEMAS_CAPA[0];
  return `<svg viewBox="0 0 400 84" aria-hidden="true" focusable="false" ` +
    `xmlns="http://www.w3.org/2000/svg">${eq(p, 200, 42, alturas, p.a, p.b, 14, 30)}</svg>`;
}
