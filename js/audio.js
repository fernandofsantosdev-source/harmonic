// HARMONIC — motor de áudio (Web Audio, síntese real nota a nota, offline)
import { midiFreq, voiceLeadSequence } from './theory.js';

let ctx = null, master = null, wet = null, comp = null, limiter = null;
let volume = 0.8;
// Headroom: o master nunca passa disto, mesmo com volume no máximo.
// Antes: master 0.8 e pico teórico da banda ~1,9 antes do compressor
// (que era gentil, não limiter) = clipping/distorção = o "ruído".
const MASTER_MAX = 0.58;
let modoLeve = false;        // detectado na criação do ctx ou por degradação
let modoLeveForcado = null;  // só p/ teste (null = automático)

/**
 * Aparelho fraco? Critérios conservadores: poucos núcleos, pouca RAM
 * (deviceMemory, quando o navegador expõe), celular modesto ou
 * sampleRate alto (convolver e osciladores custam proporcionalmente).
 */
export function detectarAparelhoFraco({ cores, memoriaGB, movel, sampleRate } = {}) {
  if (cores != null && cores <= 4) return true;
  if (memoriaGB != null && memoriaGB <= 3) return true;
  if (movel && cores != null && cores <= 6 && memoriaGB != null && memoriaGB <= 4) return true;
  if (sampleRate != null && sampleRate > 48000) return true;
  return false;
}
function detectarModoLeve() {
  if (modoLeveForcado != null) return modoLeveForcado;
  try {
    const nav = typeof navigator !== 'undefined' ? navigator : {};
    return detectarAparelhoFraco({
      cores: nav.hardwareConcurrency,
      memoriaGB: nav.deviceMemory,
      movel: /Android|iPhone|iPad|Mobile/i.test(nav.userAgent || ''),
      sampleRate: ctx ? ctx.sampleRate : undefined,
    });
  } catch (_) { return false; }
}
/** Estado do motor p/ diagnóstico: { leve, sampleRate, vozes, masterMax } */
export function modoAudio() {
  return { leve: modoLeve, sampleRate: ctx ? ctx.sampleRate : null,
    vozes: activeVoices.size, masterMax: MASTER_MAX };
}
// Degradação em tempo real: se o scheduler atrasar feio 2x seguidas
// (thread de áudio/CPU saturada), entra no modo leve e desliga o reverb.
let atrasosSeguidos = 0;
function registrarAtrasoScheduler(ms) {
  if (modoLeve || modoLeveForcado != null) return;
  atrasosSeguidos = ms > 190 ? atrasosSeguidos + 1 : 0;
  if (atrasosSeguidos >= 2) {
    modoLeve = true;
    if (wet && ctx) { try { wet.gain.setTargetAtTime(0, ctx.currentTime, 0.1); } catch (_) {} }
  }
}
const activeVoices = new Set(); // vozes tocando/agendadas (p/ stopAll com fade)

// Trim por timbre: iguala o volume percebido entre instrumentos.
// (piano tem pico alto e decai; pad/organ/strings sustentam — por isso o
// pico deles fica abaixo do piano, mas o nível sustentado se aproxima.)
const INSTRUMENT_TRIM = {
  piano: 1.0, guitar: 1.12, organ: 0.52, strings: 1.55, pad: 1.2, bass: 0.75,
};
// Pico de envelope e soma dos ganhos dos osciladores por timbre — base do
// cálculo de pico teórico (harness em tests/audio-leve.test.mjs). Se mexer
// num ganho em note(), atualiza aqui junto.
const TIMBRE_PICO = {
  piano:   { peak: 0.24, soma: 1.37, somaLeve: 1.25 },
  guitar:  { peak: 0.40, soma: 0.54, somaLeve: 0.48 },
  organ:   { peak: 0.26, soma: 1.85, somaLeve: 1.25 },
  strings: { peak: 0.30, soma: 0.28, somaLeve: 0.16 },
  pad:     { peak: 0.30, soma: 0.44, somaLeve: 0.26 },
  bass:    { peak: 0.45, soma: 1.25, somaLeve: 1.0 },
};

