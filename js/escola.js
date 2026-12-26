// HARMONIC — Escola Completa: motor puro (sem DOM/áudio) das ferramentas
// de estudo: ditado melódico, ritmo, transpositor de cifra, campo harmônico,
// metrônomo, pauta em SVG e a trilha de níveis da escola.
//
// Convenções:
// - Graus melódicos/harmônicos: 1..7 (campo maior; 1 = casa/tônica).
// - Classes de altura (pc): 0 = Dó (C) ... 11 = Si (B).
// - Beats: unidade de tempo do compasso — semínima em 4/4 e 3/4,
//   semínima pontuada em 6/8 (que tem 2 tempos de semínima pontuada).
// - Todo gerador aceita `rng` (função () => [0,1)) p/ teste determinístico;
//   sem rng, usa Math.random. `criarRng(seed)` gera um rng semeado.

const escClamp = (v, min, max) => Math.min(max, Math.max(min, v));
const mod12 = n => ((Math.round(n) % 12) + 12) % 12;
const arred = (n, casas = 6) => Math.round(n * 10 ** casas) / 10 ** casas;

// RNG determinístico (mulberry32) — útil p/ testes e p/ repetir um exercício.
export function criarRng(seed = 1) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rngDe = rng => (typeof rng === 'function' ? rng : Math.random);
const escolher = (rng, arr) => arr[Math.floor(rng() * arr.length) % arr.length];

// Escolha ponderada: pares [valor, peso].
function ponderado(rng, pares) {
  const total = pares.reduce((s, [, p]) => s + p, 0);
  let r = rng() * total;
  for (const [valor, peso] of pares) { r -= peso; if (r <= 0) return valor; }
  return pares[pares.length - 1][0];
}

// ---------------------------------------------------------------------------
// 1. Ditado melódico (frase em graus)
// ---------------------------------------------------------------------------

// Nível controla tamanho da frase, pool de graus, salto máximo entre notas
// vizinhas (em graus) e andamento sugerido p/ tocar a frase.
export const NIVEIS_DITADO = {
  1: { tamanho: 4, pool: [1, 3, 5],          saltoMax: 2, bpm: 72 },
  2: { tamanho: 5, pool: [1, 2, 3, 5, 6],    saltoMax: 3, bpm: 80 },
  3: { tamanho: 6, pool: [1, 2, 3, 4, 5, 6], saltoMax: 3, bpm: 88 },
  4: { tamanho: 7, pool: [1, 2, 3, 4, 5, 6, 7], saltoMax: 4, bpm: 96 },
  5: { tamanho: 8, pool: [1, 2, 3, 4, 5, 6, 7], saltoMax: 6, bpm: 104 },
};

/**
 * Gera uma frase de ditado em graus 1..7.
 * A frase começa (quase sempre) na casa, anda preferindo graus conjuntos
 * (passo a passo pesa mais que salto) e pousa em 1 ou 5 no fim na maioria
 * das vezes (~85%) — repouso ou pergunta, como frase de verdade.
 * Retorna { nivel, graus, pool, bpm }.
 */
export function gerarDitado({ nivel = 1, rng } = {}) {
  const n = escClamp(Math.round(nivel) || 1, 1, 5);
  const cfg = NIVEIS_DITADO[n];
  const rand = rngDe(rng);
  const graus = [rand() < 0.7 ? 1 : escolher(rand, cfg.pool)];

  while (graus.length < cfg.tamanho - 1) {
    const ant = graus[graus.length - 1];
    const candidatos = cfg.pool
      .filter(g => Math.abs(g - ant) <= cfg.saltoMax)
      .map(g => {
        const dist = Math.abs(g - ant);
        // Passo conjunto é o caminho natural da melodia; repetir pesa pouco.
        const peso = dist === 0 ? 0.35 : dist === 1 ? 3 : dist === 2 ? 1.6 : 1 / dist;
        return [g, peso];
      });
    graus.push(ponderado(rand, candidatos));
  }

  // Pouso final: 1 (resposta) ou 5 (pergunta) em ~85% das frases,
  // respeitando o salto máximo a partir da penúltima nota.
  const ant = graus[graus.length - 1];
  const pousos = [1, 5].filter(g => Math.abs(g - ant) <= cfg.saltoMax);
  if (rand() < 0.85 && pousos.length) {
    graus.push(ponderado(rand, pousos.map(g => [g, g === 1 ? 2.2 : 1])));
  } else {
    const outros = cfg.pool.filter(g => g !== 1 && g !== 5 && Math.abs(g - ant) <= cfg.saltoMax);
    graus.push(outros.length ? escolher(rand, outros) : (pousos[0] ?? 1));
  }

  return { nivel: n, graus, pool: [...cfg.pool], bpm: cfg.bpm };
}

const grausDe = x => (Array.isArray(x) ? x : x?.graus) || [];

