// HARMONIC — cena visual da videoaula (SVG puro, sem DOM/áudio).
// Namespace no bundle Android: CV. Ordem: …videoaulas (VA) →
// videoaulas-longas-a/b (VALA/VALB) → cena-videoaula (CV) → app.
// É o "quadro" da aula estilo vídeo: teclado de duas oitavas com as
// teclas acendendo na nota que está soando, pauta com as notas do
// acorde atual e os graus da progressão. Quem sincroniza é a UI,
// chamando estas funções a cada acorde do playSequence (onChord).

const NOMES = ['Dó', 'Dó#', 'Ré', 'Ré#', 'Mi', 'Fá', 'Fá#', 'Sol', 'Sol#', 'Lá', 'Lá#', 'Si'];
export const nomeNotaCena = midi => NOMES[((midi % 12) + 12) % 12];
const ehPreta = midi => [1, 3, 6, 8, 10].includes(((midi % 12) + 12) % 12);

/**
 * Janela do teclado: duas oitavas + 1 tecla começando num Dó que cobre
 * as notas do exemplo. Sem notas, Dó central (60) a Dó6 (84)… na prática
 * 48–72 cobre os exemplos das aulas sem apertar as teclas.
 */
export function faixaTeclado(notas = []) {
  const validas = (notas || []).filter(n => Number.isFinite(n));
  if (!validas.length) return { inicio: 48, fim: 72 };
  const min = Math.min(...validas), max = Math.max(...validas);
  let inicio = min - (((min % 12) + 12) % 12); // Dó abaixo/igual à menor nota
  if (max - inicio > 24) inicio = max - 24 - (((max - 24) % 12 + 12) % 12);
  inicio = Math.max(24, Math.min(72, inicio));
  return { inicio, fim: inicio + 24 };
}

/**
 * Teclado SVG (viewBox 720×190). `ativas` = notas soando agora (acendem
 * laranja; a do baixo, se vier em `baixo`, acende prata).
 * Cada tecla leva data-midi e a classe tecla-ativa quando acesa — a UI e
 * os testes leem daí. Rótulo só nos Dós, pra não poluir.
 */
export function tecladoSVG({ inicio = 48, ativas = [], baixo = null } = {}) {
  const fim = inicio + 24;
  const setAtivas = new Set(ativas);
  const brancas = [];
  for (let m = inicio; m <= fim; m++) if (!ehPreta(m)) brancas.push(m);
  const largBranca = 720 / brancas.length;
  const posBranca = new Map(brancas.map((m, i) => [m, i * largBranca]));
  let brancasSvg = '', pretasSvg = '';
  for (const m of brancas) {
    const x = posBranca.get(m), ativa = setAtivas.has(m);
    const cor = ativa ? (m === baixo ? '#c9ccd1' : '#ff7a00') : '#f3ead9';
    brancasSvg += `<rect class="tecla tecla-branca${ativa ? ' tecla-ativa' : ''}" data-midi="${m}" ` +
      `x="${x.toFixed(1)}" y="0" width="${(largBranca - 2).toFixed(1)}" height="190" rx="6" fill="${cor}"/>` +
      (m % 12 === 0
        ? `<text x="${(x + largBranca / 2).toFixed(1)}" y="176" font-family="system-ui,sans-serif" ` +
          `font-size="17" font-weight="700" fill="${ativa ? '#211004' : '#6b6252'}" text-anchor="middle">Dó</text>`
        : '');
  }
  for (let m = inicio; m <= fim; m++) {
    if (!ehPreta(m)) continue;
    // a preta cai na divisa entre a branca anterior e a próxima
    const xDivisa = (posBranca.get(m - 1) ?? -largBranca) + largBranca;
    const larg = largBranca * 0.62, ativa = setAtivas.has(m);
    const cor = ativa ? (m === baixo ? '#c9ccd1' : '#ff7a00') : '#17181c';
    pretasSvg += `<rect class="tecla tecla-preta${ativa ? ' tecla-ativa' : ''}" data-midi="${m}" ` +
      `x="${(xDivisa - larg / 2).toFixed(1)}" y="0" width="${larg.toFixed(1)}" height="118" rx="5" fill="${cor}"/>`;
  }
  return `<svg viewBox="0 0 720 190" role="img" aria-hidden="true" focusable="false" ` +
    `xmlns="http://www.w3.org/2000/svg" data-teclado="${inicio}-${fim}">` +
    `<rect width="720" height="190" fill="#0c0c0d"/>${brancasSvg}${pretasSvg}</svg>`;
}