export function ensureCtx() {
  if (ctx) { if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(() => {}); return ctx; }
  // latencyHint 'playback': buffer maior = menos underrun (o "piscando/
  // falhando") em WebView modesto; latência extra é irrelevante p/ treino.
  try { ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback' }); }
  catch (_) { ctx = new (window.AudioContext || window.webkitAudioContext)(); }
  modoLeve = detectarModoLeve();
  // Cadeia: master (headroom) -> highpass 28Hz (tira DC/rumble) ->
  // compressor gentil -> LIMITER de verdade -> destino. O limiter é o
  // que garante que pico somado de acorde+cauda+reverb não vire clipping.
  master = ctx.createGain(); master.gain.value = volume * MASTER_MAX;
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 28; hp.Q.value = 0.5;
  comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -18; comp.ratio.value = 2; comp.knee.value = 24;
  comp.attack.value = 0.012; comp.release.value = 0.35;
  limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -3; limiter.ratio.value = 20; limiter.knee.value = 0;
  limiter.attack.value = 0.002; limiter.release.value = 0.18;
  master.connect(hp); hp.connect(comp); comp.connect(limiter); limiter.connect(ctx.destination);
  wet = ctx.createGain();
  if (!modoLeve) {
    // Reverb gerado curto e normalizado — só fora do modo leve: convolver
    // é o nó mais caro da cadeia em aparelho fraco. Impulso com pico
    // normalizado (antes o ganho do impulso era chute e somava no pico).
    const verb = ctx.createConvolver();
    const len = Math.floor(ctx.sampleRate * 0.8);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let lp = 0, pico = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      lp += 0.18 * (white - lp);
      d[i] = lp * Math.pow(1 - i / len, 2.6);
      pico = Math.max(pico, Math.abs(d[i]));
    }
    const norm = pico > 0 ? 0.45 / pico : 1;
    for (let i = 0; i < len; i++) d[i] *= norm;
    verb.buffer = buf;
    wet.gain.value = 0.055;
    const verbLp = ctx.createBiquadFilter();
    verbLp.type = 'lowpass'; verbLp.frequency.value = 3200;
    wet.connect(verb); verb.connect(verbLp); verbLp.connect(comp);
  } else {
    wet.gain.value = 0; // sem convolver: wet vira beco sem saída silencioso
  }
  return ctx;
}

export function setVolume(v) {
  volume = Math.max(0, Math.min(1, v));
  if (master) master.gain.setTargetAtTime(volume * MASTER_MAX, ctx.currentTime, 0.05);
}
export const getVolume = () => volume;

// Fade suave do master (modo descanso) — retorna ao volume anterior depois
export function fadeMasterTo(v, seconds) {
  ensureCtx();
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
  master.gain.linearRampToValueAtTime(Math.max(0.0001, Math.min(v, MASTER_MAX)), ctx.currentTime + seconds);
}
export function restoreMaster() { if (master) master.gain.setTargetAtTime(volume * MASTER_MAX, ctx.currentTime, 0.1); }

