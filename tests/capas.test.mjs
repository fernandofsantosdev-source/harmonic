// Testes das capas geradas (Jornal-revista + cursos) e da cena da
// videoaula (teclado/pauta/graus) — rodar: node --test tests/capas.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ARTIGOS } from '../js/jornal.js';
import { CURSOS } from '../js/cursos.js';
import { CURSOS_ESCOLA } from '../js/cursos-escola.js';
import { capaArtigoSVG, capaCursoSVG, capaVideoSVG, capaVideoJornalSVG, faixaEqSVG, COR_TEMA_JORNAL } from '../js/capas.js';
import { VIDEOAULAS } from '../js/videoaulas.js';
import { VIDEOAULAS_LONGAS_A } from '../js/videoaulas-longas-a.js';
import { VIDEOAULAS_LONGAS_B } from '../js/videoaulas-longas-b.js';
import { VIDEOAULAS_LONGAS_C } from '../js/videoaulas-longas-c.js';
import { faixaTeclado, tecladoSVG, pautaCenaSVG, rotulosDoExemplo, nomeNotaCena } from '../js/cena-videoaula.js';

test('cada artigo tem capa SVG própria, distinta das outras', () => {
  const capas = ARTIGOS.map(a => capaArtigoSVG(a));
  for (const [i, svg] of capas.entries()) {
    assert.ok(svg.startsWith('<svg'), `${ARTIGOS[i].id}: é SVG`);
    assert.ok(svg.includes(`data-capa="${ARTIGOS[i].id}"`), `${ARTIGOS[i].id}: marcada com o id`);
    assert.ok(svg.includes('aria-hidden="true"'), `${ARTIGOS[i].id}: decorativa (aria-hidden)`);
    assert.ok(!/gradient/i.test(svg), `${ARTIGOS[i].id}: sem gradiente`);
  }
  assert.equal(new Set(capas).size, ARTIGOS.length, 'nenhuma capa repetida');
});

test('motivos ligados ao tema aparecem na capa', () => {
  const por = id => capaArtigoSVG(ARTIGOS.find(a => a.id === id));
  assert.ok(por('harmonia-negativa').includes('ESPELHO'));
  assert.ok(por('tritono').includes('6 SEMITONS'));
  assert.ok(por('circulo-de-quintas').includes('F♯'));
  assert.ok(por('a440').includes('440'));
  assert.ok(por('sistema-nashville').includes('6m'));
  assert.ok(por('seis-por-oito').includes('6/8'));
});

test('capa é determinística e artigo desconhecido não quebra', () => {
  assert.equal(capaArtigoSVG(ARTIGOS[0]), capaArtigoSVG(ARTIGOS[0]));
  assert.ok(capaArtigoSVG({ id: 'nao-existe' }).startsWith('<svg'));
  assert.ok(capaArtigoSVG(null).startsWith('<svg'));
});

