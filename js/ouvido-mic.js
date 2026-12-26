// ouvido-mic.js — ouvido pelo microfone: altura da nota e acorde que tá tocando.
// Módulo PURO e testável: nada de DOM/WebAudio aqui dentro. Quem chama pega os
// buffers do AnalyserNode (getFloatTimeDomainData / getFloatFrequencyData já
// convertido pra magnitude linear) e passa pra cá. Assim dá pra testar no Node
// com sinal sintético, sem microfone.
//
// Convenções (iguais ao theory.js): classe de altura 0 = Dó, 1 = Dó#, ..., 9 = Lá.
// Nome em pt-BR por extenso ('Lá'), nomeCurto na cifra ('A').

export const MIC_NOTE_NAMES = ['Dó', 'Dó#', 'Ré', 'Ré#', 'Mi', 'Fá', 'Fá#', 'Sol', 'Sol#', 'Lá', 'Lá#', 'Si'];
export const MIC_NOTE_SHORT = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

const clamp01 = x => Math.min(1, Math.max(0, x));

// RMS (volume médio) do buffer. Serve pra saber se tem som de verdade ou só
// ruído de fundo antes de tentar detectar qualquer coisa.
export function rms(buf) {
  if (!buf || !buf.length) return 0;
  let soma = 0;
  for (let i = 0; i < buf.length; i++) soma += buf[i] * buf[i];
  return Math.sqrt(soma / buf.length);
}

// Altura fundamental de UM som (voz, corda solta...) por autocorrelação
// normalizada — mesma ideia do detectPitchMic que já existia no app.js
// ("canta a fundamental"), mas mais robusta:
//   - tira o DC (média) antes, senão o offset enviesa a correlação;
//   - normaliza cada lag pela energia dos dois trechos comparados, então o
//     pico vale ~1 pra som periódico e perto de 0 pra ruído, independente do
//     volume e do tamanho da sobreposição (o clássico prefere lag curto);
//   - procura só na faixa [minFreq, maxFreq] e pega o PRIMEIRO pico forte
//     (>= 90% do maior), o que evita cair uma oitava abaixo (o dobro do
//     período também correlaciona bem);
//   - interpolação parabólica no pico pra refinar entre amostras.
// Retorna Hz, ou -1 se tá quieto demais / sem altura clara.
// opts: { rmsMin=0.012, minFreq=50, maxFreq=1200, clarityMin=0.5 }
export function detectPitchMic(buf, sampleRate, opts = {}) {
  const { rmsMin = 0.012, minFreq = 50, maxFreq = 1200, clarityMin = 0.5 } = opts;
  if (!buf || buf.length < 64 || !(sampleRate > 0)) return -1;
  if (rms(buf) < rmsMin) return -1;

  const n = buf.length;
  let media = 0;
  for (let i = 0; i < n; i++) media += buf[i];
  media /= n;
  const x = new Float64Array(n);
  // Soma prefixada dos quadrados: energia de qualquer trecho em O(1),
  // pra normalizar cada lag sem custo extra.
  const energia = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) {
    x[i] = buf[i] - media;
    energia[i + 1] = energia[i] + x[i] * x[i];
  }
  if (energia[n] <= 0) return -1;

  const lagMin = Math.max(2, Math.floor(sampleRate / maxFreq));
  // Precisa sobrar sobreposição decente no lag maior, senão a correlação
  // normalizada vira loteria com poucas amostras.
  const lagMax = Math.min(Math.ceil(sampleRate / minFreq), Math.floor(n * 0.75));
  if (lagMax <= lagMin) return -1;

  const corr = new Float64Array(lagMax + 2);
  for (let lag = lagMin; lag <= lagMax; lag++) {
    let soma = 0;
    const m = n - lag;
    for (let i = 0; i < m; i++) soma += x[i] * x[i + lag];
    const denom = Math.sqrt(energia[m] * (energia[n] - energia[lag]));
    corr[lag] = denom > 0 ? soma / denom : 0;
  }

  // Maior pico local da faixa...
  let maior = -1;
  for (let lag = lagMin + 1; lag < lagMax; lag++) {
    if (corr[lag] >= corr[lag - 1] && corr[lag] >= corr[lag + 1] && corr[lag] > maior) {
      maior = corr[lag];
    }
  }
  if (maior < clarityMin) return -1; // sem periodicidade clara: ruído, acorde, etc.

  // ...e o primeiro pico quase tão forte quanto ele (anti-oitava-abaixo).
  let pico = -1;
  for (let lag = lagMin + 1; lag < lagMax; lag++) {
    if (corr[lag] >= corr[lag - 1] && corr[lag] >= corr[lag + 1] && corr[lag] >= 0.9 * maior) {
      pico = lag;
      break;
    }
  }
  if (pico <= 0) return -1;

  // Interpolação parabólica: o período de verdade cai entre amostras.
  const x1 = corr[pico - 1], x2 = corr[pico], x3 = corr[pico + 1];
  const a = (x1 + x3 - 2 * x2) / 2, b = (x3 - x1) / 2;
  const shift = a !== 0 ? Math.max(-1, Math.min(1, -b / (2 * a))) : 0;
  const hz = sampleRate / (pico + shift);
  return hz >= minFreq * 0.94 && hz <= maxFreq * 1.06 ? hz : -1;
}