// Registra uma voz (gain de saída + fontes + gains de modulação, ex. Leslie)
// p/ o stopAll conseguir fazer fade em vez de cortar seco.
const MAX_VOICES = 30; // teto duro normal; no modo leve cai pra 16 (ver registerVoice)
const maxVoices = () => modoLeve ? 16 : MAX_VOICES;
function registerVoice(out, sources, modGains = []) {
  if (activeVoices.size >= maxVoices()) {
    // rouba a voz mais antiga com fade curto em vez de empilhar nós
    const oldest = [...activeVoices].find(v => !v.fading);
    if (oldest && ctx) {
      oldest.fading = true;
      activeVoices.delete(oldest); // sai do teto já; o fade é só sonoro
      try {
        oldest.out.gain.cancelScheduledValues(ctx.currentTime);
        oldest.out.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.02);
      } catch (_) {}
      for (const src of oldest.sources) { try { src.stop(ctx.currentTime + 0.09); } catch (_) {} }
    }
  }
  const voice = { out, sources, modGains, fading: false, remaining: sources.length };
  for (const s of sources) {
    s.onended = () => {
      if (--voice.remaining <= 0) {
        activeVoices.delete(voice);
        try { out.disconnect(); } catch (_) {} // libera a cadeia p/ GC
      }
    };
  }
  activeVoices.add(voice);
  return voice;
}
export const __test = { activeVoiceCount: () => activeVoices.size, MAX_VOICES,
  maxVoices, MASTER_MAX, TIMBRE_PICO, INSTRUMENT_TRIM,
  forcarModoLeve(v) { modoLeveForcado = v; },
  reiniciar() { ctx = null; master = null; wet = null; comp = null; limiter = null;
    activeVoices.clear(); modoLeve = false; atrasosSeguidos = 0; sampleCache.clear(); samplePedidos.clear(); },
  picoTeorico,
  raizMaisPerto: midi => raizMaisPerto(midi),
  get sampleCache() { return sampleCache; } };

/** Para tudo com fade-out rápido (padrão 80ms) — sem clique de corte seco. */
export function stopAll(fadeSeconds = 0.08) {
  if (seqTimer) { clearInterval(seqTimer); seqTimer = null; }
  seqToken++;
  if (seqResolve) { const r = seqResolve; seqResolve = null; r(false); }
  if (!ctx) { activeVoices.clear(); return; }
  const fade = Math.min(0.2, Math.max(0.03, fadeSeconds));
  const t = ctx.currentTime;
  for (const v of [...activeVoices]) {
    if (v.fading) continue;
    v.fading = true;
    try {
      // cancela o envelope futuro e decai a partir do valor atual;
      // voz ainda não iniciada está em 0.0001 (gain inicial), então não vaza
      v.out.gain.cancelScheduledValues(t);
      v.out.gain.setTargetAtTime(0.0001, t, fade / 3.5);
      // Leslie/modulação somada ao gain também precisa zerar, senão sobra tremolo
      for (const mg of v.modGains) {
        mg.gain.cancelScheduledValues(t);
        mg.gain.setTargetAtTime(0, t, fade / 3.5);
      }
    } catch (_) {}
    for (const s of v.sources) { try { s.stop(t + fade + 0.03); } catch (_) {} }
    setTimeout(() => activeVoices.delete(v), (fade + 0.3) * 1000);
  }
}

