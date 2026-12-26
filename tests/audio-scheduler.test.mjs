// Harness com AudioContext fake: garante agendamento limpo e contínuo.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const starts = []; // {when, scheduledAt}
class Param { constructor(){this.value=0;} setValueAtTime(){} exponentialRampToValueAtTime(){}
  linearRampToValueAtTime(){} setTargetAtTime(){} cancelScheduledValues(){} }
class Node_ { constructor(ctx){this.ctx=ctx;} connect(){} disconnect(){} }
class Osc extends Node_ { constructor(ctx){super(ctx);this.frequency=new Param();this.detune=new Param();this.type='sine';}
  start(when){ starts.push({when, scheduledAt:this.ctx.currentTime}); }
  stop(){} }
class Gain extends Node_ { constructor(ctx){super(ctx);this.gain=new Param();} }
class Filter extends Node_ { constructor(ctx){super(ctx);this.frequency=new Param();this.Q=new Param();this.gain=new Param();this.type='lowpass';} }
class Comp extends Node_ { constructor(ctx){super(ctx);
  for (const k of ['threshold','ratio','knee','attack','release']) this[k]=new Param(); } }
class FakeCtx {
  constructor(){ this.currentTime=0; this.sampleRate=44100; this.state='running'; this.destination={}; }
  createGain(){return new Gain(this);} createOscillator(){return new Osc(this);}
  createBiquadFilter(){return new Filter(this);} createDynamicsCompressor(){return new Comp(this);}
  createConvolver(){ const n=new Node_(this); n.buffer=null; return n; }
  createBuffer(ch,len){ return { getChannelData:()=>new Float32Array(len) }; }
  createBufferSource(){ const n=new Node_(this); n.start=()=>{}; n.stop=()=>{}; return n; }
  resume(){ this.state='running'; return Promise.resolve(); }
}
globalThis.window = { AudioContext: FakeCtx };
const A = await import('../js/audio.js');
const ctx = A.ensureCtx();
const chord = r => ({ notes:[r,r+4,r+7], bass:r-12 });
const sleep = ms => new Promise(r=>setTimeout(r,ms));

test('nenhuma nota agendada no passado; acordes no compasso exato', async () => {
  starts.length = 0;
  const seen = [];
  const seq = A.playSequence([chord(60),chord(65),chord(67),chord(60)],
    { bpm:60, beatsPerChord:1, instrument:'pad', onChord:i=>seen.push(i) });
  // avança o relógio de áudio em passos, deixando o timer acordar
  for (let t=0; t<=4.5; t+=0.25) { ctx.currentTime = t; await sleep(80); }
  assert.equal(await seq.promise, true);
  assert.deepEqual(seen, [0,1,2,3]);
  for (const s of starts) assert.ok(s.when >= s.scheduledAt - 1e-9,
    `nota no passado: when=${s.when} agendada em ${s.scheduledAt}`);
  // inícios dos acordes (baixo) espaçados de exatamente 1s a partir de 0.08
  const bassStarts = [...new Set(starts.map(s=>+s.when.toFixed(3)))].sort((a,b)=>a-b);
  assert.ok(bassStarts.includes(0.08) && bassStarts.includes(1.08) &&
            bassStarts.includes(2.08) && bassStarts.includes(3.08), JSON.stringify(bassStarts));
});

test('lookahead: sequência longa não agenda tudo de uma vez', async () => {
  starts.length = 0; ctx.currentTime = 10;
  const seq = A.playSequence(Array.from({length:40},()=>chord(60)),
    { bpm:60, beatsPerChord:4, instrument:'band' });
  await sleep(150);
  assert.ok(starts.length < 60, `agendou ${starts.length} osciladores de uma vez`);
  seq.cancel();
  assert.equal(await seq.promise, false);
});

test('teto de vozes e stopAll limpa/resolve', async () => {
  ctx.currentTime = 20;
  for (let i=0;i<40;i++) A.playChord(chord(60), { instrument:'band', dur:3 });
  assert.ok(A.__test.activeVoiceCount() <= A.__test.MAX_VOICES,
    `vozes=${A.__test.activeVoiceCount()}`);
  const seq = A.playSequence([chord(60),chord(65)], { bpm:60, beatsPerChord:4 });
  A.stopAll();
  assert.equal(await seq.promise, false);
});