/**
 * Corrige a resposta do ditado posição a posição.
 * esperado/resposta: arrays de graus (ou objetos { graus }).
 * Resposta mais curta conta falta como erro; notas a mais são ignoradas
 * no placar (mas o feedback avisa). Retorna
 * { porPosicao:[bool], acertos, total, pct, feedback }.
 */
export function corrigirDitado(esperado, resposta) {
  const esp = grausDe(esperado);
  const resp = grausDe(resposta);
  const porPosicao = esp.map((g, i) => resp[i] === g);
  const acertos = porPosicao.filter(Boolean).length;
  const total = esp.length;
  const pct = total ? Math.round((acertos / total) * 100) : 0;

  let feedback;
  if (!total) feedback = 'Nenhuma frase pra corrigir ainda.';
  else if (acertos === total) feedback = 'Frase inteira certa! Ouvido afiado — sobe o nível ou pede outra.';
  else if (pct >= 75) {
    const i = porPosicao.indexOf(false);
    feedback = `Quase lá: ${acertos} de ${total}. Tropeçou na nota ${i + 1} — ouve esse trecho de novo e compara com a casa.`;
  } else if (pct >= 40) {
    feedback = `${acertos} de ${total}. Metade do caminho: ouve por trechos curtos e canta cada grau antes de responder.`;
  } else {
    feedback = `${acertos} de ${total}. Sem pressa: volta pra cadência, fixa a casa (grau 1) e tenta trecho por trecho.`;
  }
  if (resp.length > total && total) feedback += ` (Você respondeu ${resp.length - total} nota(s) a mais que a frase.)`;

  return { porPosicao, acertos, total, pct, feedback };
}

/**
 * Recorta um trecho da frase p/ ouvir repetido: índices base 0,
 * `ate` exclusivo (igual a Array.slice), com escClamp nos limites.
 * Ex.: trecho([1,3,5,1], 0, 2) -> [1,3].
 */
export function trecho(graus, de = 0, ate) {
  const arr = grausDe(graus);
  const ini = escClamp(Math.round(de) || 0, 0, arr.length);
  const fim = escClamp(ate === undefined ? arr.length : Math.round(ate), ini, arr.length);
  return arr.slice(ini, fim);
}

// ---------------------------------------------------------------------------
// 2. Ritmo (padrão de batidas + correção de toques)
// ---------------------------------------------------------------------------

// Beats por compasso na unidade de tempo (6/8 = 2 semínimas pontuadas).
export const BEATS_COMPASSO = { '2/4': 2, '3/4': 3, '4/4': 4, '6/8': 2, '9/8': 3, '12/8': 4 };

const NIVEIS_RITMO = {
  1: { compassos: ['4/4'],               subdivisoes: [2],    bpm: 72,  densidade: 0.45 },
  2: { compassos: ['4/4', '3/4'],        subdivisoes: [2],    bpm: 80,  densidade: 0.55 },
  3: { compassos: ['4/4', '3/4', '6/8'], subdivisoes: [2, 4], bpm: 88,  densidade: 0.6 },
  4: { compassos: ['4/4', '3/4', '6/8'], subdivisoes: [3, 4], bpm: 96,  densidade: 0.65 },
  5: { compassos: ['4/4', '3/4', '6/8'], subdivisoes: [3, 4], bpm: 104, densidade: 0.72 },
};

/**
 * Gera um padrão rítmico de um compasso.
 * Em 6/8 a subdivisão é 3 (colcheias dentro da semínima pontuada);
 * nos compassos simples, o nível libera colcheias (2), tercinas (3)
 * e semicolcheias (4). O tempo 0 sempre tem batida (âncora p/ alinhar
 * a correção). Retorna { nivel, compasso, bpm, subdivisao, tempos,
 * duracaoBeats } com tempos em beats (float) dentro do compasso.
 */
export function gerarPadraoRitmo({ nivel = 1, rng } = {}) {
  const n = escClamp(Math.round(nivel) || 1, 1, 5);
  const cfg = NIVEIS_RITMO[n];
  const rand = rngDe(rng);
  const compasso = escolher(rand, cfg.compassos);
  const duracaoBeats = BEATS_COMPASSO[compasso];
  const subdivisao = compasso === '6/8' ? 3 : escolher(rand, cfg.subdivisoes);
  const slots = duracaoBeats * subdivisao;

  const tempos = [0];
  for (let s = 1; s < slots; s++) {
    const noTempo = s % subdivisao === 0;
    // Tempo principal atrai batida; subdivisão entra conforme o nível.
    const p = noTempo ? Math.min(0.92, cfg.densidade + 0.3) : cfg.densidade * 0.75;
    if (rand() < p) tempos.push(arred(s / subdivisao));
  }
  // Padrão ralo demais não treina nada: completa até 3 batidas,
  // tempos principais primeiro, depois subdivisões na ordem.
  const reserva = Array.from({ length: slots - 1 }, (_, i) => i + 1)
    .sort((a, b) => (a % subdivisao === 0 ? 0 : 1) - (b % subdivisao === 0 ? 0 : 1) || a - b);
  for (const s of reserva) {
    if (tempos.length >= Math.min(3, slots)) break;
    const t = arred(s / subdivisao);
    if (!tempos.includes(t)) tempos.push(t);
  }
  tempos.sort((a, b) => a - b);

  return { nivel: n, compasso, bpm: cfg.bpm, subdivisao, tempos, duracaoBeats };
}

