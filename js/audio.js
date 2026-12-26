// HARMONIC — motor de áudio (Web Audio, síntese real nota a nota, offline)
import { midiFreq } from './theory.js';

let ctx = null, master = null, wet = null, comp = null;
let volume = 0.8;
const active = new Set(); // fontes tocando (p/ stopAll)

export function ensureCtx() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.ratio.value = 2.5; comp.knee.value = 18;
  master = ctx.createGain(); master.gain.value = volume;
  // reverb gerado (impulso sintético) — sala pequena de igreja/estúdio
  const verb = ctx.createConvolver();
  const len = Math.floor(ctx.sampleRate * 1.8);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      lp += 0.18 * (white - lp); // impulso filtrado: sem chiado agudo
      d[i] = lp * 2.4 * Math.pow(1 - i / len, 2.6);
    }
  }
  verb.buffer = buf;
  wet = ctx.createGain(); wet.gain.value = 0.10;
  master.connect(comp); comp.connect(ctx.destination);
  const verbLp = ctx.createBiquadFilter();
  verbLp.type = 'lowpass'; verbLp.frequency.value = 3800;
  wet.connect(verb); verb.connect(verbLp); verbLp.connect(comp);
  return ctx;
}

export function setVolume(v) {
  volume = Math.max(0, Math.min(1, v));
  if (master) master.gain.setTargetAtTime(volume, ctx.currentTime, 0.05);
}
export const getVolume = () => volume;

// Fade suave do master (modo descanso) — retorna ao volume anterior depois
export function fadeMasterTo(v, seconds) {
  ensureCtx();
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
  master.gain.linearRampToValueAtTime(Math.max(0.0001, v), ctx.currentTime + seconds);
}
export function restoreMaster() { if (master) master.gain.setTargetAtTime(volume, ctx.currentTime, 0.1); }

function track(src) {
  active.add(src);
  src.onended = () => active.delete(src);
  return src;
}
export function stopAll() {
  for (const s of [...active]) { try { s.stop(); } catch (_) {} }
  active.clear();
  if (seqTimer) { clearTimeout(seqTimer); seqTimer = null; }
  seqToken++;
}

// Uma nota sintetizada conforme o timbre. when/dur em segundos (tempo do ctx).
function note(midi, when, dur, instrument, gainScale = 1, cents = 0) {
  const f = midiFreq(midi) * Math.pow(2, cents / 1200);
  const out = ctx.createGain();
  out.connect(master); out.connect(wet);
  const oscs = [];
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
      mk('triangle', f, 0.9); mk('sine', f * 2, 0.35); mk('sine', f * 3, 0.12); mk('sine', f * 4, 0.05);
      env(0.32, 0.005, 0.05, 0.25); break;
    }
    case 'pad': {
      const flt = ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 1400; flt.Q.value = 0.4;
      flt.connect(out);
      for (const det of [-6, 0, 6]) {
        const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det;
        const og = ctx.createGain(); og.gain.value = 0.16;
        o.connect(og); og.connect(flt); oscs.push(o);
      }
      env(0.30, Math.min(0.9, dur * 0.35), 0.26, Math.min(0.9, dur * 0.35)); break;
    }
    case 'organ': {
      // drawbars Hammond: subgrave 16', fundamental, oitava, quinta, superagudos
      mk('sine', f / 2, 0.38); mk('sine', f, 0.8); mk('sine', f * 2, 0.45);
      mk('sine', f * 3, 0.22); mk('sine', f * 4, 0.14); mk('sine', f * 6, 0.06); mk('sine', f * 8, 0.03);
      // Leslie: tremolo suave de amplitude
      const leslie = ctx.createOscillator(); leslie.frequency.value = 5.8;
      const leslieG = ctx.createGain(); leslieG.gain.value = 0.045;
      leslie.connect(leslieG); leslieG.connect(out.gain);
      track(leslie); leslie.start(when); leslie.stop(when + dur + 0.1);
      env(0.26, 0.03, 0.24, 0.12); break;
    }
    case 'strings': {
      const flt = ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 2600;
      flt.connect(out);
      const lfo = ctx.createOscillator(); lfo.frequency.value = 5.2;
      const lfoG = ctx.createGain(); lfoG.gain.value = 4; // cents de vibrato
      lfo.connect(lfoG); track(lfo);
      for (const det of [-5, 4]) {
        const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det;
        lfoG.connect(o.detune);
        const og = ctx.createGain(); og.gain.value = 0.14;
        o.connect(og); og.connect(flt); oscs.push(o);
      }
      lfo.start(when); lfo.stop(when + dur + 0.1);
      env(0.30, Math.min(0.45, dur * 0.3), 0.26, 0.3); break;
    }
    case 'guitar': {
      const flt = ctx.createBiquadFilter(); flt.type = 'lowpass';
      flt.frequency.setValueAtTime(3200, when);
      flt.frequency.exponentialRampToValueAtTime(700, when + Math.min(dur, 1.4));
      flt.connect(out);
      for (const [type, mult, g] of [['sawtooth', 1, 0.30], ['triangle', 2, 0.18], ['sine', 3, 0.06]]) {
        const o = ctx.createOscillator(); o.type = type; o.frequency.value = f * mult;
        const og = ctx.createGain(); og.gain.value = g;
        o.connect(og); og.connect(flt); oscs.push(o);
      }
      env(0.42, 0.004, 0.03, 0.2); break;
    }
    case 'bass': {
      mk('sine', f, 1.0); mk('triangle', f * 2, 0.25);
      env(0.5, 0.01, 0.30, 0.15); break;
    }
    default: { // piano
      mk('triangle', f, 0.9); mk('sine', f * 2, 0.3);
      env(0.32, 0.005, 0.05, 0.25);
    }
  }
  for (const o of oscs) { track(o); o.start(when); o.stop(when + dur + 0.15); }
}

