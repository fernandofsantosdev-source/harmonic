// HARMONIC — persistência local + treinamento adaptativo
//
// Migração: o estado salvo é mesclado profundamente sobre os defaults e
// cada estrutura conhecida é validada de leve (tipo errado cai pro default
// daquela parte, sem derrubar o app nem apagar o resto). Chaves desconhecidas
// (de versões futuras / outras frentes) são preservadas como vieram.
const LS_KEY = 'harmonic-v1';
const LOG_CAP = 3000; // teto do respostasLog (entradas mais antigas saem)

const blankDegree = () => ({ seen: 0, correct: 0, msTotal: 0 });
const defaultState = () => ({
  settings: { instrument: 'piano', keyId: 'C', bpm: 72, volume: 0.8, bass: true,
              narration: false, goalMin: 15, seventh: false },
  degrees: { 1: blankDegree(), 2: blankDegree(), 3: blankDegree(), 4: blankDegree(),
             5: blankDegree(), 6: blankDegree(), 7: blankDegree() },
  confusions: {},          // "esperado>respondido": n
  byKey: {},               // keyId: {seen, correct}
  byType: {},              // tipo de exercício: {seen, correct}
  totalSeconds: 0,
  sessions: [],            // {date, type, seconds, correct, total}
  days: {},                // 'YYYY-MM-DD': segundos treinados
  learned: [],             // graus já apresentados na trilha
  stage: 1,                // etapa atual da trilha
  absolute: { level: 1, stats: {}, best: {} }, // ouvido absoluto artificial
  profile: null,           // diagnóstico do ouvido {date, level, overall, skills, degrees, goal}
  course: {},              // grau: {stage, best:{fase:acertos}, mastered}
  aulas: {},               // cursos didáticos: aulaId -> {done:true, date}
  musicas: {},             // biblioteca: musicaId -> {jogadas, melhor, total, melhorReal}
  youtubeLinks: {},        // musicaId -> videoId colado pelo aluno
  custom: [],              // progressões criadas {name, degrees, keyId}
  favorites: [],           // ids de progressões favoritas
  respostasLog: [],        // evolução: [{d:'YYYY-MM-DD', grau:1..7, ok:boolean}]
  onboarding: null,        // primeiro uso {done, objetivo, date} — null = nunca viu
});