/**
 * Corrige os toques do aluno contra o padrão esperado.
 * esperadoBeats: array de beats (ou objeto { tempos, bpm }).
 * toquesMs: timestamps dos toques em ms (qualquer relógio monotônico).
 * Alinhamento: por padrão o primeiro toque é casado com a primeira
 * batida esperada (offset = toque - beat*msPorBeat). Se o chamador já
 * sabe quando o padrão começou, passe opts.offsetMs (ms do beat 0) —
 * aí um toque faltando no início conta como erro, sem deslocar o resto.
 * Cada batida casa com o toque livre mais próximo.
 * Retorna { porBatida:[{beat, esperadoMs, toqueMs, erroMs, ok}],
 *           acertos, total, pct, extras, feedback }.
 * erroMs > 0 = atrasado; < 0 = adiantado. toqueMs/erroMs null = sem toque.
 */
export function corrigirRitmo(esperadoBeats, toquesMs, bpm, toleranciaMs = 120, opts = {}) {
  const beats = Array.isArray(esperadoBeats) ? esperadoBeats : (esperadoBeats?.tempos || []);
  const andamento = bpmValido(bpm ?? esperadoBeats?.bpm ?? 80);
  const msPorBeat = 60000 / andamento;
  const tol = Math.max(0, toleranciaMs ?? 120);
  const toques = [...(toquesMs || [])].filter(Number.isFinite).sort((a, b) => a - b);

  const offset = Number.isFinite(opts?.offsetMs)
    ? opts.offsetMs
    : (toques.length && beats.length ? toques[0] - beats[0] * msPorBeat : 0);

  const usados = new Set();
  const porBatida = beats.map(beat => {
    const esperadoMs = offset + beat * msPorBeat;
    let melhor = -1, melhorErro = Infinity;
    toques.forEach((t, i) => {
      if (usados.has(i)) return;
      const erro = t - esperadoMs;
      if (Math.abs(erro) < Math.abs(melhorErro)) { melhor = i; melhorErro = erro; }
    });
    // Só casa se o toque estiver a no máximo meio beat de distância;
    // longe disso é toque de outra batida (ou ruído), não desta.
    if (melhor < 0 || Math.abs(melhorErro) > msPorBeat / 2) {
      return { beat, esperadoMs: Math.round(esperadoMs), toqueMs: null, erroMs: null, ok: false };
    }
    usados.add(melhor);
    const erroMs = Math.round(melhorErro);
    return { beat, esperadoMs: Math.round(esperadoMs), toqueMs: toques[melhor], erroMs, ok: Math.abs(erroMs) <= tol };
  });

  const acertos = porBatida.filter(b => b.ok).length;
  const total = beats.length;
  const pct = total ? Math.round((acertos / total) * 100) : 0;
  const extras = toques.length - usados.size;
  const erros = porBatida.filter(b => b.erroMs !== null).map(b => b.erroMs);
  const media = erros.length ? erros.reduce((s, e) => s + e, 0) / erros.length : 0;

  let feedback;
  if (!total) feedback = 'Nenhum padrão pra corrigir ainda.';
  else if (!toques.length) feedback = 'Nenhum toque registrado — toca junto com o padrão e tenta de novo.';
  else if (acertos === total) feedback = `Todas as ${total} batidas no tempo (tolerância de ${tol} ms). Ritmo firme!`;
  else {
    const tendencia = media > 35 ? ' Você tende a atrasar: antecipa um tiquinho, pensa na batida chegando.'
      : media < -35 ? ' Você tende a adiantar: segura a ansiedade e espera o tempo cair.'
      : ' Sem tendência clara de adiantar/atrasar — é precisão, não direção.';
    feedback = `${acertos} de ${total} batidas dentro da tolerância de ${tol} ms.${tendencia}`;
  }
  if (extras > 0 && total) feedback += ` (${extras} toque(s) a mais que o padrão.)`;

  return { porBatida, acertos, total, pct, extras, feedback };
}