// Hz -> nota mais próxima. cents: desvio da nota exata (-50..+50; positivo =
// agudo demais, negativo = grave demais). nome sem oitava ('Lá'), nomeCurto
// na cifra ('A'), oitava no padrão MIDI (Lá4 = 440 Hz, Dó4 = dó central).
// Retorna null pra Hz inválido.
export function freqToNote(hz, a4 = 440) {
  if (!Number.isFinite(hz) || hz <= 0 || !(a4 > 0)) return null;
  const midiFloat = 69 + 12 * Math.log2(hz / a4);
  const midi = Math.round(midiFloat);
  const pc = ((midi % 12) + 12) % 12;
  return {
    midiFloat,
    midi,
    cents: Math.round((midiFloat - midi) * 100),
    nome: MIC_NOTE_NAMES[pc],
    nomeCurto: MIC_NOTE_SHORT[pc],
    oitava: Math.floor(midi / 12) - 1,
  };
}

// Espectro -> chroma: quanta energia tem em cada uma das 12 classes de altura,
// somando todas as oitavas. É o "retrato" que o detectChord lê.
// magnitudes: magnitudes LINEARES por bin (não dB!), no formato do
// AnalyserNode: magnitudes.length = fftSize/2, bin i = i*sampleRate/fftSize Hz.
// Ignora <50 Hz (ronco, vento no mic) e >5000 Hz (harmônico alto demais só
// confunde). Dois pesos ajudam o acorde a aparecer:
//   - magnitude ao quadrado (potência): fundamental domina, harmônico fraco
//     quase some — sem isso o 3º harmônico inventa uma quinta que não tocou;
//   - peso caindo com a frequência: nota grave e fundamental pesam mais que
//     harmônico agudo da mesma energia.
// Retorna Array(12) somando 1 (ou tudo zero se não tinha energia nenhuma).
// opts: { minFreq=50, maxFreq=5000 }
export function chromaFromSpectrum(magnitudes, sampleRate, fftSize, opts = {}) {
  const { minFreq = 50, maxFreq = 5000 } = opts;
  const chroma = new Array(12).fill(0);
  if (!magnitudes || !magnitudes.length || !(sampleRate > 0)) return chroma;
  const fft = fftSize > 0 ? fftSize : magnitudes.length * 2;
  const hzPorBin = sampleRate / fft;

  let total = 0;
  for (let i = 1; i < magnitudes.length; i++) {
    const freq = i * hzPorBin;
    if (freq < minFreq) continue;
    if (freq > maxFreq) break;
    const mag = magnitudes[i];
    if (!(mag > 0)) continue;
    const pesoFreq = Math.sqrt(261.63 / freq); // ~1 no Dó central, cai pros agudos
    const energia = mag * mag * Math.min(2, pesoFreq);
    const midiFloat = 69 + 12 * Math.log2(freq / 440);
    const pc = ((Math.round(midiFloat) % 12) + 12) % 12;
    chroma[pc] += energia;
    total += energia;
  }
  if (total <= 0) return chroma;
  for (let pc = 0; pc < 12; pc++) chroma[pc] /= total;
  return chroma;
}