// ---------- validação leve ----------
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const DANGEROUS = new Set(['__proto__', 'constructor', 'prototype']);
const num = (v, fallback = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const numMin = (v, fallback = 0) => Math.max(0, num(v, fallback));
const intMin = (v, fallback, min) => {
  const n = num(v, NaN);
  return Number.isFinite(n) ? Math.max(min, Math.round(n)) : fallback;
};
const clamp = (v, lo, hi, fallback) => {
  const n = num(v, NaN);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : fallback;
};
const str = (v, fallback) => (typeof v === 'string' && v ? v : fallback);
const bool = (v, fallback) => (typeof v === 'boolean' ? v : fallback);

// Merge profundo genérico: objetos plain mesclam chave a chave; array salvo
// só entra se for array; primitivo salvo só entra se o tipo bater com o
// default (default null aceita qualquer valor — quem valida é o sanitizer).
// Chaves que só existem no salvo são preservadas.
function mergeDeep(base, saved) {
  if (isObj(base) && isObj(saved)) {
    const out = { ...base };
    for (const k of Object.keys(saved)) {
      if (DANGEROUS.has(k)) continue;
      out[k] = k in base ? mergeDeep(base[k], saved[k]) : saved[k];
    }
    return out;
  }
  if (Array.isArray(base)) return Array.isArray(saved) ? saved : base;
  if (base === null || base === undefined) return saved === undefined ? base : saved;
  return typeof saved === typeof base && saved !== null ? saved : base;
}

// {seen, correct, ...extras} com números sãos; correct nunca passa de seen.
function sanitizeSeenCorrect(v, extra = {}) {
  const src = isObj(v) ? v : {};
  const seen = numMin(src.seen);
  return { ...src, ...extra, seen, correct: Math.min(seen, numMin(src.correct)) };
}
// Mapa chave -> {seen, correct}: entrada inválida é descartada, não o mapa.
function sanitizeSeenMap(v) {
  const out = {};
  if (!isObj(v)) return out;
  for (const [k, val] of Object.entries(v)) {
    if (DANGEROUS.has(k) || !isObj(val)) continue;
    out[k] = sanitizeSeenCorrect(val);
  }
  return out;
}
// Mapa chave -> número >= 0 (confusions, days, best, skills...).
function sanitizeNumMap(v, keyOk = () => true) {
  const out = {};
  if (!isObj(v)) return out;
  for (const [k, val] of Object.entries(v)) {
    if (DANGEROUS.has(k) || !keyOk(k)) continue;
    const n = num(val, NaN);
    if (Number.isFinite(n)) out[k] = Math.max(0, n);
  }
  return out;
}

function sanitizeSettings(v, base) {
  const s = isObj(v) ? v : {};
  return {
    ...s, // extras preservados
    instrument: str(s.instrument, base.instrument),
    keyId: str(s.keyId, base.keyId),
    bpm: clamp(s.bpm, 20, 300, base.bpm),
    volume: clamp(s.volume, 0, 1, base.volume),
    bass: bool(s.bass, base.bass),
    narration: bool(s.narration, base.narration),
    goalMin: clamp(s.goalMin, 1, 600, base.goalMin),
    seventh: bool(s.seventh, base.seventh),
  };
}

function sanitizeDegrees(v) {
  const src = isObj(v) ? v : {};
  const out = {};
  for (let n = 1; n <= 7; n++) {
    const d = sanitizeSeenCorrect(src[n] ?? src[String(n)]);
    out[n] = { ...d, msTotal: numMin(isObj(src[n]) ? src[n].msTotal : undefined) };
  }
  // graus fora de 1..7 (legado/futuro): preserva se tiverem forma válida
  for (const [k, val] of Object.entries(src)) {
    if (DANGEROUS.has(k) || k in out || !isObj(val)) continue;
    out[k] = { ...sanitizeSeenCorrect(val), msTotal: numMin(val.msTotal) };
  }
  return out;
}

function sanitizeProfile(v) {
  if (!isObj(v)) return null;
  const p = { ...v };
  p.skills = sanitizeNumMap(v.skills);
  p.degrees = sanitizeSeenMap(v.degrees);
  if ('overall' in p) p.overall = clamp(v.overall, 0, 100, 0);
  if ('prevOverall' in p && p.prevOverall !== null)
    p.prevOverall = clamp(v.prevOverall, 0, 100, null);
  for (const k of ['date', 'level', 'goal', 'prevDate'])
    if (k in p && typeof p[k] !== 'string') delete p[k];
  const tc = v.topConf;
  p.topConf = isObj(tc) && intMin(tc.a, 0, 0) >= 1 && intMin(tc.a, 0, 0) <= 7
    && intMin(tc.b, 0, 0) >= 1 && intMin(tc.b, 0, 0) <= 7
    ? { a: Math.round(tc.a), b: Math.round(tc.b), count: numMin(tc.count) }
    : null;
  // perfil sem o essencial (nota, habilidades, nível, data válida) não é
  // perfil: cai pra null e a tela manda refazer o teste, em vez de quebrar
  if (typeof p.overall !== 'number' || !Object.keys(p.skills).length ||
      typeof p.level !== 'string' || !p.level ||
      typeof p.date !== 'string' || Number.isNaN(Date.parse(p.date)))
    return null;
  return p;
}

function sanitizeCourse(v) {
  const out = {};
  if (!isObj(v)) return out;
  for (const [k, val] of Object.entries(v)) {
    if (DANGEROUS.has(k) || !isObj(val)) continue;
    out[k] = { ...val, stage: intMin(val.stage, 0, 0),
               best: sanitizeNumMap(val.best), mastered: bool(val.mastered, false) };
  }
  return out;
}

function sanitizeAulas(v) {
  const out = {};
  if (!isObj(v)) return out;
  for (const [k, val] of Object.entries(v)) {
    if (DANGEROUS.has(k)) continue;
    if (val === true) { out[k] = { done: true }; continue; }
    if (!isObj(val)) continue;
    out[k] = { ...val, done: bool(val.done, false) };
    if ('date' in out[k] && typeof out[k].date !== 'string') delete out[k].date;
  }
  return out;
}

function sanitizeMusicas(v) {
  const out = {};
  if (!isObj(v)) return out;
  for (const [k, val] of Object.entries(v)) {
    if (DANGEROUS.has(k) || !isObj(val)) continue;
    out[k] = { ...val, jogadas: numMin(val.jogadas),
               melhor: numMin(val.melhor), total: numMin(val.total),
               melhorReal: numMin(val.melhorReal) };
  }
  return out;
}

function sanitizeYoutubeLinks(v) {
  const out = {};
  if (!isObj(v)) return out;
  for (const [k, val] of Object.entries(v)) {
    if (DANGEROUS.has(k)) continue;
    if (typeof val === 'string' && /^[A-Za-z0-9_-]{11}$/.test(val)) out[k] = val;
  }
  return out;
}

function sanitizeAbsolute(v, base) {
  const a = isObj(v) ? v : {};
  return { ...a, level: intMin(a.level, base.level, 1),
           stats: sanitizeSeenMap(a.stats), best: sanitizeNumMap(a.best) };
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
function sanitizeRespostasLog(v) {
  if (!Array.isArray(v)) return [];
  const out = [];
  for (const e of v) {
    if (!isObj(e) || typeof e.d !== 'string' || !DATE_RE.test(e.d)) continue;
    const grau = Math.round(num(e.grau, NaN));
    if (!(grau >= 1 && grau <= 7)) continue;
    out.push({ d: e.d, grau, ok: e.ok === true || e.ok === 1 });
  }
  return out.slice(-LOG_CAP);
}

function sanitizeState(parsed) {
  const base = defaultState();
  const merged = mergeDeep(base, isObj(parsed) ? parsed : {});
  return {
    ...merged, // chaves desconhecidas preservadas
    settings: sanitizeSettings(merged.settings, base.settings),
    degrees: sanitizeDegrees(merged.degrees),
    confusions: sanitizeNumMap(merged.confusions),
    byKey: sanitizeSeenMap(merged.byKey),
    byType: sanitizeSeenMap(merged.byType),
    totalSeconds: numMin(merged.totalSeconds),
    sessions: (Array.isArray(merged.sessions) ? merged.sessions : [])
      .filter(isObj)
      .map(s => ({ ...s, date: str(s.date, ''), type: str(s.type, ''),
                   seconds: numMin(s.seconds), correct: numMin(s.correct),
                   total: numMin(s.total) }))
      .slice(0, 1000),
    days: sanitizeNumMap(merged.days, k => DATE_RE.test(k)),
    learned: [...new Set((Array.isArray(merged.learned) ? merged.learned : [])
      .map(n => Math.round(num(n, NaN))).filter(n => n >= 1 && n <= 7))],
    stage: intMin(merged.stage, base.stage, 1),
    absolute: sanitizeAbsolute(merged.absolute, base.absolute),
    profile: sanitizeProfile(merged.profile),
    course: sanitizeCourse(merged.course),
    aulas: sanitizeAulas(merged.aulas),
    musicas: sanitizeMusicas(merged.musicas),
    youtubeLinks: sanitizeYoutubeLinks(merged.youtubeLinks),
    custom: (Array.isArray(merged.custom) ? merged.custom : [])
      .filter(c => isObj(c) && Array.isArray(c.degrees))
      .map(c => ({ ...c, name: str(c.name, 'Progressão'),
                   degrees: c.degrees.map(n => Math.round(num(n, NaN)))
                     .filter(n => n >= 1 && n <= 7),
                   keyId: str(c.keyId, 'C') }))
      .filter(c => c.degrees.length),
    favorites: [...new Set((Array.isArray(merged.favorites) ? merged.favorites : [])
      .filter(f => typeof f === 'string' || typeof f === 'number'))],
    respostasLog: sanitizeRespostasLog(merged.respostasLog),
  };
}

let state = load();
function load() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return defaultState();
    return sanitizeState(JSON.parse(raw));
  } catch (_) { return defaultState(); }
}
export function save() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(state)); }
  catch (_) {
    // quota cheia: encolhe o log (dado mais dispensável) e tenta 1 vez
    try {
      if (Array.isArray(state.respostasLog) && state.respostasLog.length > 500) {
        state.respostasLog = state.respostasLog.slice(-500);
        localStorage.setItem(LS_KEY, JSON.stringify(state));
      }
    } catch (_) {}
  }
}
export const S = () => state;
export function setSetting(k, v) {
  if (!isObj(state.settings)) state.settings = defaultState().settings;
  state.settings[k] = v; save();
}