// Figuras por duração em semínimas (1 = semínima), da maior p/ menor.
const FIGURAS = [
  [4, 'semibreve'], [3, 'mínima pontuada'], [2, 'mínima'],
  [1.5, 'semínima pontuada'], [1, 'semínima'], [0.75, 'colcheia pontuada'],
  [0.5, 'colcheia'], [1 / 3, 'tercina de colcheia'], [0.25, 'semicolcheia'],
  [1 / 6, 'tercina de semicolcheia'], [0.125, 'fusa'],
];

/**
 * Nomeia a figura de cada batida pela distância até a próxima
 * (a última vai até o fim do compasso).
 * Aproximação honesta: escolhe a figura mais próxima da duração real;
 * durações que na partitura seriam ligadura de duas figuras aparecem
 * como a figura única mais próxima. Em 6/8 o beat vale semínima
 * pontuada, então 1 beat = 'semínima pontuada', 1/3 = 'colcheia'.
 * Aceita o objeto do gerarPadraoRitmo ou um array de tempos
 * (aí duracaoBeats pode vir no 2º argumento; sem ele, a última
 * figura repete a duração da anterior, ou 1 beat).
 */
export function figurasPadrao(padrao, duracaoBeats) {
  const tempos = Array.isArray(padrao) ? padrao : (padrao?.tempos || []);
  const dur = duracaoBeats ?? padrao?.duracaoBeats;
  const fator = padrao?.compasso === '6/8' ? 1.5 : 1; // beats -> semínimas
  return tempos.map((t, i) => {
    let gap;
    if (i < tempos.length - 1) gap = tempos[i + 1] - t;
    else if (dur !== undefined) gap = dur - t;
    else gap = i > 0 ? t - tempos[i - 1] : 1;
    const emSeminimas = gap * fator;
    let melhor = FIGURAS[FIGURAS.length - 1];
    for (const fig of FIGURAS) {
      if (Math.abs(fig[0] - emSeminimas) < Math.abs(melhor[0] - emSeminimas)) melhor = fig;
    }
    return melhor[1];
  });
}

// ---------------------------------------------------------------------------
// 3. Transpositor de cifra
// ---------------------------------------------------------------------------

const NOMES_SUSTENIDO = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const NOMES_BEMOL = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

/** Nome da nota (cifra) de uma classe de altura. bemol: true usa Db/Eb/... */
export function nomeNota(pc, bemol = false) {
  const usarBemol = typeof bemol === 'object' ? !!(bemol?.preferirBemol ?? bemol?.bemol) : !!bemol;
  return (usarBemol ? NOMES_BEMOL : NOMES_SUSTENIDO)[mod12(pc)];
}

const PC_RAIZ = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

// Sufixo de acorde válido (o que vem depois da fundamental):
// qualidade (m/min/dim/aug/ø/°/+/-), sétima maior (maj/M/7M), extensão
// (5/6/7/9/11/13, ou 2/4 da cifra popular), sus, add, alterações
// (b5/#9/b13...) e alterações entre parênteses (7(b9,#11), (add9)).
// É essa gramática que separa acorde de palavra: "Casa" (C+"asa"),
// "Amor" (A+"mor") e "Deus" (D+"eus") não casam e ficam intactos.
const RE_SUFIXO = new RegExp(
  '^(?:m(?!aj)|min|dim|aug|ø|°|\\+|-)?' +              // qualidade
  '(?:maj|Maj|M)?' +                                    // sétima maior antes do número (Cmaj7)
  '(?:13|11|9|7|6(?:/9)?|5|4|2)?' +                    // extensão (6/9 incluso)
  '(?:maj|Maj|M)?' +                                    // sétima maior depois (C7M, Cm7M)
  '(?:sus[24]?)?' +                                     // Dsus4, G7sus4
  '(?:add(?:13|11|9))?' +                               // Eadd9
  '(?:[b#](?:13|11|9|5))*' +                            // F#m7b5, G7#5b9
  '(?:\\((?:add)?[b#]?\\d+(?:,[b#]?\\d+)*\\))?' +       // C7(b9), C(add9)
  '$'
);

/**
 * Interpreta um token de acorde: 'Am7', 'F#m7b5', 'Bb/D', 'C6/9'...
 * Retorna { rootPc, sufixo, baixoPc } (baixoPc null sem baixo invertido)
 * ou null se o token não é um acorde válido.
 */
