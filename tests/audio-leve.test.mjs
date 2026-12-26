// Harness de custo/headroom do áudio: conta nós criados por timbre nos
// modos normal e leve (aparelho fraco) e confere o pico teórico de saída.
// Rodar: node --test tests/audio-leve.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';

const contagem = { osc: 0, gain: 0, filtro: 0, comp: 0, convolver: 0 };
class Param { constructor() { this.value = 0; } setValueAtTime() {}
  exponentialRampToValueAtTime() {} linearRampToValueAtTime() {}
  setTargetAtTime() {} cancelScheduledValues() {} }
class No { connect() {} disconnect() {} }
class Osc extends No { constructor() { super(); contagem.osc++;
  this.frequency = new Param(); this.detune = new Param(); this.type = 'sine'; }
  start() {} stop() {} }
class Gain extends No { constructor() { super(); contagem.gain++; this.gain = new Param(); } }
class Filtro extends No { constructor() { super(); contagem.filtro++;
  this.frequency = new Param(); this.Q = new Param(); this.gain = new Param(); this.type = 'lowpass'; } }
class Comp extends No { constructor() { super(); contagem.comp++;
  for (const k of ['threshold', 'ratio', 'knee', 'attack', 'release']) this[k] = new Param(); } }
class FakeCtx {
  constructor() { this.currentTime = 0; this.sampleRate = 44100; this.state = 'running'; this.destination = {}; }
  createGain() { return new Gain(); } createOscillator() { return new Osc(); }
  createBiquadFilter() { return new Filtro(); } createDynamicsCompressor() { return new Comp(); }
  createConvolver() { contagem.convolver++; const n = new No(); n.buffer = null; return n; }
  createBuffer(ch, len) { return { getChannelData: () => new Float32Array(len) }; }
  createBufferSource() { const n = new No(); n.playbackRate = new Param(); n.start = () => {}; n.stop = () => {}; return n; }
  resume() { return Promise.resolve(); }
}
globalThis.window = { AudioContext: FakeCtx };
const A = await import('../js/audio.js');
const acorde = { notes: [60, 64, 67, 71], bass: 48 };

function medir(leve) {
  A.__test.reiniciar();
  A.__test.forcarModoLeve(leve);
  for (const k of Object.keys(contagem)) contagem[k] = 0;
  A.ensureCtx();
  const base = { ...contagem };
  const porTimbre = {};
  for (const inst of ['piano', 'guitar', 'organ', 'strings', 'pad', 'band']) {
    const antes = { ...contagem };
    A.playChord(acorde, { instrument: inst, dur: 2 });
    porTimbre[inst] = {
      osc: contagem.osc - antes.osc,
      nos: (contagem.osc - antes.osc) + (contagem.gain - antes.gain)
        + (contagem.filtro - antes.filtro),
    };
  }
  return { base, porTimbre };
}

test('detecção de aparelho fraco', () => {
  assert.equal(A.detectarAparelhoFraco({ cores: 4 }), true);
  assert.equal(A.detectarAparelhoFraco({ memoriaGB: 2 }), true);
  assert.equal(A.detectarAparelhoFraco({ movel: true, cores: 6, memoriaGB: 4 }), true);
  assert.equal(A.detectarAparelhoFraco({ sampleRate: 96000 }), true);
  assert.equal(A.detectarAparelhoFraco({ cores: 8, memoriaGB: 8, movel: true, sampleRate: 48000 }), false);
  assert.equal(A.detectarAparelhoFraco({}), false);
});

test('modo leve: sem convolver e com bem menos osciladores por acorde', () => {
  const normal = medir(false);
  const leve = medir(true);
  assert.equal(normal.base.convolver, 1, 'normal cria 1 convolver');
  assert.equal(leve.base.convolver, 0, 'leve NÃO cria convolver');
  assert.equal(normal.base.comp, 2, 'cadeia tem compressor + limiter');
  for (const inst of Object.keys(normal.porTimbre)) {
    assert.ok(leve.porTimbre[inst].osc < normal.porTimbre[inst].osc,
      `${inst}: leve ${leve.porTimbre[inst].osc} osc < normal ${normal.porTimbre[inst].osc}`);
    console.log(`  ${inst}: normal ${normal.porTimbre[inst].osc} osc/${normal.porTimbre[inst].nos} nós` +
      ` -> leve ${leve.porTimbre[inst].osc} osc/${leve.porTimbre[inst].nos} nós`);
  }
  assert.ok(leve.porTimbre.band.osc <= 9, `banda leve enxuta: ${leve.porTimbre.band.osc} osc`);
  assert.ok(normal.porTimbre.band.osc <= 22, `banda normal contida: ${normal.porTimbre.band.osc} osc`);
  assert.equal(A.modoAudio().leve, true);
  assert.ok(A.__test.maxVoices() <= 16, 'teto de vozes menor no leve');
  A.__test.forcarModoLeve(null);
});

test('headroom: pico teórico abaixo de 0,95 em todo timbre (4 notas + baixo + cauda)', () => {
  for (const inst of ['piano', 'guitar', 'organ', 'strings', 'pad', 'band']) {
    for (const leve of [false, true]) {
      const pico = A.__test.picoTeorico(inst, 4, leve);
      console.log(`  pico ${inst} ${leve ? 'leve' : 'normal'}: ${pico.toFixed(3)}`);
      assert.ok(pico < 0.95, `${inst} ${leve ? 'leve' : 'normal'} pico ${pico.toFixed(3)}`);
    }
  }
  assert.ok(A.__test.MASTER_MAX <= 0.6, 'master com teto seguro');
});

test('amostras: raiz mais perto transpõe no máximo 3 semitons', () => {
  for (let midi = 33; midi <= 84; midi++)
    assert.ok(Math.abs(midi - A.__test.raizMaisPerto(midi)) <= 3, `midi ${midi}`);
});

test('amostras: pico teórico dos timbres reais fica abaixo de 0,95', () => {
  for (const leve of [false, true])
    for (const inst of ['piano-real', 'violao-real'])
      assert.ok(A.__test.picoTeorico(inst, 4, leve) < 0.95,
        `${inst} leve=${leve}: ${A.__test.picoTeorico(inst, 4, leve)}`);
});

test('amostras: com buffer em cache, acorde usa 1 fonte por nota e nenhum oscilador', () => {
  A.__test.reiniciar();
  A.__test.forcarModoLeve(false);
  A.ensureCtx();
  for (const raiz of [33, 39, 45, 51, 57, 63, 69, 75, 81]) {
    A.__test.sampleCache.set(`piano-${raiz}`, { duration: 2 });
    A.__test.sampleCache.set(`violao-${raiz}`, { duration: 2 });
  }
  for (const inst of ['piano-real', 'violao-real']) {
    contagem.osc = 0;
    A.playChord(acorde, { instrument: inst, duration: 1 });
    assert.equal(contagem.osc, 0, `${inst} não cria oscilador com amostra carregada`);
  }
});

test('amostras: sem buffer, cai no sintetizado na hora (não trava esperando)', () => {
  A.__test.reiniciar();
  A.__test.forcarModoLeve(true);
  A.ensureCtx();
  contagem.osc = 0;
  A.playChord(acorde, { instrument: 'piano-real', duration: 1 });
  assert.ok(contagem.osc > 0, 'fallback sintetizado tocou');
});