// Uma nota sintetizada conforme o timbre. when/dur em segundos (tempo do ctx).
function note(midi, when, dur, instrument, gainScale = 1, cents = 0) {
  const f = midiFreq(midi) * Math.pow(2, cents / 1200);
  gainScale *= INSTRUMENT_TRIM[instrument] ?? 1;
  const out = ctx.createGain();
  out.gain.value = 0.0001; // silêncio até o envelope começar (stopAll não vaza)
  out.connect(master); out.connect(wet);
  const oscs = [], modSources = [], modGains = [];
  const mk = (type, freq, g) => {
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq;
    const og = ctx.createGain(); og.gain.value = g;
    o.connect(og); og.connect(out); oscs.push(o); return o;
  };
  const env = (peak, attack, decayTo, releaseAt) => {
    out.gain.setValueAtTime(0.0001, when);
    out.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak * gainScale), when + attack);
    if (decayTo != null) out.gain.exponentialRampToValueAtTime(Math.max(0.0002, decayTo * gainScale), when + dur * 0.7);
    out.gain.setValueAtTime(Math.max(0.0002, (decayTo ?? peak) * gainScale), Math.max(when + attack, when + dur - releaseAt));
    out.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  };
  switch (instrument) {
    case 'piano': {
      mk('triangle', f, 0.9); mk('sine', f * 2, 0.35);
      if (!modoLeve) mk('sine', f * 3, 0.12);
      env(0.24, 0.012, 0.05, 0.25); break;
    }
    case 'pad': {
      const flt = ctx.createBiquadFilter(); flt.type = 'lowpass';
      flt.frequency.value = modoLeve ? 1100 : 1400; flt.Q.value = 0.4;
      flt.connect(out);
      for (const det of modoLeve ? [0] : [-6, 6]) {
        const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det;
        const og = ctx.createGain(); og.gain.value = modoLeve ? 0.26 : 0.22;
        o.connect(og); og.connect(flt); oscs.push(o);
      }
      env(0.30, Math.min(0.35, dur * 0.2), 0.26, Math.min(0.9, dur * 0.35)); break;
    }
    case 'organ': {
      // drawbars Hammond: subgrave 16', fundamental, oitava, quinta, superagudos
      if (modoLeve) { mk('sine', f, 0.8); mk('sine', f * 2, 0.45); }
      else {
        mk('sine', f / 2, 0.38); mk('sine', f, 0.8); mk('sine', f * 2, 0.45);
        mk('sine', f * 3, 0.22);
        // Leslie: tremolo suave de amplitude (fora do modo leve)
        const leslie = ctx.createOscillator(); leslie.frequency.value = 5.8;
        const leslieG = ctx.createGain(); leslieG.gain.value = 0.03;
        leslie.connect(leslieG); leslieG.connect(out.gain);
        modSources.push(leslie); modGains.push(leslieG);
        leslie.start(when); leslie.stop(when + dur + 0.1);
      }
      env(0.26, 0.03, 0.24, 0.12); break;
    }
    case 'strings': {
      const flt = ctx.createBiquadFilter(); flt.type = 'lowpass';
      flt.frequency.value = modoLeve ? 1800 : 2600;
      flt.connect(out);
      let lfo = null, lfoG = null;
      if (!modoLeve) {
        lfo = ctx.createOscillator(); lfo.frequency.value = 5.2;
        lfoG = ctx.createGain(); lfoG.gain.value = 4; // cents de vibrato
        lfo.connect(lfoG); modSources.push(lfo);
      }
      for (const det of modoLeve ? [0] : [-5, 4]) {
        const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det;
        if (lfoG) lfoG.connect(o.detune);
        const og = ctx.createGain(); og.gain.value = modoLeve ? 0.16 : 0.14;
        o.connect(og); og.connect(flt); oscs.push(o);
      }
      if (lfo) { lfo.start(when); lfo.stop(when + dur + 0.1); }
      env(0.30, Math.min(0.22, dur * 0.15), 0.26, 0.3); break;
    }
    case 'guitar': {
      const flt = ctx.createBiquadFilter(); flt.type = 'lowpass';
      flt.frequency.setValueAtTime(3200, when);
      flt.frequency.exponentialRampToValueAtTime(700, when + Math.min(dur, 1.4));
      flt.connect(out);
      for (const [type, mult, g] of modoLeve
        ? [['sawtooth', 1, 0.30], ['triangle', 2, 0.18]]
        : [['sawtooth', 1, 0.30], ['triangle', 2, 0.18], ['sine', 3, 0.06]]) {
        const o = ctx.createOscillator(); o.type = type; o.frequency.value = f * mult;
        const og = ctx.createGain(); og.gain.value = g;
        o.connect(og); og.connect(flt); oscs.push(o);
      }
      env(0.40, 0.010, 0.03, 0.2); break;
    }
    case 'bass': {
      mk('sine', f, 1.0); if (!modoLeve) mk('triangle', f * 2, 0.25);
      env(0.45, 0.015, 0.27, 0.15); break;
    }
    default: { // piano
      mk('triangle', f, 0.9); mk('sine', f * 2, 0.35);
      env(0.24, 0.012, 0.05, 0.25);
    }
  }
  registerVoice(out, [...oscs, ...modSources], modGains);
  for (const o of oscs) { o.start(when); o.stop(when + dur + 0.15); }
}

