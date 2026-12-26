// Testes do ouvido pelo microfone — rodar: node --test tests/ouvido-mic.test.mjs
// Tudo sintético: senoide com harmônicos imita voz/corda, espectro sintético
// imita o AnalyserNode. Nenhum microfone envolvido.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rms, detectPitchMic, freqToNote, chromaFromSpectrum, detectChord } from '../js/ouvido-mic.js';

const SR = 48000;

// Tom com harmônicos (fundamental + 2º + 3º + 4º caindo), tipo voz cantando.
function synthTone(freq, { amp = 0.5, n = 4096, harmonicos = [1, 0.5, 0.25, 0.12] } = {}) {
  const buf = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let v = 0;
    harmonicos.forEach((a, h) => { v += a * Math.sin(2 * Math.PI * freq * (h + 1) * i / SR); });
    buf[i] = amp * v;
  }
  return buf;
}

// Ruído determinístico (LCG) pra teste não depender de sorte.
function synthNoise(amp, n = 4096) {
  const buf = new Float32Array(n);
  let seed = 123456789;
  for (let i = 0; i < n; i++) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    buf[i] = amp * (seed / 1073741824 - 1);
  }
  return buf;
}

// Espectro de magnitudes lineares (formato AnalyserNode: fftSize/2 bins) de um
// acorde: cada nota vira picos gaussianos na fundamental e nos harmônicos
// (amplitude 1/h), como um instrumento de verdade vazando pros bins vizinhos.
function synthSpectrum(freqs, { fftSize = 8192, harmonicos = 8 } = {}) {
  const mags = new Float32Array(fftSize / 2);
  const hzPorBin = SR / fftSize;
  for (const f0 of freqs) {
    for (let h = 1; h <= harmonicos; h++) {
      const freq = f0 * h;
      if (freq > 6000) break;
      const centro = freq / hzPorBin, sigma = 1.5; // bins
      for (let i = Math.max(1, Math.floor(centro - 6)); i <= Math.min(mags.length - 1, Math.ceil(centro + 6)); i++) {
        mags[i] += (1 / h) * Math.exp(-((i - centro) ** 2) / (2 * sigma ** 2));
      }
    }
  }
  return { mags, fftSize };
}

const perto = (got, want, tolPct, msg) =>
  assert.ok(Math.abs(got - want) <= want * tolPct / 100, `${msg}: esperado ~${want}, veio ${got}`);

test('rms: silêncio é 0, senoide bate com amp/√2', () => {
  assert.equal(rms(new Float32Array(1024)), 0);
  assert.equal(rms([]), 0);
  perto(rms(synthTone(440, { harmonicos: [1] })), 0.5 / Math.SQRT2, 2, 'rms senoide');
});

test('detectPitchMic: 440 / 261.63 / 196 com harmônicos, erro < 1%', () => {
  for (const f of [440, 261.63, 196]) {
    perto(detectPitchMic(synthTone(f), SR), f, 1, `pitch ${f} Hz`);
  }
});

test('detectPitchMic: não cai pra oitava com 2º harmônico forte', () => {
  const buf = synthTone(196, { harmonicos: [1, 0.9, 0.4, 0.2] });
  perto(detectPitchMic(buf, SR), 196, 1, 'pitch 196 c/ harmônico forte');
});

test('detectPitchMic: silêncio e ruído baixinho retornam -1', () => {
  assert.equal(detectPitchMic(new Float32Array(4096), SR), -1);
  assert.equal(detectPitchMic(synthNoise(0.01), SR), -1); // rms ~0.006 < limiar
});

test('detectPitchMic: limiar de RMS é configurável', () => {
  const quieto = synthTone(330, { amp: 0.01 }); // rms abaixo do padrão 0.012
  assert.equal(detectPitchMic(quieto, SR), -1);
  perto(detectPitchMic(quieto, SR, { rmsMin: 0.001 }), 330, 1, 'pitch baixinho c/ rmsMin menor');
});