// Posição na pauta: passo diatônico (Dó=0,Ré=1,Mi=2,Fá=3,Sol=4,Lá=5,Si=6)
// por oitava; sustenido usa a posição da nota natural de baixo + sinal.
const PASSO = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
const passoDiatonico = midi => Math.floor(midi / 12) * 7 + PASSO[((midi % 12) + 12) % 12];

/**
 * Pauta SVG (viewBox 360×150) com as notas do acorde atual.
 * Referência: Mi4 (64) na linha de baixo da clave de sol.
 */
export function pautaCenaSVG(notas = []) {
  const linhas = [0, 1, 2, 3, 4].map(i =>
    `<line x1="14" y1="${42 + i * 16}" x2="346" y2="${42 + i * 16}" stroke="#4a4a4c" stroke-width="2"/>`).join('');
  const ref = passoDiatonico(64); // linha inferior
  const ordenadas = [...new Set(notas || [])].sort((a, b) => a - b);
  const notasSvg = ordenadas.map((m, i) => {
    const x = ordenadas.length === 1 ? 196 : 150 + i * (150 / Math.max(1, ordenadas.length - 1));
    const y = 106 - (passoDiatonico(m) - ref) * 8;
    const sust = ehPreta(m)
      ? `<text x="${x - 30}" y="${y + 7}" font-size="22" fill="#ffb020" font-family="serif">♯</text>` : '';
    const suplementar = (y > 106 || y < 42)
      ? `<line x1="${x - 20}" y1="${y > 106 ? 122 : 26}" x2="${x + 20}" y2="${y > 106 ? 122 : 26}" stroke="#4a4a4c" stroke-width="2"/>`
      : '';
    return suplementar + sust +
      `<ellipse class="nota-pauta" data-midi="${m}" cx="${x}" cy="${y}" rx="13" ry="9.5" ` +
      `fill="${i === 0 ? '#c9ccd1' : '#ff7a00'}" transform="rotate(-16 ${x} ${y})"/>` +
      `<line x1="${x + 12}" y1="${y}" x2="${x + 12}" y2="${y - 42}" stroke="#f6f0e6" stroke-width="3.5" stroke-linecap="round"/>`;
  }).join('');
  return `<svg viewBox="0 0 360 150" role="img" aria-hidden="true" focusable="false" ` +
    `xmlns="http://www.w3.org/2000/svg" data-pauta="${ordenadas.join(',')}">` +
    linhas +
    `<text x="22" y="112" font-size="76" fill="#f6f0e6" font-family="serif">𝄞</text>` +
    notasSvg + `</svg>`;
}

const ROMANOS_MAIOR = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'];
const ROMANOS_MENOR = ['i', 'ii°', 'III', 'iv', 'V', 'VI', 'VII'];

/**
 * Rótulos da progressão da cena: graus viram romanos, notas viram nomes,
 * acordes avulsos viram a fundamental de cada um. Devolve [] sem som.
 */
export function rotulosDoExemplo(ex) {
  if (!ex) return [];
  if (Array.isArray(ex.graus) && ex.graus.length) {
    const tabela = ex.menor ? ROMANOS_MENOR : ROMANOS_MAIOR;
    return ex.graus.map(g => tabela[g - 1] || String(g));
  }
  if (Array.isArray(ex.notas) && ex.notas.length)
    return ex.notas.map(nomeNotaCena);
  if (Array.isArray(ex.acordes) && ex.acordes.length)
    return ex.acordes.map(ns => nomeNotaCena(Math.min(...ns)));
  return [];
}
