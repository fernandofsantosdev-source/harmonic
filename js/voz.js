// Voz do Tom — narração robusta pra WebView Android.
// Problemas reais que isto resolve:
//  - getVoices() vazio na primeira chamada (vozes chegam async via voiceschanged)
//  - cancel() imediatamente antes de speak() mata a utterance em Chrome Android
//  - utterance longa é cortada/trava em vários aparelhos -> quebra em frases
//  - onend nunca dispara (fila travada) -> watchdog por tempo estimado
//  - sem voz pt instalada -> usa qualquer voz; sem voz nenhuma -> legenda segura
//
// PONTE NATIVA (Android): no aparelho do usuário a speechSynthesis da
// WebView não sai som. O app Android expõe window.HarmonicTTS
// (TextToSpeech nativo) e ele tem PRIORIDADE sobre a WebView.
// Interface exata esperada (ver README, seção "Voz do Tom"):
//   HarmonicTTS.isReady()      -> boolean (TTS inicializado, pt-BR ok)
//   HarmonicTTS.speak(texto,id)-> boolean (false = recusou)
//   HarmonicTTS.stop()         -> para a fala atual e limpa a fila
//   HarmonicTTS.vozes()        -> string JSON '["nome (pt-BR)", ...]'
//                                 (array também é aceito, p/ testes)
//   callbacks do nativo pro JS: window.__harmonicTtsDone(id) ao terminar
//   a frase `id`, window.__harmonicTtsError(id, mensagem) em erro.
// Sem ponte pronta, cai pra speechSynthesis; sem nenhum, legenda segura.
export function quebrarFrases(texto, max = 180) {
  const limpo = String(texto || '').replace(/\s+/g, ' ').trim();
  if (!limpo) return [];
  const partes = limpo.match(/[^.!?…]+[.!?…]*/g) || [limpo];
  const frases = [];
  for (const p of partes) {
    let resto = p.trim();
    while (resto.length > max) {
      let corte = resto.lastIndexOf(' ', max);
      if (corte < 40) corte = max;
      frases.push(resto.slice(0, corte).trim());
      resto = resto.slice(corte).trim();
    }
    if (resto) frases.push(resto);
  }
  return frases;
}
export function escolherVoz(vozes) {
  const lista = vozes || [];
  const pt = lista.filter(v => /^pt[-_]/i.test(v.lang || ''));
  return pt.find(v => /pt[-_]BR/i.test(v.lang) && /google|natural|online|enhanced/i.test(v.name || ''))
    || pt.find(v => /pt[-_]BR/i.test(v.lang))
    || pt[0]
    || lista.find(v => v.default)
    || lista[0]
    || null;
}
export function tempoEstimadoMs(texto) {
  // ~14 caracteres/segundo em pt-BR a rate 0.98, com piso e teto por frase
  return Math.min(20000, Math.max(1600, String(texto || '').length * 72));
}

let vozesCache = null;
export function esperarVozes(synth, timeoutMs = 1500) {
  if (!synth || !synth.getVoices) return Promise.resolve([]);
  const agora = synth.getVoices() || [];
  if (agora.length) { vozesCache = agora; return Promise.resolve(agora); }
  if (vozesCache && vozesCache.length) return Promise.resolve(vozesCache);
  return new Promise(resolve => {
    let feito = false;
    const fim = () => {
      if (feito) return; feito = true;
      const v = (synth.getVoices && synth.getVoices()) || [];
      if (v.length) vozesCache = v;
      resolve(v);
    };
    try { synth.addEventListener && synth.addEventListener('voiceschanged', fim); } catch (_) {}
    try { synth.onvoiceschanged = fim; } catch (_) {}
    // alguns WebViews só populam depois de uma chamada repetida
    let tentativas = 0;
    const iv = setInterval(() => {
      tentativas++;
      if ((synth.getVoices() || []).length || tentativas >= 6) { clearInterval(iv); fim(); }
    }, 200);
    setTimeout(() => { clearInterval(iv); fim(); }, timeoutMs);
  });
}