export function parseAcorde(token) {
  if (typeof token !== 'string') return null;
  const m = token.trim().match(/^([A-G])(#|b|♯|♭)?(.*)$/);
  if (!m) return null;
  const [, letra, acidente, resto] = m;
  const rootPc = mod12(PC_RAIZ[letra] + (acidente === '#' || acidente === '♯' ? 1 : acidente ? -1 : 0));

  // Baixo invertido: /Nota no fim. Exceção: C6/9, em que o /9 é extensão.
  let sufixo = resto, baixoPc = null;
  const barra = resto.match(/^(.*?)\/([A-G])(#|b|♯|♭)?$/);
  if (barra && !(barra[1].endsWith('6') && barra[2] === '9')) {
    sufixo = barra[1];
    baixoPc = mod12(PC_RAIZ[barra[2]] + (barra[3] === '#' || barra[3] === '♯' ? 1 : barra[3] ? -1 : 0));
  } else if (resto.endsWith('/9') && resto.startsWith('6')) {
    sufixo = resto; // C6/9 inteiro é sufixo
  } else if (resto.includes('/')) {
    return null; // barra que não é baixo nem 6/9: não é acorde
  }

  if (!RE_SUFIXO.test(sufixo)) return null;
  return { rootPc, sufixo, baixoPc };
}

/**
 * Transpõe os acordes de um texto de cifra por `semitons` (pode ser
 * negativo), preservando espaços, quebras de linha e a letra.
 *
 * Regra (documentada): só transpõe token isolado que é acorde válido
 * (fundamental A–G maiúscula + sufixo da gramática de parseAcorde),
 * em qualquer posição do texto. Palavra comum não casa ("Casa", "Amor",
 * "Deus" ficam). O preço: token isolado 'A'/'E'/'D' etc. SEMPRE transpõe,
 * mesmo quando na letra é artigo/preposição ("A casa" vira "B casa"
 * subindo 2 semitons) — numa cifra, token isolado A–G é acorde.
 *
 * preferirBemol: true escreve Db/Eb/Bb; false, C#/D#/A#. Sem a opção,
 * cada acorde mantém o estilo do original (quem tinha bemol continua
 * com bemol; quem tinha sustenido, com sustenido; natural segue o
 * sentido da transposição: descendo prefere bemol).
 * Transpor por múltiplo de 12 devolve o texto intacto (sem reescrever
 * enarmonia).
 */
export function transporCifra(texto, semitons, { preferirBemol } = {}) {
  const st = mod12(semitons || 0);
  if (!st || typeof texto !== 'string') return texto;
  // Token candidato: começa após início/espaço/| e vai até espaço/|/fim.
  return texto.replace(/(^|[\s|])([A-G][^\s|]*)/gm, (inteiro, antes, token) => {
    // Pontuação colada no fim ("Am, G") não faz parte do acorde.
    const pont = token.match(/[.,;:!?]+$/)?.[0] || '';
    const limpo = pont ? token.slice(0, -pont.length) : token;
    const acorde = parseAcorde(limpo);
    if (!acorde) return inteiro;
    const bemol = preferirBemol !== undefined
      ? !!preferirBemol
      : /[b♭]/.test(limpo.split('/')[0]) || (!/[#♯]/.test(limpo) && semitons < 0);
    const baixo = acorde.baixoPc === null ? '' : '/' + nomeNota(acorde.baixoPc + st, bemol);
    return antes + nomeNota(acorde.rootPc + st, bemol) + acorde.sufixo + baixo + pont;
  });
}

// ---------------------------------------------------------------------------
// 4. Campo harmônico
// ---------------------------------------------------------------------------

// Grafia diatônica: cada grau usa a próxima letra do alfabeto musical,
// com o acidente que a altura pede (Fá maior tem Bb, não A#).
const LETRAS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const GRAFIA_TONICA = {
  maior: ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'],
  menor: ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'],
};

function nomeDiatonico(tonicaGrafia, grau, pcAlvo) {
  const ini = LETRAS.indexOf(tonicaGrafia[0]);
  const letra = LETRAS[(ini + grau - 1) % 7];
  let diff = mod12(pcAlvo - PC_RAIZ[letra]);
  if (diff > 6) diff -= 12;
  const acidente = { '-2': 'bb', '-1': 'b', 0: '', 1: '#', 2: '##' }[diff] ?? '';
  return letra + acidente;
}

const INTERVALOS_ACORDE = {
  maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], dom7: [0, 4, 7, 10],
  m7b5: [0, 3, 6, 10], dim7: [0, 3, 6, 9],
};

// [intervalo da fundamental, qualidade c/ sétima, sufixo, romano, função]
const ESC_CAMPO_MAIOR = [
  [0, 'maj7', 'maj7', 'I', 'Tônica'],
  [2, 'm7', 'm7', 'ii', 'Subdominante'],
  [4, 'm7', 'm7', 'iii', 'Tônica'],
  [5, 'maj7', 'maj7', 'IV', 'Subdominante'],
  [7, 'dom7', '7', 'V', 'Dominante'],
  [9, 'm7', 'm7', 'vi', 'Tônica'],
  [11, 'm7b5', 'm7b5', 'viiø', 'Dominante'],
];
// Menor natural com o empréstimo do harmônico onde a prática pede:
// V MAIOR (com sensível, p/ puxar de volta pra casa) e vii° diminuto.
// O resto segue o menor natural (♭III, iv, ♭VI).
const ESC_CAMPO_MENOR = [
  [0, 'm7', 'm7', 'i', 'Tônica'],
  [2, 'm7b5', 'm7b5', 'iiø', 'Subdominante'],
  [3, 'maj7', 'maj7', '♭III', 'Tônica'],
  [5, 'm7', 'm7', 'iv', 'Subdominante'],
  [7, 'dom7', '7', 'V', 'Dominante'],
  [8, 'maj7', 'maj7', '♭VI', 'Subdominante'],
  [11, 'dim7', 'dim7', 'vii°', 'Dominante'],
];

/**
 * Campo harmônico com sétimas: 7 graus de
 * { grau, romano, acorde, funcao, rootPc, notasPc }.
 * tonicaPc: 0..11 (ou nome da nota, ex. 'D', 'Bb'). modo: 'maior'|'menor'.
 * Ex.: campoHarmonico(0,'maior')[1].acorde === 'Dm7';
 *      campoHarmonico(9,'menor')[4].acorde === 'E7' (V maior no menor).
 */
export function campoHarmonico(tonicaPc, modo = 'maior') {
  const m = modo === 'menor' ? 'menor' : 'maior';
  const pc = typeof tonicaPc === 'string'
    ? (parseAcorde(tonicaPc)?.rootPc ?? 0)
    : mod12(tonicaPc || 0);
  const grafia = GRAFIA_TONICA[m][pc];
  const tabela = m === 'menor' ? ESC_CAMPO_MENOR : ESC_CAMPO_MAIOR;
  return tabela.map(([intervalo, qualidade, sufixo, romano, funcao], i) => {
    const rootPc = mod12(pc + intervalo);
    return {
      grau: i + 1,
      romano,
      acorde: nomeDiatonico(grafia, i + 1, rootPc) + sufixo,
      funcao,
      rootPc,
      notasPc: INTERVALOS_ACORDE[qualidade].map(iv => mod12(rootPc + iv)),
    };
  });
}

// ---------------------------------------------------------------------------
// 5. Metrônomo (agenda de cliques em beats)
// ---------------------------------------------------------------------------

/** BPM válido: arredonda e limita a 30..240 (NaN/inválido vira 80). */
export function bpmValido(bpm) {
  const n = Number(bpm);
  if (!Number.isFinite(n)) return 80;
  return escClamp(Math.round(n), 30, 240);
}

/**
 * Agenda do metrônomo em beats, pronta p/ o áudio agendar:
 * [{ beat, ms, compasso, tempo, acento, subdiv }]
 * - beat: posição desde o início; ms: idem em milissegundos no bpm dado.
 * - compasso: índice do compasso (0-based); tempo: beat dentro dele.
 * - acento: true só no primeiro tempo de cada compasso.
 * - subdiv: true nas subdivisões entre tempos (subdivisao 1 = só tempos;
 *   2 = colcheias, 3 = tercinas/colcheias do 6/8, 4 = semicolcheias).
 */
export function temposMetronomo({ bpm = 80, compasso = '4/4', subdivisao = 1, compassos = 1 } = {}) {
  const andamento = bpmValido(bpm);
  const beatsPorCompasso = BEATS_COMPASSO[compasso] ?? 4;
  const sub = escClamp(Math.round(subdivisao) || 1, 1, 4);
  const total = escClamp(Math.round(compassos) || 1, 1, 64);
  const msPorBeat = 60000 / andamento;
  const agenda = [];
  for (let c = 0; c < total; c++) {
    for (let s = 0; s < beatsPorCompasso * sub; s++) {
      const tempo = arred(s / sub);
      const beat = arred(c * beatsPorCompasso + tempo);
      agenda.push({
        beat,
        ms: Math.round(beat * msPorBeat),
        compasso: c,
        tempo,
        acento: s === 0,
        subdiv: s % sub !== 0,
      });
    }
  }
  return agenda;
}

// ---------------------------------------------------------------------------
// 6. Pauta em SVG
// ---------------------------------------------------------------------------

// pc -> [índice da letra (C=0..B=6), tem sustenido] na grafia com sustenidos.
const PC_DIATONICO = [
  [0, false], [0, true], [1, false], [1, true], [2, false], [3, false],
  [3, true], [4, false], [4, true], [5, false], [5, true], [6, false],
];
// Índice diatônico da linha de baixo da pauta (oitava*7 + letra):
// clave de sol: linhas Mi4 Sol4 Si4 Ré5 Fá5; clave de fá: Sol2 Si2 Ré3 Fá3 Lá3.
const LINHA_BAIXO = { sol: 4 * 7 + 2, fa: 2 * 7 + 4 };

/**
 * Desenha uma pauta simples em SVG (string, sem script, sem texto do
 * usuário — só números validados e símbolos fixos, escape seguro).
 * notasMidi: array de MIDI (60 = Dó central) ou objetos { midi }.
 * opts: { clave:'sol'|'fa', largura, altura } (largura/altura mínimas;
 * crescem se as notas pedirem linhas suplementares).
 * Aproximação honesta: grafia sempre com sustenido ('#' antes da nota),
 * sem bemóis nem bequadros; cabeças sem valor rítmico (semínima visual)
 * com haste pra cima abaixo da linha do meio, pra baixo acima dela.
 * Cores em currentColor: herda o tema de quem embute.
 */
export function pautaSVG(notasMidi, { clave = 'sol', largura, altura } = {}) {
  const cl = clave === 'fa' ? 'fa' : 'sol';
  const notas = (notasMidi || [])
    .map(n => (typeof n === 'object' && n !== null ? n.midi : n))
    .filter(Number.isFinite)
    .map(n => escClamp(Math.round(n), 0, 127));

  const espaco = 12;                    // distância entre linhas da pauta
  const passoX = 56;
  const x0 = 84;                        // primeira nota (depois da clave)
  const w = Math.max(largura || 0, x0 + Math.max(1, notas.length) * passoX + 24, 320);
  const linhaBaixo = LINHA_BAIXO[cl];

  // y relativo: 0 = linha de baixo; sobe meio espaço por grau diatônico.
  const pos = notas.map(midi => {
    const [letra, sustenido] = PC_DIATONICO[mod12(midi)];
    const diatonico = (Math.floor(midi / 12) - 1) * 7 + letra;
    return { diatonico, sustenido, yRel: -(diatonico - linhaBaixo) * (espaco / 2) };
  });
  const topoPautaRel = -4 * espaco;
  const minY = Math.min(topoPautaRel, ...pos.map(p => p.yRel - 8));
  const maxY = Math.max(0, ...pos.map(p => p.yRel + 8));
  const margemTopo = 28 - minY;         // desloca tudo p/ caber
  const h = Math.max(altura || 0, margemTopo + maxY + 28);
  const yDe = yRel => arred(margemTopo + yRel, 2);
  const yBaixo = yDe(0);

  const partes = [];
  partes.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Pauta musical em clave de ${cl === 'sol' ? 'sol' : 'fá'}">`);
  // 5 linhas da pauta
  for (let i = 0; i < 5; i++) {
    const y = yDe(-i * espaco);
    partes.push(`<line class="linha-pauta" x1="10" y1="${y}" x2="${w - 10}" y2="${y}" stroke="currentColor" stroke-width="1.2"/>`);
  }
  // Clave (símbolo musical como texto; fonte do sistema desenha)
  const simbolo = cl === 'sol' ? '𝄞' : '𝄢';
  const yClave = cl === 'sol' ? yBaixo + 6 : yDe(-3 * espaco) + 8;
  partes.push(`<text class="clave" x="16" y="${yClave}" font-size="${cl === 'sol' ? 72 : 52}" fill="currentColor">${simbolo}</text>`);

  pos.forEach((p, i) => {
    const x = x0 + i * passoX;
    const y = yDe(p.yRel);
    // Linhas suplementares: a cada 2 graus diatônicos fora da pauta.
    const rel = p.diatonico - linhaBaixo; // 0..8 dentro da pauta
    const suplementares = [];
    for (let r = -2; r >= rel; r -= 2) suplementares.push(r);
    for (let r = 10; r <= rel; r += 2) suplementares.push(r);
    for (const r of suplementares) {
      const ly = yDe(-r * (espaco / 2));
      partes.push(`<line class="linha-suplementar" x1="${x - 16}" y1="${ly}" x2="${x + 16}" y2="${ly}" stroke="currentColor" stroke-width="1.2"/>`);
    }
    if (p.sustenido) {
      partes.push(`<text class="acidente" x="${x - 26}" y="${y + 7}" font-size="22" fill="currentColor">#</text>`);
    }
    // Haste: pra cima abaixo da linha do meio (rel < 4), pra baixo acima.
    const hasteCima = rel < 4;
    const hx = hasteCima ? x + 8.5 : x - 8.5;
    const hy2 = hasteCima ? y - 42 : y + 42;
    partes.push(`<line class="haste" x1="${hx}" y1="${y}" x2="${hx}" y2="${hy2}" stroke="currentColor" stroke-width="1.6"/>`);
    partes.push(`<ellipse class="nota" cx="${x}" cy="${y}" rx="9" ry="6.5" transform="rotate(-18 ${x} ${y})" fill="currentColor"/>`);
  });

  partes.push('</svg>');
  return partes.join('');
}

// ---------------------------------------------------------------------------
// 7. Trilha Escola Completa
// ---------------------------------------------------------------------------
// Cada nível mistura aula (teoria/leitura), exercício (ouvido/ritmo/mic)
// e ferramenta. ref de exercício = type do exercício no app; ref de aula
// = id da aula (fund-*, leitura-*, harmonia-*, cifras-*); ref de
// ferramenta = 'ferramentas' (o label diz qual abrir).

const aula = (ref, label) => ({ tipo: 'aula', ref, label });
const exercicio = (ref, label) => ({ tipo: 'exercicio', ref, label });
const ferramenta = label => ({ tipo: 'ferramenta', ref: 'ferramentas', label });

export const TRILHA_ESCOLA = [
  {
    nivel: 1, titulo: 'Primeiros passos: a casa e o pulso',
    desc: 'Sentir onde é a casa (grau 1), reconhecer a pauta e bater o pulso sem acelerar nem arrastar.',
    etapas: [
      aula('fund-casa', 'A casa: tônica e repouso'),
      exercicio('compare', 'Comparar: repouso ou tensão?'),
      aula('leitura-pauta', 'A pauta e as notas na clave de sol'),
      exercicio('ritmo', 'Ritmo: bater junto com o padrão'),
      ferramenta('Metrônomo: pulso firme em 4/4'),
    ],
  },
  {
    nivel: 2, titulo: 'Graus e leitura',
    desc: 'Os sete graus pelo nome e pela função, leitura de notas nas duas claves e o primeiro ditado curto.',
    etapas: [
      aula('harmonia-graus', 'Os sete graus e suas funções'),
      exercicio('function', 'Função: tônica, subdominante ou dominante?'),
      aula('leitura-claves', 'Clave de sol e clave de fá'),
      exercicio('leitura', 'Leitura: nome da nota na pauta'),
      exercicio('ditado-completo', 'Ditado curto: graus 1, 3 e 5'),
      ferramenta('Pauta: conferir notas desenhadas'),
    ],
  },
  {
    nivel: 3, titulo: 'Campo maior e cifras',
    desc: 'O campo harmônico maior inteiro, leitura de cifra e as cadências que fecham frase.',
    etapas: [
      aula('harmonia-campo-maior', 'Campo harmônico maior com sétimas'),
      aula('cifras-basico', 'Ler cifra: fundamental, qualidade e baixo'),
      exercicio('cadence', 'Cadências: perfeita, plagal e enganosa'),
      exercicio('bass', 'Baixo: fundamental ou inversão?'),
      exercicio('ritmo-leitura', 'Ritmo lido: figuras no compasso'),
      ferramenta('Campo harmônico: montar em qualquer tom'),
    ],
  },
  {
    nivel: 4, titulo: 'Campo menor e transposição',
    desc: 'O menor natural com V maior, transpor cifra pra outro tom e intervalos ouvidos sem referência.',
    etapas: [
      aula('harmonia-campo-menor', 'Campo menor: natural, harmônico e o V maior'),
      exercicio('menor', 'Ouvido menor: graus no campo menor'),
      aula('cifras-transposicao', 'Transpor cifra sem perder a letra'),
      exercicio('interval', 'Intervalos: distância entre duas notas'),
      exercicio('mic', 'Cantar a fundamental no microfone'),
      ferramenta('Transpositor de cifra'),
    ],
  },
  {
    nivel: 5, titulo: 'Frase, antecipação e ritmo composto',
    desc: 'Antecipar pra onde a harmonia vai, ditado de frase inteira e o balanço do 6/8.',
    etapas: [
      aula('harmonia-cadencias', 'Cadências e antecipação harmônica'),
      exercicio('anticipation', 'Antecipação: qual grau vem depois?'),
      aula('leitura-ritmo', 'Figuras, tercinas e o compasso 6/8'),
      exercicio('ritmo', 'Ritmo: subdivisões e 6/8'),
      exercicio('ditado-completo', 'Ditado de frase: até 8 notas'),
      ferramenta('Metrônomo com subdivisão'),
    ],
  },
  {
    nivel: 6, titulo: 'Escola completa: tocar de ouvido',
    desc: 'Juntar tudo: reconhecer grau em qualquer contexto, ler, transpor e ditar frase como músico de verdade.',
    etapas: [
      aula('cifras-campo', 'Cifra pelo campo: tocar em qualquer tom'),
      exercicio('recognition', 'Reconhecimento: grau direto, sem aquecer'),
      exercicio('function', 'Função em contexto de música real'),
      exercicio('ditado-completo', 'Ditado completo nível máximo'),
      exercicio('ritmo-leitura', 'Leitura rítmica à primeira vista'),
      exercicio('mic', 'Cantar graus pedidos no microfone'),
      ferramenta('Ferramentas livres: metrônomo, pauta e transpositor'),
    ],
  },
];

// Ids de aula referenciados pela trilha (p/ quem for escrever as aulas).
export const AULAS_ESCOLA_IDS = [...new Set(
  TRILHA_ESCOLA.flatMap(n => n.etapas.filter(e => e.tipo === 'aula').map(e => e.ref))
)];
