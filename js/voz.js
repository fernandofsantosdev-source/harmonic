// Voz do Tom — narração robusta pra WebView Android.
// Problemas reais que isto resolve:
//  - getVoices() vazio na primeira chamada (vozes chegam async via voiceschanged)
//  - cancel() imediatamente antes de speak() mata a utterance em Chrome Android
//  - utterance longa é cortada/trava em vários aparelhos -> quebra em frases
//  - onend nunca dispara (fila travada) -> watchdog por tempo estimado
//  - sem voz pt instalada -> usa qualquer voz; sem voz nenhuma -> legenda segura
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
  const synth = opts.synth !== undefined ? opts.synth
    : (typeof window !== 'undefined' ? window.speechSynthesis : null);
  const Utterance = opts.Utterance
    || (typeof window !== 'undefined' ? window.SpeechSynthesisUtterance : null);
  if (!synth || !Utterance) return { falou: false, voz: null, motivo: 'sem-speechSynthesis' };
  const frases = quebrarFrases(texto);
  if (!frases.length) return { falou: false, voz: null, motivo: 'texto-vazio' };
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
    if (opts.cancelado && opts.cancelado()) return { falou: false, voz: voz && voz.name, motivo: 'cancelado' };
    ultimo = await falarFrase(synth, frase, voz, { ...opts, Utterance });
    if (ultimo.startsWith('erro') || ultimo === 'sem-inicio') {
      // uma segunda tentativa sem voz forçada (voz quebrada é comum)
      ultimo = await falarFrase(synth, frase, null, { ...opts, Utterance });
      if (ultimo.startsWith('erro') || ultimo === 'sem-inicio') break;
    }
  }
  const falou = ultimo === 'ok' || ultimo === 'watchdog';
  return { falou, voz: voz ? `${voz.name} (${voz.lang})` : null,
    motivo: falou ? 'ok' : ultimo, vozesDisponiveis: vozes.length };
}

export async function diagnosticoVoz(opts = {}) {
  const synth = opts.synth !== undefined ? opts.synth
    : (typeof window !== 'undefined' ? window.speechSynthesis : null);
  if (!synth) return { ok: false, motivo: 'Este aparelho não expõe speechSynthesis na WebView.' };
  const vozes = await esperarVozes(synth, opts.voicesTimeoutMs);
  const voz = escolherVoz(vozes);
  return {
    ok: !!voz,
    totalVozes: vozes.length,
    vozEscolhida: voz ? `${voz.name} (${voz.lang})` : null,
    temPortugues: vozes.some(v => /^pt[-_]/i.test(v.lang || '')),
    motivo: voz ? 'Voz pronta.' : 'Nenhuma voz instalada — instale a voz em português nas configurações de acessibilidade/texto para fala do Android.',
  };
}