export const INSTRUMENTS = [
  { id:'piano',   name:'Piano' },
  { id:'piano-real', name:'Piano real (amostra)' },
  { id:'guitar',  name:'Violão' },
  { id:'violao-real', name:'Violão real (amostra)' },
  { id:'organ',   name:'Órgão' },
  { id:'strings', name:'Cordas' },
  { id:'pad',     name:'Pad' },
  { id:'band',    name:'Banda completa' },
];

// ---------- amostras (piano/violão "real") ----------
// Amostras renderizadas por síntese física (tools/gerar-amostras.mjs,
// sem licença de terceiros), 9 raízes a cada 6 semitons em samples/.
// Decodificação PREGUIÇOSA: só baixa/decodifica a raiz quando ela é
// pedida; enquanto não carrega (ou se falhar/offline sem cache), toca o
// timbre sintetizado equivalente — nunca trava esperando sample.
const SAMPLE_RAIZES = [33, 39, 45, 51, 57, 63, 69, 75, 81];
const sampleCache = new Map();   // 'piano-57' -> AudioBuffer
const samplePedidos = new Set(); // em voo (não pede duas vezes)
const raizMaisPerto = midi => SAMPLE_RAIZES.reduce((a, b) =>
  Math.abs(b - midi) < Math.abs(a - midi) ? b : a);
function carregarSample(tipo, raiz) {
  const chave = `${tipo}-${raiz}`;
  if (sampleCache.has(chave) || samplePedidos.has(chave)) return;
  if (typeof fetch === 'undefined' || !ctx || !ctx.decodeAudioData) return;
  samplePedidos.add(chave);
  fetch(`samples/${chave}.ogg`)
    .then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .then(buf => ctx.decodeAudioData(buf))
    .then(decodificado => { sampleCache.set(chave, decodificado); })
    .catch(() => {}) // sem sample: fallback sintetizado segue valendo
    .finally(() => samplePedidos.delete(chave));
}
/** Pré-carrega as raízes centrais (chamar numa interação, não no boot). */
export function precarregarSamples() {
  ensureCtx();
  for (const tipo of ['piano', 'violao'])
    for (const raiz of [45, 57, 69]) carregarSample(tipo, raiz);
}
function notaSample(tipo, midi, when, dur, gainScale) {
  const raiz = raizMaisPerto(midi);
  const buffer = sampleCache.get(`${tipo}-${raiz}`);
  if (!buffer) { carregarSample(tipo, raiz); return false; }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.playbackRate.value = Math.pow(2, (midi - raiz) / 12);
  const out = ctx.createGain();
  const pico = (tipo === 'piano' ? 0.34 : 0.35) * gainScale;
  out.gain.setValueAtTime(0.0001, when);
  out.gain.exponentialRampToValueAtTime(Math.max(0.0002, pico), when + 0.008);
  out.gain.setValueAtTime(Math.max(0.0002, pico), Math.max(when + 0.01, when + dur - 0.18));
  out.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  src.connect(out); out.connect(master); out.connect(wet);
  registerVoice(out, [src]);
  src.start(when); src.stop(when + dur + 0.1);
  return true;
}

/**
 * Toca um acorde (objeto de theory.chordFor/rawChord/minorChord).
 * opts: { when, dur, instrument, bass, gain }.
 * Ganho normalizado pelo nº de notas (potência constante): acorde de 4 notas
 * não estoura nem some em relação à tríade; o baixo mantém nível próprio.
 */
