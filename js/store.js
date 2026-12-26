// HARMONIC — persistência local + treinamento adaptativo
const LS_KEY = 'harmonic-v1';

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
  musicas: {},             // biblioteca: musicaId -> {jogadas, melhor, total}
  custom: [],              // progressões criadas {name, degrees, keyId}
  favorites: [],           // ids de progressões favoritas
});

let state = load();
function load() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    const base = defaultState();
    return { ...base, ...parsed, settings: { ...base.settings, ...(parsed.settings || {}) },
             degrees: { ...base.degrees, ...(parsed.degrees || {}) } };
  } catch (_) { return defaultState(); }
}
export function save() { try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (_) {} }
export const S = () => state;
export function setSetting(k, v) { state.settings[k] = v; save(); }

const today = () => new Date().toISOString().slice(0, 10);

export function addTrainingSeconds(sec) {
  state.totalSeconds += sec;
  state.days[today()] = (state.days[today()] || 0) + sec;
  save();
}

export function recordAnswer({ degree, answered, correct, ms, keyId, type }) {
  if (degree && state.degrees[degree]) {
    const d = state.degrees[degree];
    d.seen++; if (correct) d.correct++;
    if (ms) d.msTotal += ms;
    if (!correct && answered && answered !== degree) {
      const k = `${degree}>${answered}`;
      state.confusions[k] = (state.confusions[k] || 0) + 1;
    }
  }
  if (keyId) {
    const k = state.byKey[keyId] ||= { seen: 0, correct: 0 };
    k.seen++; if (correct) k.correct++;
  }
  if (type) {
    const t = state.byType[type] ||= { seen: 0, correct: 0 };
    t.seen++; if (correct) t.correct++;
  }
  save();
}

export function recordSession({ type, seconds, correct = 0, total = 0 }) {
  state.sessions.unshift({ date: new Date().toISOString(), type, seconds, correct, total });
  state.sessions = state.sessions.slice(0, 60);
  addTrainingSeconds(seconds);
  save();
}

export function markLearned(degree) {
  if (!state.learned.includes(degree)) { state.learned.push(degree); save(); }
}

// Cursos didáticos (js/cursos.js): progresso por aula, sem tocar nos
// dados antigos — estado salvo sem `aulas` ganha o objeto vazio no load.
export function aulaConcluida(aulaId) {
  return !!(state.aulas && state.aulas[aulaId] && state.aulas[aulaId].done);
}
export function marcarAula(aulaId, done = true) {
  if (!state.aulas) state.aulas = {};
  if (done) state.aulas[aulaId] = { done: true, date: new Date().toISOString() };
  else delete state.aulas[aulaId];
  save();
}
export function progressoAulas(aulaIds) {
  const total = aulaIds.length;
  const done = aulaIds.filter(id => aulaConcluida(id)).length;
  return { done, total, pct: total ? Math.round(100 * done / total) : 0 };
}

// Biblioteca de músicas: melhor pontuação por música
export function registrarMusica(musicaId, acertos, total) {
  if (!state.musicas) state.musicas = {};
  const m = state.musicas[musicaId] || { jogadas: 0, melhor: 0, total };
  m.jogadas++; m.total = total;
  if (acertos > m.melhor) m.melhor = acertos;
  state.musicas[musicaId] = m;
  save();
  return m;
}
export function progressoMusica(musicaId) {
  return (state.musicas && state.musicas[musicaId]) || null;
}

// Taxa com suavização (poucas amostras não viram 0%/100% definitivo)
export const rate = d => (d.correct + 1) / (d.seen + 2);

export function degreeRanking() {
  return [1,2,3,4,5,6,7].map(n => ({ n, ...state.degrees[n], rate: rate(state.degrees[n]) }))
    .sort((a, b) => b.rate - a.rate);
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
  for (const [k, count] of Object.entries(state.confusions)) {
    if (!best || count > best.count) {
      const [a, b] = k.split('>').map(Number);
      best = { a, b, count };
    }
  }
  return best && best.count >= 2 ? best : null;
}
export function overallRate() {
  let seen = 0, correct = 0;
  for (const d of Object.values(state.degrees)) { seen += d.seen; correct += d.correct; }
  return seen ? { seen, correct, pct: Math.round(100 * correct / seen) } : null;
}
export function todaySeconds() { return state.days[today()] || 0; }
export function streakDays() {
  let streak = 0;
  const d = new Date();
  for (;;) {
    const k = d.toISOString().slice(0, 10);
    if (state.days[k] > 0) { streak++; d.setDate(d.getDate() - 1); }
    else if (streak === 0 && k === today()) { d.setDate(d.getDate() - 1); }
    else break;
  }
  return streak;
}

// Pesos adaptativos p/ sortear graus: erra mais -> aparece mais
export function degreeWeights(pool = [1,2,3,4,5,6,7]) {
  return pool.map(n => {
    const d = state.degrees[n];
    const weakness = 1 - rate(d);            // 0..1
    const novelty = d.seen < 5 ? 0.35 : 0;   // graus pouco vistos entram mais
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
  if (state.learned.length < 7) {
    const next = [1,2,3,4,5,6,7].find(n => !state.learned.includes(n));
    return { kind:'learn', degree: next, text:`Continua a trilha: conhecer o grau ${next} pelo ouvido.` };
  }
  return { kind:'recognition', text:'Base pronta. Sobe o nível: reconhecimento de progressões completas.' };
}