// Qualidades que o detectChord conhece: intervalos a partir da fundamental e
// como o nome sai. Tríade por extenso ('Sol maior', 'Lá menor'), sétima na
// cifra colada ('Ré7', 'Dóm7'). 7M = sétima maior, convenção de cifra
// brasileira.
const QUALIDADES = [
  { qualidade: 'maior', intervalos: [0, 4, 7],    sufixo: ' maior' },
  { qualidade: 'menor', intervalos: [0, 3, 7],    sufixo: ' menor' },
  { qualidade: 'dim',   intervalos: [0, 3, 6],    sufixo: ' diminuto' },
  { qualidade: 'aug',   intervalos: [0, 4, 8],    sufixo: ' aumentado' },
  { qualidade: 'maj7',  intervalos: [0, 4, 7, 11], sufixo: '7M' },
  { qualidade: '7',     intervalos: [0, 4, 7, 10], sufixo: '7' },
  { qualidade: 'm7',    intervalos: [0, 3, 7, 10], sufixo: 'm7' },
  { qualidade: 'm7b5',  intervalos: [0, 3, 6, 10], sufixo: 'm7♭5' },
];

// Peso de cada nota do acorde no template: fundamental manda um pouco mais
// (é ela que diz de quem é o acorde), sétima um pouco menos.
const PESO_POR_POSICAO = [1.2, 1.0, 0.9, 0.8];

// Acorde mais provável de um chroma (Array(12), qualquer escala — normaliza
// aqui dentro). Template matching contra as 8 qualidades x 12 fundamentais:
//   score = cosseno(chroma, template) penalizado pela energia FORA do acorde
//   e por nota do acorde que tá faltando, com um empurrãozinho pra acorde
//   simples ganhar do com sétima quando a sétima é só harmônico vazando.
// Retorna { root (0-11), qualidade, nome, confianca (0..1), alternativas }
// com as 3 melhores hipóteses, ou null se o chroma tá vazio, fraco
// (confianca < opts.minConfianca) ou ambíguo demais (outra fundamental
// praticamente empatada — acorde aumentado, por exemplo, tem 3 fundamentais
// possíveis sem baixo pra desempatar, então null é a resposta honesta).
// opts: { minConfianca=0.45, margemMinima=0.015 }
export function detectChord(chroma, opts = {}) {
  const { minConfianca = 0.45, margemMinima = 0.015 } = opts;
  if (!chroma || chroma.length !== 12) return null;

  const c = Array.from(chroma, v => (Number.isFinite(v) && v > 0 ? v : 0));
  const soma = c.reduce((s, v) => s + v, 0);
  if (soma <= 0) return null;
  for (let i = 0; i < 12; i++) c[i] /= soma;
  const normaC = Math.sqrt(c.reduce((s, v) => s + v * v, 0));

  const hipoteses = [];
  for (let root = 0; root < 12; root++) {
    for (const q of QUALIDADES) {
      const pcs = q.intervalos.map(iv => (root + iv) % 12);
      const pesos = pcs.map((_, i) => PESO_POR_POSICAO[i]);
      const somaPesos = pesos.reduce((s, v) => s + v, 0);
      const template = pesos.map(p => p / somaPesos); // fração esperada por nota
      const normaT = Math.sqrt(template.reduce((s, v) => s + v * v, 0));

      let dentro = 0, dot = 0, faltando = 0;
      pcs.forEach((pc, i) => {
        dentro += c[pc];
        dot += c[pc] * template[i];
        faltando += Math.max(0, template[i] - c[pc]);
      });
      const fora = 1 - dentro;
      const cosseno = normaC > 0 ? dot / (normaC * normaT) : 0;

      // Cosseno diz "o formato bate"; fora/faltando punem acorde que explica
      // só metade do som ou que promete nota que não apareceu.
      let score = cosseno - 0.45 * fora - 0.35 * faltando;
      score -= 0.02 * (pcs.length - 3); // simplicidade: tríade > sétima no empate
      hipoteses.push({
        root,
        qualidade: q.qualidade,
        nome: MIC_NOTE_NAMES[root] + q.sufixo,
        confianca: clamp01(score),
        score,
      });
    }
  }
  hipoteses.sort((a, b) => b.score - a.score);

  const melhor = hipoteses[0];
  if (melhor.confianca < minConfianca) return null;
  // Ambiguidade de verdade é outra FUNDAMENTAL empatada. Mesma fundamental
  // com/sem sétima não é ambiguidade — é detalhe, e o score já desempatou.
  const rival = hipoteses.find(h => h.root !== melhor.root);
  if (rival && melhor.score - rival.score < margemMinima) return null;

  const alternativas = hipoteses.slice(0, 3).map(({ score, ...h }) => h);
  return { ...alternativas[0], alternativas };
}