let seqPonte = 0;
const pendentesPonte = new Map();
function janelaPadrao(opts) {
  return opts.janela || (typeof window !== 'undefined' ? window : null);
}
export function ponteNativa(opts = {}) {
  const ponte = opts.ponte !== undefined ? opts.ponte
    : (typeof window !== 'undefined' ? window.HarmonicTTS : null);
  if (!ponte || typeof ponte.speak !== 'function') return null;
  try {
    const pronto = typeof ponte.isReady === 'function' ? ponte.isReady() : true;
    if (pronto === false || pronto === 'false') return null;
  } catch (_) { return null; }
  return ponte;
}
export function vozesDaPonte(ponte) {
  try {
    const bruto = typeof ponte.vozes === 'function' ? ponte.vozes() : null;
    if (Array.isArray(bruto)) return bruto.map(String);
    if (typeof bruto === 'string' && bruto.trim()) {
      try { const j = JSON.parse(bruto); if (Array.isArray(j)) return j.map(String); } catch (_) {}
      return bruto.split(',').map(v => v.trim()).filter(Boolean);
    }
  } catch (_) {}
  return [];
}
function instalarCallbacksPonte(janela) {
  if (!janela || janela.__harmonicTtsInstalado) return;
  janela.__harmonicTtsInstalado = true;
  janela.__harmonicTtsDone = id => {
    const fim = pendentesPonte.get(String(id));
    if (fim) { pendentesPonte.delete(String(id)); fim('ok'); }
  };
  janela.__harmonicTtsError = (id, mensagem) => {
    const fim = pendentesPonte.get(String(id));
    if (fim) { pendentesPonte.delete(String(id)); fim('erro:' + (mensagem || 'nativo')); }
  };
}
function falarFraseNativa(ponte, janela, frase, opts) {
  return new Promise(resolve => {
    instalarCallbacksPonte(janela);
    const id = 'tom-' + (++seqPonte);
    let feito = false;
    const fim = resultado => {
      if (feito) return; feito = true;
      pendentesPonte.delete(id);
      clearInterval(vigiaCancelamento);
      resolve(resultado);
    };
    pendentesPonte.set(id, fim);
    const vigiaCancelamento = setInterval(() => {
      if (opts.cancelado && opts.cancelado()) {
        try { ponte.stop && ponte.stop(); } catch (_) {}
        fim('cancelado');
      }
    }, 150);
    let aceitou;
    try { aceitou = ponte.speak(frase, id); } catch (_) { return fim('erro:speak-nativo'); }
    if (aceitou === false || aceitou === 'false') return fim('erro:recusado-nativo');
    // watchdog mantido: callback perdido não trava a cena
    setTimeout(() => fim('watchdog'), tempoEstimadoMs(frase) + 2500);
  });
}
async function falarNativo(ponte, janela, frases, opts) {
  const vozes = vozesDaPonte(ponte);
  let ultimo = 'ok';
  for (const frase of frases) {
    if (opts.cancelado && opts.cancelado())
      return { falou: false, caminho: 'nativo', voz: vozes[0] || 'voz nativa do Android', motivo: 'cancelado', vozesDisponiveis: vozes.length };
    ultimo = await falarFraseNativa(ponte, janela, frase, opts);
    if (ultimo === 'cancelado')
      return { falou: false, caminho: 'nativo', voz: vozes[0] || 'voz nativa do Android', motivo: 'cancelado', vozesDisponiveis: vozes.length };
    if (ultimo.startsWith('erro')) break;
  }
  const falou = ultimo === 'ok' || ultimo === 'watchdog';
  return { falou, caminho: 'nativo', voz: vozes[0] || 'voz nativa do Android (pt-BR)',
    motivo: falou ? 'ok' : ultimo, vozesDisponiveis: vozes.length };
}
/** Para qualquer fala do Tom (ponte nativa e/ou speechSynthesis). */
export function pararVoz(opts = {}) {
  const ponte = opts.ponte !== undefined ? opts.ponte
    : (typeof window !== 'undefined' ? window.HarmonicTTS : null);
  try { ponte && ponte.stop && ponte.stop(); } catch (_) {}
  const synth = opts.synth !== undefined ? opts.synth
    : (typeof window !== 'undefined' ? window.speechSynthesis : null);
  try { synth && synth.cancel && synth.cancel(); } catch (_) {}
  for (const [id, fim] of pendentesPonte) { pendentesPonte.delete(id); fim('cancelado'); }
}

function falarFrase(synth, frase, voz, opts) {
  return new Promise(resolve => {
    let feito = false;
    const fim = resultado => { if (!feito) { feito = true; resolve(resultado); } };
    let u;
    try {
      u = new opts.Utterance(frase);
    } catch (_) { return fim('sem-utterance'); }
    u.lang = (voz && voz.lang) || 'pt-BR';
    u.rate = opts.rate || 0.98;
    u.pitch = opts.pitch || 1.0;
    u.volume = 1;
    if (voz) { try { u.voice = voz; } catch (_) {} }
    let comecou = false;
    u.onstart = () => { comecou = true; };
    u.onend = () => fim('ok');
    u.onerror = e => fim('erro:' + ((e && e.error) || 'desconhecido'));
    try {
      if (synth.paused && synth.resume) synth.resume();
      synth.speak(u);
    } catch (_) { return fim('erro:speak'); }
    // watchdog de início: se não começou, destrava a fila e tenta 1 vez
    setTimeout(() => {
      if (feito || comecou) return;
      try { if (synth.paused && synth.resume) synth.resume(); } catch (_) {}
      setTimeout(() => { if (!feito && !comecou) fim('sem-inicio'); }, 1100);
    }, 700);
    // watchdog total: onend perdido não trava a aula
    setTimeout(() => fim(comecou ? 'watchdog' : 'sem-inicio'), tempoEstimadoMs(frase) + 2500);
  });
}