export const INSTRUMENTS = [
  { id:'piano',   name:'Piano' },
  { id:'guitar',  name:'Violão' },
  { id:'organ',   name:'Órgão' },
  { id:'strings', name:'Cordas' },
  { id:'pad',     name:'Pad' },
  { id:'band',    name:'Banda completa' },
];

/** Toca um acorde (objeto de theory.chordFor/rawChord). */
export function playChord(chord, opts = {}) {
  ensureCtx();
  const when = opts.when ?? ctx.currentTime + 0.03;
  const dur = opts.dur ?? 2.2;
  const instrument = opts.instrument || 'piano';
  const withBass = opts.bass !== false;
  const strum = instrument === 'guitar' ? 0.045 : instrument === 'piano' ? 0.012 : 0;
  const notes = [...chord.notes].sort((a, b) => a - b);
  if (instrument === 'band') {
    notes.forEach((n, i) => note(n, when + i * 0.012, dur, 'piano', 0.85));
    notes.forEach(n => note(n, when, dur, 'pad', 0.45));
    if (withBass) note(chord.bass, when, dur, 'bass', 1);
  } else {
    notes.forEach((n, i) => note(n, when + i * strum, dur, instrument, 1));
    if (withBass) note(chord.bass, when, dur, instrument === 'pad' || instrument === 'organ' ? instrument : 'bass',
      instrument === 'pad' || instrument === 'organ' ? 0.8 : 0.9);
  }
  return when + dur;
}

export function playNote(midi, opts = {}) {
  ensureCtx();
  const when = opts.when ?? ctx.currentTime + 0.03;
  note(midi, when, opts.dur ?? 1.6, opts.instrument || 'piano', opts.gain ?? 1.1, opts.cents || 0);
  return when + (opts.dur ?? 1.6);
}

let seqTimer = null, seqToken = 0;

/**
 * Toca uma sequência de acordes. opts: { bpm, beatsPerChord, instrument, bass,
 * seventh..., onChord(index, chord), gapBeats }
 * Retorna { promise, cancel } — promise resolve true se tocou até o fim.
 */
export function playSequence(chords, opts = {}) {
  ensureCtx();
  const token = ++seqToken;
  const bpm = opts.bpm || 72;
  const beat = 60 / bpm;
  const beats = opts.beatsPerChord || 4;
  const chordDur = beat * beats;
  const start = ctx.currentTime + 0.06;
  chords.forEach((ch, i) => {
    playChord(ch, { when: start + i * chordDur, dur: chordDur * 1.02,
      instrument: opts.instrument, bass: opts.bass });
  });
  // callbacks visuais alinhados ao relógio de áudio
  if (opts.onChord) {
    chords.forEach((ch, i) => {
      const ms = (start + i * chordDur - ctx.currentTime) * 1000;
      setTimeout(() => { if (token === seqToken) opts.onChord(i, ch); }, Math.max(0, ms));
    });
  }
  let resolveFn;
  const promise = new Promise(r => { resolveFn = r; });
  seqTimer = setTimeout(() => { if (token === seqToken) resolveFn(true); },
    (start + chords.length * chordDur - ctx.currentTime) * 1000 + 60);
  return {
    promise,
    cancel() { if (token === seqToken) { stopAll(); resolveFn(false); } },
    totalSeconds: chords.length * chordDur,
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
  const t = ctx.currentTime + 0.03;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.16 * volume + 0.02, t + 0.12);
  g.gain.setValueAtTime(0.16 * volume + 0.02, t + dur - 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(peak); peak.connect(g); g.connect(comp);
  track(src); src.start(t); src.stop(t + dur + 0.1);
}