export function playChord(chord, opts = {}) {
  ensureCtx();
  const when = Math.max(opts.when ?? 0, ctx.currentTime + 0.03);
  const dur = opts.dur ?? 2.2;
  const instrument = opts.instrument || 'piano';
  const withBass = opts.bass !== false;
  const strum = instrument === 'guitar' ? 0.045 : instrument === 'piano' ? 0.012 : 0;
  const notes = [...chord.notes].sort((a, b) => a - b);
  const userGain = opts.gain ?? 1;
  const countGain = Math.min(0.95, Math.max(0.58, Math.sqrt(2.2 / Math.max(1, notes.length))));
  const g = userGain * countGain;
  if (instrument === 'piano-real' || instrument === 'violao-real') {
    const tipo = instrument === 'piano-real' ? 'piano' : 'violao';
    const fallback = tipo === 'piano' ? 'piano' : 'guitar';
    const strumReal = tipo === 'violao' ? 0.045 : 0.012;
    notes.forEach((n, i) => {
      if (!notaSample(tipo, n, when + i * strumReal, dur, g))
        note(n, when + i * strumReal, dur, fallback, g);
    });
    if (withBass && !notaSample(tipo, chord.bass, when, dur, 0.8 * userGain))
      note(chord.bass, when, dur, 'bass', 0.75 * userGain);
  } else if (instrument === 'band') {
    notes.forEach((n, i) => note(n, when + i * 0.012, dur, 'piano', 0.72 * g));
    if (!modoLeve) notes.forEach(n => note(n, when, dur, 'pad', 0.32 * g));
    if (withBass) note(chord.bass, when, dur, 'bass', 0.75 * userGain);
  } else {
    notes.forEach((n, i) => note(n, when + i * strum, dur, instrument, g));
    if (withBass) note(chord.bass, when, dur, instrument === 'pad' || instrument === 'organ' ? instrument : 'bass',
      (instrument === 'pad' || instrument === 'organ' ? 0.85 : 0.75) * userGain);
  }
  return when + dur;
}

export function playNote(midi, opts = {}) {
  ensureCtx();
  const when = Math.max(opts.when ?? 0, ctx.currentTime + 0.03);
  const inst = opts.instrument || 'piano';
  if ((inst === 'piano-real' || inst === 'violao-real') && !opts.cents) {
    const tipo = inst === 'piano-real' ? 'piano' : 'violao';
    if (notaSample(tipo, midi, when, opts.dur ?? 1.6, (opts.gain ?? 1.1) * 0.8))
      return when + (opts.dur ?? 1.6);
    note(midi, when, opts.dur ?? 1.6, tipo === 'piano' ? 'piano' : 'guitar', opts.gain ?? 1.1, 0);
  } else {
    note(midi, when, opts.dur ?? 1.6, inst, opts.gain ?? 1.1, opts.cents || 0);
  }
  return when + (opts.dur ?? 1.6);
}

let seqTimer = null, seqToken = 0, seqResolve = null;

/**
 * Pico teórico de saída (antes do limiter) de um acorde de nNotas + baixo,
 * já com master no máximo, ganho por contagem e fator de sobreposição da
 * cauda do acorde anterior (por timbre; menor no leve). É o teto
 * pessimista se todos os picos alinharem — tem que ficar abaixo de ~0,95.
 */
function picoTeorico(instrument, nNotas = 4, leve = modoLeve) {
  const countGain = Math.min(0.95, Math.max(0.58, Math.sqrt(2.2 / Math.max(1, nNotas))));
  const picoNota = (inst, ganho) => {
    const t = TIMBRE_PICO[inst];
    return t.peak * (INSTRUMENT_TRIM[inst] ?? 1) * (leve ? t.somaLeve : t.soma) * ganho;
  };
  let soma;
  if (instrument === 'piano-real' || instrument === 'violao-real') {
    const pico = instrument === 'piano-real' ? 0.34 : 0.35;
    soma = nNotas * pico * countGain + pico * 0.8;
    return soma * MASTER_MAX * 1.18;
  }
  if (instrument === 'band') {
    soma = nNotas * picoNota('piano', 0.72 * countGain)
      + (leve ? 0 : nNotas * picoNota('pad', 0.32 * countGain))
      + picoNota('bass', 0.75);
  } else if (instrument === 'pad' || instrument === 'organ') {
    soma = nNotas * picoNota(instrument, countGain) + picoNota(instrument, 0.85);
  } else {
    soma = nNotas * picoNota(instrument, countGain) + picoNota('bass', 0.75);
  }
  // Sobreposição da cauda: piano/violão decaem rápido (cauda ~18%),
  // sustentados (órgão/pad/cordas) seguram mais; no leve a cauda é curta.
  const sobreposicao = leve ? 1.12
    : { piano: 1.18, guitar: 1.18, band: 1.25 }[instrument] ?? 1.35;
  return soma * MASTER_MAX * sobreposicao;
}

