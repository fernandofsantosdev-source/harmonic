// Gera as amostras de "piano real"/"violão real" por síntese física
// offline (modal inarmônico p/ piano, Karplus-Strong p/ violão).
// Honestidade: NÃO são gravações de instrumento real — são amostras
// renderizadas por modelo físico, geradas por este script (sem licença
// de terceiros). Uso: node tools/gerar-amostras.mjs  (requer ffmpeg
// p/ codificar OGG; sem ffmpeg, deixa os WAV em samples/).
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const SR = 44100;
const RAIZES = [33, 39, 45, 51, 57, 63, 69, 75, 81]; // a cada 6 semitons, transpõe ±3
const freq = midi => 440 * Math.pow(2, (midi - 69) / 12);
// PRNG determinístico (mesma amostra a cada geração)
let seed = 1234567;
const rand = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff * 2 - 1;

function piano(midi, dur = 3.2) {
  const f0 = freq(midi), n = Math.floor(SR * dur), out = new Float32Array(n);
  // Inarmonicidade da corda de piano: parciais esticados (B maior no grave)
  const B = 0.0004 * Math.pow(2, (60 - midi) / 18);
  const parciais = [];
  for (let k = 1; k <= 14; k++) {
    const fk = k * f0 * Math.sqrt(1 + B * k * k);
    if (fk > SR * 0.45) break;
    // amplitude: martelo macio corta agudos; decaimento mais rápido no agudo
    const amp = Math.pow(1 / k, 1.35) * Math.exp(-k * f0 / 9000);
    const tau = Math.min(2.8, 0.35 + 90 / (f0 * Math.pow(k, 0.7)));
    parciais.push({ fk, amp, tau, fase: rand() * 0.3 });
  }
  // ressonâncias do tampo (modos fixos, fracos)
  const tampo = [98, 147, 196, 262, 392].map(f => ({ fk: f, amp: 0.012, tau: 0.5, fase: 0 }));
  let lpRuido = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let v = 0;
    for (const p of [...parciais, ...tampo])
      v += p.amp * Math.sin(2 * Math.PI * p.fk * t + p.fase) * Math.exp(-t / p.tau);
    // ruído do martelo nos primeiros 25 ms, filtrado
    if (t < 0.025) { lpRuido += 0.25 * (rand() - lpRuido); v += lpRuido * 0.10 * (1 - t / 0.025); }
    // ataque de 3 ms sem clique + fade final
    const ataque = Math.min(1, t / 0.003);
    const fade = t > dur - 0.25 ? (dur - t) / 0.25 : 1;
    out[i] = v * ataque * fade;
  }
  return out;
}

function violao(midi, dur = 2.6) {
  const f0 = freq(midi), n = Math.floor(SR * dur), out = new Float32Array(n);
  // Karplus-Strong estendido: linha de atraso + média (perda) + fator de
  // brilho; excitação com pente da posição da palheta (corta harmônicos).
  const N = Math.round(SR / f0);
  const linha = new Float32Array(N);
  const posPalheta = 0.22; // fração do comprimento da corda
  let lp = 0;
  for (let i = 0; i < N; i++) {
    lp += 0.35 * (rand() - lp);
    linha[i] = lp - (i / N > posPalheta ? 0.55 * lp : 0);
  }
  const perda = Math.min(0.996, 0.982 + 900 / (f0 * 40)); // grave sustenta mais
  let idx = 0, anterior = 0;
  // corpo do violão: dois modos graves ressonando junto
  let corpo1 = 0, corpo2 = 0;
  for (let i = 0; i < n; i++) {
    const atual = linha[idx];
    const proximo = linha[(idx + 1) % N];
    linha[idx] = perda * 0.5 * (atual + proximo);
    idx = (idx + 1) % N;
    corpo1 += 0.012 * (atual - corpo1) * Math.sin(2 * Math.PI * 98 / SR) * 8;
    corpo2 += 0.010 * (atual - corpo2) * Math.sin(2 * Math.PI * 196 / SR) * 8;
    const t = i / SR;
    const fade = t > dur - 0.2 ? (dur - t) / 0.2 : 1;
    out[i] = (atual * 0.92 + corpo1 * 0.25 + corpo2 * 0.15) * Math.min(1, t / 0.002) * fade;
    anterior = atual;
  }
  return out;
}

function escreverWav(caminho, amostras) {
  let pico = 0;
  for (const v of amostras) pico = Math.max(pico, Math.abs(v));
  const ganho = pico > 0 ? 0.89 / pico : 1;
  const buf = Buffer.alloc(44 + amostras.length * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + amostras.length * 2, 4);
  buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28);
  buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(amostras.length * 2, 40);
  amostras.forEach((v, i) => buf.writeInt16LE(
    Math.max(-32768, Math.min(32767, Math.round(v * ganho * 32767))), 44 + i * 2));
  fs.writeFileSync(caminho, buf);
}

fs.mkdirSync(new URL('../samples/', import.meta.url), { recursive: true });
for (const raiz of RAIZES) {
  for (const [nome, fn] of [['piano', piano], ['violao', violao]]) {
    const wav = new URL(`../samples/${nome}-${raiz}.wav`, import.meta.url).pathname;
    const ogg = wav.replace(/\.wav$/, '.ogg');
    escreverWav(wav, fn(raiz));
    try {
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', wav,
        '-ac', '1', '-c:a', 'libvorbis', '-q:a', '3', ogg]);
      fs.unlinkSync(wav);
      console.log(ogg.split('/').pop(), fs.statSync(ogg).size, 'bytes');
    } catch (_) {
      console.log(wav.split('/').pop(), '(sem ffmpeg: ficou WAV)');
    }
  }
}