// Data LOCAL (não UTC): à noite em SP o toISOString já virou o dia seguinte,
// o que bagunçava streak/dias. Chaves antigas gravadas em UTC ficam como estão.
const today = () => {
  const d = new Date();
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
const ensureObj = k => (isObj(state[k]) ? state[k] : (state[k] = {}));

export function addTrainingSeconds(sec) {
  const s = numMin(sec);
  state.totalSeconds = numMin(state.totalSeconds) + s;
  const days = ensureObj('days');
  days[today()] = numMin(days[today()]) + s;
  save();
}

export function recordAnswer(arg = {}) {
  const { degree, answered, correct, ms, keyId, type } = isObj(arg) ? arg : {};
  const grau = Math.round(num(degree, NaN));
  if (grau >= 1 && grau <= 7) {
    const degrees = ensureObj('degrees');
    if (!isObj(degrees[grau])) degrees[grau] = blankDegree();
    const d = degrees[grau];
    d.seen = numMin(d.seen) + 1;
    d.correct = numMin(d.correct) + (correct ? 1 : 0);
    if (num(ms, 0) > 0) d.msTotal = numMin(d.msTotal) + ms;
    const ans = Math.round(num(answered, NaN));
    if (!correct && ans >= 1 && ans <= 7 && ans !== grau) {
      const confusions = ensureObj('confusions');
      const k = `${grau}>${ans}`;
      confusions[k] = numMin(confusions[k]) + 1;
    }
    // log de evolução (capado): 1 entrada por resposta com grau
    if (!Array.isArray(state.respostasLog)) state.respostasLog = [];
    state.respostasLog.push({ d: today(), grau, ok: !!correct });
    if (state.respostasLog.length > LOG_CAP)
      state.respostasLog = state.respostasLog.slice(-LOG_CAP);
  }
  if (keyId) {
    const byKey = ensureObj('byKey');
    const k = isObj(byKey[keyId]) ? byKey[keyId] : (byKey[keyId] = { seen: 0, correct: 0 });
    k.seen = numMin(k.seen) + 1; if (correct) k.correct = numMin(k.correct) + 1;
  }
  if (type) {
    const byType = ensureObj('byType');
    const t = isObj(byType[type]) ? byType[type] : (byType[type] = { seen: 0, correct: 0 });
    t.seen = numMin(t.seen) + 1; if (correct) t.correct = numMin(t.correct) + 1;
  }
  save();
}

// Cópia do log de evolução [{d, grau, ok}] (também em S().respostasLog).
export function evolucaoLog() {
  return Array.isArray(state.respostasLog) ? state.respostasLog.slice() : [];
}

export function recordSession(arg = {}) {
  const { type, seconds, correct = 0, total = 0 } = isObj(arg) ? arg : {};
  if (!Array.isArray(state.sessions)) state.sessions = [];
  state.sessions.unshift({ date: new Date().toISOString(), type: str(type, ''),
    seconds: numMin(seconds), correct: numMin(correct), total: numMin(total) });
  state.sessions = state.sessions.slice(0, 60);
  addTrainingSeconds(seconds);
  save();
}

export function markLearned(degree) {
  if (!Array.isArray(state.learned)) state.learned = [];
  if (!state.learned.includes(degree)) { state.learned.push(degree); save(); }
}

// Cursos didáticos (js/cursos.js): progresso por aula, sem tocar nos
// dados antigos — estado salvo sem `aulas` ganha o objeto vazio no load.
export function aulaConcluida(aulaId) {
  return !!(isObj(state.aulas) && isObj(state.aulas[aulaId]) && state.aulas[aulaId].done);
}
export function marcarAula(aulaId, done = true) {
  const aulas = ensureObj('aulas');
  if (done) aulas[aulaId] = { done: true, date: new Date().toISOString() };
  else delete aulas[aulaId];
  save();
}
export function progressoAulas(aulaIds) {
  const ids = Array.isArray(aulaIds) ? aulaIds : [];
  const total = ids.length;
  const done = ids.filter(id => aulaConcluida(id)).length;
  return { done, total, pct: total ? Math.round(100 * done / total) : 0 };
}

// Biblioteca de músicas: melhor pontuação por música
export function registrarMusica(musicaId, acertos, total) {
  const musicas = ensureObj('musicas');
  const prev = isObj(musicas[musicaId]) ? musicas[musicaId] : {};
  const m = { ...prev, jogadas: numMin(prev.jogadas) + 1,
              melhor: Math.max(numMin(prev.melhor), numMin(acertos)),
              total: numMin(total) };
  musicas[musicaId] = m;
  save();
  return m;
}
// Música real: link do YouTube colado pelo aluno + melhor placar ao vivo
export function salvarYoutubeLink(musicaId, videoId) {
  const links = ensureObj('youtubeLinks');
  if (videoId) links[musicaId] = videoId; else delete links[musicaId];
  save();
}
export function youtubeLink(musicaId) {
  return (isObj(state.youtubeLinks) && typeof state.youtubeLinks[musicaId] === 'string')
    ? state.youtubeLinks[musicaId] : null;
}
export function registrarMusicaReal(musicaId, acertos) {
  const musicas = ensureObj('musicas');
  const prev = isObj(musicas[musicaId]) ? musicas[musicaId] : {};
  const m = { ...prev, jogadasReal: numMin(prev.jogadasReal) + 1,
              melhorReal: Math.max(numMin(prev.melhorReal), numMin(acertos)) };
  musicas[musicaId] = m;
  save();
  return m;
}
export function progressoMusica(musicaId) {
  return (isObj(state.musicas) && isObj(state.musicas[musicaId]))
    ? state.musicas[musicaId] : null;
}

// Taxa com suavização (poucas amostras não viram 0%/100% definitivo)
export const rate = d => ((isObj(d) ? numMin(d.correct) : 0) + 1)
  / ((isObj(d) ? numMin(d.seen) : 0) + 2);

const degreeOf = n => {
  const degrees = ensureObj('degrees');
  if (!isObj(degrees[n])) degrees[n] = blankDegree();
  return degrees[n];
};
export function degreeRanking() {
  return [1,2,3,4,5,6,7].map(n => {
    const d = degreeOf(n);
    return { n, ...d, seen: numMin(d.seen), correct: numMin(d.correct),
             msTotal: numMin(d.msTotal), rate: rate(d) };
  }).sort((a, b) => b.rate - a.rate);
}
export function strongest() {
  const r = degreeRanking().filter(d => d.seen >= 3);
  return r.length ? r[0] : null;
}
export function weakest() {
  const r = degreeRanking().filter(d => d.seen >= 3);
  return r.length ? r[r.length - 1] : null;
}
// Par mais confundido: {a, b, count} ou null
export function topConfusion() {
  let best = null;
  for (const [k, count] of Object.entries(ensureObj('confusions'))) {
    const c = num(count, NaN);
    if (!Number.isFinite(c)) continue;
    if (!best || c > best.count) {
      const [a, b] = k.split('>').map(Number);
      if (!(a >= 1 && a <= 7 && b >= 1 && b <= 7)) continue;
      best = { a, b, count: c };
    }
  }
  return best && best.count >= 2 ? best : null;
}
export function overallRate() {
  let seen = 0, correct = 0;
  for (const n of [1,2,3,4,5,6,7]) {
    const d = degreeOf(n);
    seen += numMin(d.seen); correct += Math.min(numMin(d.seen), numMin(d.correct));
  }
  return seen ? { seen, correct, pct: Math.round(100 * correct / seen) } : null;
}
export function todaySeconds() {
  return isObj(state.days) ? numMin(state.days[today()]) : 0;
}
export function streakDays() {
  const days = isObj(state.days) ? state.days : {};
  let streak = 0;
  const d = new Date();
  for (;;) {
    const p = n => String(n).padStart(2, '0');
    const k = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
    if (num(days[k], 0) > 0) { streak++; d.setDate(d.getDate() - 1); }
    else if (streak === 0 && k === today()) { d.setDate(d.getDate() - 1); }
    else break;
  }
  return streak;
}

// Pesos adaptativos p/ sortear graus: erra mais -> aparece mais
export function degreeWeights(pool = [1,2,3,4,5,6,7]) {
  const list = (Array.isArray(pool) && pool.length ? pool : [1,2,3,4,5,6,7])
    .filter(n => Math.round(num(n, NaN)) >= 1 && Math.round(num(n, NaN)) <= 7);
  return (list.length ? list : [1]).map(n => {
    const d = degreeOf(n);
    const weakness = 1 - rate(d);            // 0..1
    const novelty = numMin(d.seen) < 5 ? 0.35 : 0;   // graus pouco vistos entram mais
    return { n, w: 0.35 + weakness * 1.6 + novelty };
  });
}
export function pickWeightedDegree(pool) {
  const ws = degreeWeights(pool);
  const total = ws.reduce((s, x) => s + x.w, 0);
  let r = Math.random() * total;
  for (const x of ws) { r -= x.w; if (r <= 0) return x.n; }
  return ws[ws.length - 1].n;
}

// Recomendação de próximo passo (dashboard)
export function recommendation() {
  const conf = topConfusion();
  if (conf) return { kind:'confusion', a: conf.a, b: conf.b,
    text:`Tu confunde ${conf.a} com ${conf.b} — treino focado nesses dois, em tonalidades variadas.` };
  const weak = weakest();
  if (weak && weak.rate < 0.65) return { kind:'degree', degree: weak.n,
    text:`O grau ${weak.n} é teu ponto fraco agora (${Math.round(weak.rate*100)}%). Revisão guiada dele.` };
  const learned = Array.isArray(state.learned) ? state.learned : [];
  if (learned.length < 7) {
    const next = [1,2,3,4,5,6,7].find(n => !learned.includes(n));
    return { kind:'learn', degree: next, text:`Continua a trilha: conhecer o grau ${next} pelo ouvido.` };
  }
  return { kind:'recognition', text:'Base pronta. Sobe o nível: reconhecimento de progressões completas.' };
}