/**
 * Toca uma sequência de acordes. opts: { bpm, beatsPerChord, instrument, bass,
 * gain, onChord(index, chord), voiceLead, voiceLeadOpts }
 * Condução de vozes automática (theory.voiceLeadSequence): vozes superiores
 * se movem o mínimo, notas comuns paradas, baixo na fundamental em registro
 * grave. Desligue com voiceLead:false onde a posição/inversão exata é o
 * conteúdo do exercício (ex.: reconhecer inversões). Sequências de nota única
 * (melodia) nunca são conduzidas. onChord recebe o acorde como tocado.
 * Retorna { promise, cancel, totalSeconds, chords } — promise resolve true
 * se tocou até o fim; chords é a sequência efetivamente tocada.
 */
export function playSequence(chords, opts = {}) {
  ensureCtx();
  if (seqTimer) { clearInterval(seqTimer); seqTimer = null; }
  if (seqResolve) { const r = seqResolve; seqResolve = null; r(false); }
  const token = ++seqToken;
  const seq = (opts.voiceLead === false || chords.length < 2 ||
      chords.some(c => !c || !Array.isArray(c.notes) || c.notes.length < 2))
    ? chords
    : voiceLeadSequence(chords, opts.voiceLeadOpts);
  const bpm = opts.bpm || 72;
  const beat = 60 / bpm;
  const beats = opts.beatsPerChord || 4;
  const chordDur = beat * beats;
  const start = ctx.currentTime + 0.08;
  // Cauda/crossfade: o acorde sustenta e só libera DEPOIS do próximo entrar.
  // Antes o envelope zerava exatamente na troca (+ ataque lento do pad) e o
  // ouvido ouvia um buraco/piscada entre acordes.
  const tail = modoLeve ? Math.min(0.35, chordDur * 0.18)
    : Math.min(0.7, Math.max(0.3, chordDur * 0.26));
  // Lookahead scheduler: timer só acorda; quem manda é ctx.currentTime.
  // Agenda só os acordes dos próximos 0,4s — sequência longa não cria
  // milhares de nós de uma vez (GC/CPU = falha em aparelho modesto) e
  // nenhum acorde nasce no passado nem fora do compasso.
  let nextIdx = 0, cbIdx = 0, ultimoTick = Date.now();
  let resolveFn;
  const promise = new Promise(r => { resolveFn = r; });
  seqResolve = resolveFn;
  const tick = () => {
    if (token !== seqToken) return;
    const agoraMs = Date.now();
    registrarAtrasoScheduler(agoraMs - ultimoTick);
    ultimoTick = agoraMs;
    const horizon = ctx.currentTime + 0.4;
    while (nextIdx < seq.length && start + nextIdx * chordDur < horizon) {
      const i = nextIdx++;
      playChord(seq[i], { when: start + i * chordDur, dur: chordDur + tail,
        instrument: opts.instrument, bass: opts.bass, gain: opts.gain });
    }
    if (opts.onChord) {
      while (cbIdx < seq.length && start + cbIdx * chordDur <= ctx.currentTime + 0.02) {
        const i = cbIdx++;
        try { opts.onChord(i, seq[i]); } catch (_) {}
      }
    }
    if (ctx.currentTime >= start + seq.length * chordDur) {
      clearInterval(seqTimer); seqTimer = null;
      if (seqResolve === resolveFn) seqResolve = null;
      resolveFn(true);
    }
  };
  tick();
  seqTimer = setInterval(tick, 70);
  return {
    promise,
    cancel() { if (token === seqToken) stopAll(); },
    totalSeconds: seq.length * chordDur,
    chords: seq,
  };
}