// Fala o texto inteiro; resolve com relatório {falou, voz, motivo}.
// Nunca rejeita: quem chama pode sempre seguir pra legenda/próxima cena.
export async function falarTom(texto, opts = {}) {
  const frases = quebrarFrases(texto);
  if (!frases.length) return { falou: false, caminho: 'sem-voz', voz: null, motivo: 'texto-vazio' };
  // 1) Ponte nativa Android (TextToSpeech): caminho principal no aparelho.
  const ponte = ponteNativa(opts);
  if (ponte) {
    const r = await falarNativo(ponte, janelaPadrao(opts), frases, opts);
    if (r.falou || r.motivo === 'cancelado') return r;
    // nativo falhou de verdade: tenta a WebView antes de desistir
    if (!opts.synth && !(typeof window !== 'undefined' && window.speechSynthesis)) return r;
  }
  // 2) speechSynthesis da WebView/navegador.
  const synth = opts.synth !== undefined ? opts.synth
    : (typeof window !== 'undefined' ? window.speechSynthesis : null);
  const Utterance = opts.Utterance
    || (typeof window !== 'undefined' ? window.SpeechSynthesisUtterance : null);
  if (!synth || !Utterance)
    return { falou: false, caminho: 'sem-voz', voz: null, motivo: 'sem-speechSynthesis' };
  const vozes = await esperarVozes(synth, opts.voicesTimeoutMs);
  const voz = escolherVoz(vozes);
  // NÃO cancelar colado no speak (mata a utterance no Android):
  // só cancela se houver fala/fila ativa, e espera um respiro.
  try {
    if (synth.speaking || synth.pending) {
      synth.cancel();
      await new Promise(r => setTimeout(r, 120));
    }
    if (synth.paused && synth.resume) synth.resume();
  } catch (_) {}
  let ultimo = 'ok';
  for (const frase of frases) {
    if (opts.cancelado && opts.cancelado()) return { falou: false, caminho: 'web', voz: voz && voz.name, motivo: 'cancelado' };
    ultimo = await falarFrase(synth, frase, voz, { ...opts, Utterance });
    if (ultimo.startsWith('erro') || ultimo === 'sem-inicio') {
      // uma segunda tentativa sem voz forçada (voz quebrada é comum)
      ultimo = await falarFrase(synth, frase, null, { ...opts, Utterance });
      if (ultimo.startsWith('erro') || ultimo === 'sem-inicio') break;
    }
  }
  const falou = ultimo === 'ok' || ultimo === 'watchdog';
  return { falou, caminho: falou ? 'web' : 'sem-voz',
    voz: voz ? `${voz.name} (${voz.lang})` : null,
    motivo: falou ? 'ok' : ultimo, vozesDisponiveis: vozes.length };
}

export async function diagnosticoVoz(opts = {}) {
  const ponte = ponteNativa(opts);
  if (ponte) {
    const vozes = vozesDaPonte(ponte);
    return { ok: true, caminho: 'nativo', totalVozes: vozes.length,
      vozEscolhida: vozes[0] || 'voz nativa do Android (pt-BR)',
      temPortugues: true,
      motivo: 'Voz nativa do Android pronta (ponte HarmonicTTS).' };
  }
  const synth = opts.synth !== undefined ? opts.synth
    : (typeof window !== 'undefined' ? window.speechSynthesis : null);
  if (!synth) return { ok: false, caminho: 'sem-voz', totalVozes: 0, vozEscolhida: null,
    temPortugues: false,
    motivo: 'Sem ponte nativa e sem speechSynthesis neste aparelho — a legenda segura as aulas.' };
  const vozes = await esperarVozes(synth, opts.voicesTimeoutMs);
  const voz = escolherVoz(vozes);
  return {
    ok: !!voz,
    caminho: voz ? 'web' : 'sem-voz',
    totalVozes: vozes.length,
    vozEscolhida: voz ? `${voz.name} (${voz.lang})` : null,
    temPortugues: vozes.some(v => /^pt[-_]/i.test(v.lang || '')),
    motivo: voz ? 'Voz da WebView pronta.'
      : 'Nenhuma voz instalada — instale a voz em português nas configurações de acessibilidade/texto para fala do Android.',
  };
}