test('freqToNote: Lá4 exato, cents com sinal, null pra inválido', () => {
  const la = freqToNote(440);
  assert.deepEqual(
    { midi: la.midi, cents: la.cents, nome: la.nome, nomeCurto: la.nomeCurto, oitava: la.oitava },
    { midi: 69, cents: 0, nome: 'Lá', nomeCurto: 'A', oitava: 4 });
  assert.equal(freqToNote(261.63).nome, 'Dó');
  assert.equal(freqToNote(261.63).oitava, 4);
  assert.ok(freqToNote(445).cents > 15 && freqToNote(445).cents < 25, '445 Hz ~ +20 cents');
  assert.ok(freqToNote(435).cents < -15 && freqToNote(435).cents > -25, '435 Hz ~ -20 cents');
  assert.equal(freqToNote(0), null);
  assert.equal(freqToNote(-440), null);
  assert.equal(freqToNote(NaN), null);
});

test('chromaFromSpectrum: soma 1 e concentra nas notas do acorde', () => {
  const { mags, fftSize } = synthSpectrum([261.63, 329.63, 392.00]); // Dó-Mi-Sol
  const chroma = chromaFromSpectrum(mags, SR, fftSize);
  assert.equal(chroma.length, 12);
  perto(chroma.reduce((s, v) => s + v, 0), 1, 0.1, 'chroma soma ~1');
  const top3 = chroma.map((v, pc) => [v, pc]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(([, pc]) => pc);
  assert.deepEqual(top3.sort((a, b) => a - b), [0, 4, 7], 'top3 do chroma = Dó, Mi, Sol');
  assert.deepEqual(chromaFromSpectrum(new Float32Array(4096), SR, 8192), new Array(12).fill(0));
});

test('detectChord: espectro de Dó maior detecta Dó maior', () => {
  const { mags, fftSize } = synthSpectrum([261.63, 329.63, 392.00]);
  const r = detectChord(chromaFromSpectrum(mags, SR, fftSize));
  assert.ok(r, 'devia detectar algum acorde');
  assert.equal(r.nome, 'Dó maior');
  assert.equal(r.root, 0);
  assert.equal(r.qualidade, 'maior');
  assert.ok(r.confianca > 0.5 && r.confianca <= 1, `confiança plausível: ${r.confianca}`);
  assert.equal(r.alternativas.length, 3);
  assert.equal(r.alternativas[0].nome, r.nome);
});

test('detectChord: espectro de Lá menor detecta Lá menor', () => {
  const { mags, fftSize } = synthSpectrum([220.00, 261.63, 329.63]); // Lá-Dó-Mi
  const r = detectChord(chromaFromSpectrum(mags, SR, fftSize));
  assert.ok(r, 'devia detectar algum acorde');
  assert.equal(r.nome, 'Lá menor');
  assert.equal(r.root, 9);
  assert.equal(r.qualidade, 'menor');
});

test('detectChord: Sol7 detecta Sol7 (ou Sol maior, se a sétima sumir nos harmônicos)', () => {
  // Aceitamos os dois de propósito: a sétima (Fá) compete com harmônico do
  // Sol/Si/Ré, e em chroma de microfone real ela às vezes some. O que NÃO
  // pode é inventar outra fundamental.
  const { mags, fftSize } = synthSpectrum([196.00, 246.94, 293.66, 349.23]); // Sol-Si-Ré-Fá
  const r = detectChord(chromaFromSpectrum(mags, SR, fftSize));
  assert.ok(r, 'devia detectar algum acorde');
  assert.equal(r.root, 7);
  assert.ok(['7', 'maior'].includes(r.qualidade), `qualidade veio ${r.qualidade} (${r.nome})`);
});

test('detectChord: chroma vazio ou chapado (tudo igual) retorna null', () => {
  assert.equal(detectChord(new Array(12).fill(0)), null);
  assert.equal(detectChord(new Array(12).fill(1 / 12)), null);
  assert.equal(detectChord(null), null);
});

test('detectChord: alternativas vêm ordenadas por confiança', () => {
  const { mags, fftSize } = synthSpectrum([261.63, 329.63, 392.00]);
  const r = detectChord(chromaFromSpectrum(mags, SR, fftSize));
  const confs = r.alternativas.map(a => a.confianca);
  assert.deepEqual(confs, [...confs].sort((a, b) => b - a));
});