export const now = () => (ctx ? ctx.currentTime : 0);

/** Ruído rosa aprox. com reforço numa faixa (golden ears de estúdio). */
export function playNoiseBand(freq, dur = 2.4) {
  ensureCtx();
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let b0=0,b1=0,b2=0;
  for (let i=0;i<len;i++){
    const w = Math.random()*2-1;
    b0 = 0.997*b0 + 0.029*w; b1 = 0.985*b1 + 0.032*w; b2 = 0.95*b2 + 0.048*w;
    d[i] = (b0+b1+b2+w*0.05) * 2.2;
  }
  const src = ctx.createBufferSource(); src.buffer = buf;
  const peak = ctx.createBiquadFilter();
  peak.type = 'peaking'; peak.frequency.value = freq; peak.Q.value = 1.1; peak.gain.value = 14;
  const g = ctx.createGain();
  g.gain.value = 0.0001;
  const t = ctx.currentTime + 0.03;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.10 * volume + 0.015, t + 0.12);
  g.gain.setValueAtTime(0.10 * volume + 0.015, t + dur - 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(peak); peak.connect(g); g.connect(comp);
  registerVoice(g, [src]);
  src.start(t); src.stop(t + dur + 0.1);
}

// ---------- MEDIA SESSION (tela de bloqueio / notificação de mídia) ----------
// Tudo protegido: sem navigator.mediaSession (Node/jsdom/navegador antigo)
// as funções viram no-op e retornam false, sem lançar.
const mediaSession = () => {
  try {
    return (typeof navigator !== 'undefined' && 'mediaSession' in navigator)
      ? navigator.mediaSession : null;
  } catch (_) { return null; }
};

/**
 * Define o "tocando agora". setNowPlaying({ title, artist, album, artwork })
 * ou setNowPlaying(null) p/ limpar. Retorna true se aplicou.
 */
export function setNowPlaying(info) {
  const ms = mediaSession();
  if (!ms) return false;
  try {
    if (info == null) { ms.metadata = null; return true; }
    if (typeof MediaMetadata === 'undefined') return false;
    ms.metadata = new MediaMetadata({
      title: info.title || 'HARMONIC',
      artist: info.artist || 'HARMONIC',
      album: info.album || 'HARMONIC — percepção harmônica',
      ...(info.artwork ? { artwork: info.artwork } : {}),
    });
    return true;
  } catch (_) { return false; }
}

/** setPlaybackState('playing' | 'paused' | 'none'). Retorna true se aplicou. */
export function setPlaybackState(state) {
  const ms = mediaSession();
  if (!ms || !['playing', 'paused', 'none'].includes(state)) return false;
  try { ms.playbackState = state; return true; } catch (_) { return false; }
}

/**
 * Handlers dos botões de mídia do sistema: setMediaHandlers({ play, pause,
 * stop, previoustrack, nexttrack }). Callback ausente/null remove o handler.
 * Ações não suportadas pelo navegador são ignoradas. Retorna true se há
 * MediaSession (mesmo que alguma ação individual falhe).
 */
export function setMediaHandlers(handlers = {}) {
  const ms = mediaSession();
  if (!ms) return false;
  for (const action of ['play', 'pause', 'stop', 'previoustrack', 'nexttrack']) {
    if (!(action in handlers)) continue;
    try { ms.setActionHandler(action, handlers[action] || null); } catch (_) {}
  }
  return true;
}