test('todo tema do jornal tem cor de seção', () => {
  for (const a of ARTIGOS)
    assert.match(COR_TEMA_JORNAL[a.tema] || '', /^#[0-9a-f]{6}$/i, a.tema);
});

test('cada curso tem capa distinta com o nível no rodapé', () => {
  const todos = [...CURSOS, ...CURSOS_ESCOLA];
  const capas = todos.map(c => capaCursoSVG(c));
  assert.equal(new Set(capas).size, todos.length, 'capas de curso distintas');
  for (const [i, svg] of capas.entries()) {
    assert.ok(svg.includes(`data-capa-curso="${todos[i].id}"`));
    assert.ok(!/gradient/i.test(svg));
  }
  assert.ok(faixaEqSVG().startsWith('<svg'));
});

test('faixa do teclado cobre as notas do exemplo em duas oitavas', () => {
  assert.deepEqual(faixaTeclado([]), { inicio: 48, fim: 72 });
  const f = faixaTeclado([55, 59, 62, 67]);
  assert.equal(f.inicio % 12, 0, 'começa num Dó');
  assert.ok(f.inicio <= 55 && f.fim >= 67, 'cobre o exemplo');
  assert.equal(f.fim - f.inicio, 24);
  const grave = faixaTeclado([40, 43, 47]);
  assert.ok(grave.inicio <= 40 && grave.fim >= 47);
});

test('teclado acende exatamente as notas ativas (baixo em verde-água)', () => {
  const svg = tecladoSVG({ inicio: 48, ativas: [60, 64, 67], baixo: 60 });
  const ativas = [...svg.matchAll(/tecla-ativa" data-midi="(\d+)"/g)].map(m => Number(m[1]));
  assert.deepEqual(ativas.sort((a, b) => a - b), [60, 64, 67]);
  assert.ok(svg.includes('data-midi="60" x='));
  const baixo = svg.match(/data-midi="60"[^>]*fill="([^"]+)"/);
  assert.equal(baixo[1], '#c9ccd1', 'baixo acende prata');
  const terca = svg.match(/data-midi="64"[^>]*fill="([^"]+)"/);
  assert.equal(terca[1], '#ff7a00', 'demais notas acendem laranja');
  // tecla preta ativa também acende
  const comPreta = tecladoSVG({ inicio: 48, ativas: [61] });
  assert.ok(comPreta.includes('tecla-preta tecla-ativa" data-midi="61"'));
  // nenhuma ativa = nenhuma acesa
  assert.ok(!tecladoSVG({ inicio: 48 }).includes('tecla-ativa'));
});

test('pauta mostra as notas do acorde, sem duplicar', () => {
  const svg = pautaCenaSVG([67, 60, 64, 60]);
  const notas = [...svg.matchAll(/nota-pauta" data-midi="(\d+)"/g)].map(m => Number(m[1]));
  assert.deepEqual(notas, [60, 64, 67]);
  assert.ok(pautaCenaSVG([]).includes('data-pauta=""'));
  assert.ok(pautaCenaSVG([61]).includes('♯'), 'sustenido marcado');
});

test('rótulos da progressão: graus, notas e acordes', () => {
  assert.deepEqual(rotulosDoExemplo({ graus: [6, 4, 1, 5] }), ['vi', 'IV', 'I', 'V']);
  assert.deepEqual(rotulosDoExemplo({ graus: [1, 4, 5], menor: true }), ['i', 'iv', 'V']);
  assert.deepEqual(rotulosDoExemplo({ notas: [60, 64, 67] }), ['Dó', 'Mi', 'Sol']);
  assert.deepEqual(rotulosDoExemplo({ acordes: [[55, 59, 62], [60, 64, 67]] }), ['Sol', 'Dó']);
  assert.deepEqual(rotulosDoExemplo(null), []);
  assert.equal(nomeNotaCena(69), 'Lá');
});

import { roteiroArtigo } from '../js/jornal.js';
test('todo artigo tem vídeo do Tom: abertura, explicação, demonstração e fechamento', () => {
  for (const a of ARTIGOS) {
    const cenas = roteiroArtigo(a);
    assert.ok(cenas.length >= a.corpo.length + 3, `${a.id}: cenas suficientes`);
    assert.ok(cenas[0].fala.includes(a.titulo), `${a.id}: abertura apresenta a matéria`);
    assert.ok(cenas.some(c => c.som), `${a.id}: tem demonstração sonora`);
    if (a.demoAB) assert.equal(cenas.filter(c => c.som).length, 2, `${a.id}: A e B`);
    const ultima = cenas[cenas.length - 1];
    assert.ok(ultima.fala.includes(a.treinar.label), `${a.id}: fecha convidando pra treinar`);
    for (const c of cenas) {
      assert.ok(c.fala && c.legenda && c.destaque && c.mascote, `${a.id}: cena completa`);
    }
  }
  assert.deepEqual(roteiroArtigo(null), []);
});

test('toda videoaula tem thumbnail 16:9 própria com Tom e gancho', () => {
  const todas = [...VIDEOAULAS, ...VIDEOAULAS_LONGAS_A, ...VIDEOAULAS_LONGAS_B, ...VIDEOAULAS_LONGAS_C];
  assert.equal(todas.length, 16);
  const capas = todas.map(a => capaVideoSVG(a));
  for (const [i, svg] of capas.entries()) {
    assert.ok(svg.includes('viewBox="0 0 640 360"'), `${todas[i].id}: 16:9`);
    assert.ok(svg.includes(`data-capa-video="${todas[i].id}"`), todas[i].id);
    assert.ok(svg.includes('#ff7a1a'), `${todas[i].id}: Tom laranja presente`);
    assert.ok(!/gradient/i.test(svg), `${todas[i].id}: sem gradiente`);
  }
  assert.equal(new Set(capas).size, todas.length, 'nenhuma thumbnail repetida');
  assert.ok(capaVideoSVG(todas.find(a => a.id === 'longa-fundamentos-graus')).includes('7 CÔMODOS'));
  assert.ok(capaVideoSVG(null).startsWith('<svg'));
});

test('vídeo do Jornal tem thumbnail 16:9 própria por artigo', () => {
  const capas = ARTIGOS.map(a => capaVideoJornalSVG(a));
  for (const [i, svg] of capas.entries()) {
    assert.ok(svg.includes('viewBox="0 0 640 360"'), ARTIGOS[i].id);
    assert.ok(svg.includes(`data-capa-video="jornal-${ARTIGOS[i].id}"`), ARTIGOS[i].id);
    assert.ok(svg.includes('JORNAL · VÍDEO DO TOM'), ARTIGOS[i].id);
  }
  assert.equal(new Set(capas).size, ARTIGOS.length, 'thumbnails do jornal distintas');
});
