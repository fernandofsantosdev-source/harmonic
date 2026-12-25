// HARMONIC — app (router + telas). Áudio em audio.js, teoria em theory.js,
// progresso/adaptativo em store.js. Tudo local, funciona offline após carregar.
import * as T from './theory.js';
import * as A from './audio.js';
import * as ST from './store.js';
import { PATHS, pathById } from './paths.js';

const app = document.getElementById('app');
const tabbar = document.getElementById('tabbar');
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let currentSeq = null;          // sequência tocando (p/ cancelar ao trocar de tela)
let sessionStart = null;        // início da sessão de treino atual

function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2600);
}
function stopAudio() {
  if (currentSeq) { currentSeq.cancel(); currentSeq = null; }
  A.stopAll();
  if (window.speechSynthesis) speechSynthesis.cancel();
}
const settings = () => ST.S().settings;
const PATH_ACCENTS = { completo:'#ff7a1a', gospel:'#ffb020', forro:'#4ade80',
  conservatorio:'#2dd4bf', bossa:'#38bdf8', pop:'#f472b6', sertanejo:'#f59e0b' };
const waveBars = () => Array.from({length: 36}, (_, i) => {
  const h = 22 + Math.round(66 * Math.abs(Math.sin(i * 0.62)) * (0.55 + 0.45 * Math.sin(i * 1.7)));
  return `<i style="height:${h}%;animation-delay:${(i * 0.055).toFixed(2)}s"></i>`;
}).join('');
const curKey = () => T.keyById(settings().keyId);
const randomKey = () => T.rand(T.KEYS);
function speak(text) {
  if (!settings().narration || !window.speechSynthesis) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'pt-BR'; u.rate = 0.95;
  speechSynthesis.speak(u);
}
const fmtMin = sec => sec < 60 ? `${Math.round(sec)}s` : `${Math.floor(sec/60)}min${sec%60?` ${Math.round(sec%60)}s`:''}`;

// ---------- navegação ----------
const TABS = [
  { id:'inicio',  ico:'◎', label:'Início' },
  { id:'trilha',  ico:'♫', label:'Trilha' },
  { id:'treinar', ico:'🎧', label:'Treinar' },
  { id:'imersao', ico:'🌙', label:'Imersão' },
  { id:'ajustes', ico:'⚙', label:'Ajustes' },
];
let route = { name:'inicio', params:{} };
function go(name, params = {}) {
  stopAudio(); stopImmersion(false);
  route = { name, params };
  render();
  window.scrollTo(0, 0);
}
function render() {
  tabbar.innerHTML = TABS.map(t =>
    `<button data-tab="${t.id}" class="${route.name===t.id?'on':''}" aria-label="${t.label}">
       <span class="ico">${t.ico}</span>${t.label}</button>`).join('');
  tabbar.querySelectorAll('button').forEach(b => b.onclick = () => go(b.dataset.tab));
  const views = { inicio:viewHome, trilha:viewTrail, licao:viewLesson, treinar:viewTrain,
    exercicio:viewExercise, caminho:viewPath, curso:viewCourse, modulo:viewModule,
    'aula-guiada':viewGuidedLesson, 'curso-treino':viewCourseTraining, imersao:viewImmersion, personalizado:viewCustom, ajustes:viewSettings };
  (views[route.name] || viewHome)();
}
function header(sub = 'sente a harmonia') {
  return `<div class="topbar">
    <div class="logo-mark" aria-hidden="true"><svg width="30" height="30" viewBox="0 0 512 512">
      <path d="M40 256 Q110 140 180 256 T320 256 T460 256" fill="none" stroke="#ff7a1a" stroke-width="34" stroke-linecap="round"/>
      <path d="M40 330 Q110 250 180 330 T320 330 T460 330" fill="none" stroke="#2dd4bf" stroke-width="22" stroke-linecap="round"/>
    </svg></div>
    <div><div class="wordmark">HARM<span>O</span>NIC</div><div class="tagline">${esc(sub)}</div></div>
    <div class="spacer"></div>
    <button class="icon-btn" id="h-settings" aria-label="Ajustes">⚙</button>
  </div>`;
}
function bindHeader() {
  const b = document.getElementById('h-settings');
  if (b) b.onclick = () => go('ajustes');
}

// ---------- INÍCIO / DASHBOARD ----------
function viewHome() {
  const s = ST.S(), overall = ST.overallRate(), strong = ST.strongest(), weak = ST.weakest();
  const rec = ST.recommendation();
  const goalSec = settings().goalMin * 60, todaySec = ST.todaySeconds();
  const goalPct = Math.min(100, Math.round(100 * todaySec / goalSec));
  const ranking = ST.degreeRanking().sort((a,b) => a.n - b.n);
  const totalSeen = ranking.reduce((x,d) => x + d.seen, 0);
  app.innerHTML = `<div class="view">${header()}
    <section class="hero">
      <h1>Teu ouvido,<br><span class="orange">tua harmonia.</span></h1>
      <p>Reconhece graus e funções pelo sentimento — repouso, tensão,
      preparação e resolução — sem depender de cifra.</p>
      <div class="wave" aria-hidden="true">${waveBars()}</div>
    </section>

    <div class="card" style="margin-top:16px">
      <div class="row" style="justify-content:space-between">
        <div><div class="stat-label">Meta de hoje</div>
        <div class="stat-num">${fmtMin(todaySec)} <span class="small">/ ${settings().goalMin}min</span></div></div>
        <div class="center"><div class="stat-label">Sequência</div>
        <div class="stat-num">${ST.streakDays()}<span class="small"> dia${ST.streakDays()===1?'':'s'}</span></div></div>
        <div class="center"><div class="stat-label">Acertos</div>
        <div class="stat-num">${overall ? overall.pct + '%' : '—'}</div></div>
      </div>
      <div class="progress" style="margin-top:14px"><div style="width:${goalPct}%"></div></div>
      <p class="small" style="margin-top:12px"><strong class="teal">Próximo passo:</strong> ${esc(rec.text)}</p>
      <button class="btn primary block" id="rec-btn" style="margin-top:14px">▶ Começar agora</button>
    </div>

    <div class="grid cols2" style="margin-top:14px">
      <div class="card"><div class="stat-label">Grau mais forte</div>
        <div class="stat-num">${strong ? T.degreeInfo(strong.n).roman : '—'}</div>
        <p class="small">${strong ? `${Math.round(strong.rate*100)}% de reconhecimento` : 'Faz alguns exercícios pra descobrir.'}</p></div>
      <div class="card"><div class="stat-label">Maior dificuldade</div>
        <div class="stat-num">${weak ? T.degreeInfo(weak.n).roman : '—'}</div>
        <p class="small">${weak ? `${Math.round(weak.rate*100)}% — o treino adaptativo já foca nele.` : 'Sem dados ainda.'}</p></div>
    </div>

    <h2>Reconhecimento por grau</h2>
    <div class="card"><div class="bars">
      ${ranking.map(d => `<div class="bar-row">
        <span class="roman">${T.degreeInfo(d.n).roman}</span>
        <div class="bar-track"><div class="bar-fill ${d.rate<0.6?'low':''}" style="width:${d.seen?Math.round(d.rate*100):0}%"></div></div>
        <span class="small">${d.seen ? Math.round(d.rate*100)+'%' : 'novo'}</span></div>`).join('')}
    </div>
    <p class="tiny" style="margin-top:12px">${totalSeen} respostas registradas · tempo total de treino: ${fmtMin(s.totalSeconds)}</p></div>

    <button class="menu-item" id="home-course" style="margin-top:22px;--accent:#ff7a1a">
      <div class="ico">🎓</div>
      <div style="flex:1"><h3>Curso de Percepção dos Graus</h3>
      <p>Um grau de cada vez, 6 fases por grau, critério 8/10 pra avançar.
      Começa pelo I e pelo V — a base de tudo.</p></div>
      <span class="arrow">›</span></button>

    <h2>Caminhos de ouvido</h2>
    <p class="small" style="margin-bottom:12px">Cada estilo treina o ouvido do seu jeito:
    progressões, timbre, andamento e tonalidades típicas.</p>
    <div class="grid cols2">
      ${PATHS.map(p => `<button class="menu-item" data-path="${p.id}"
          style="--accent:${PATH_ACCENTS[p.id] || '#ff7a1a'}">
        <div class="ico">${p.ico}</div>
        <div><h3>${p.name}</h3><p>${p.tagline}</p></div><span class="arrow">›</span></button>`).join('')}
    </div>

    <h2>Últimas sessões</h2>
    <div class="card">${s.sessions.length ? s.sessions.slice(0,5).map(x => `
      <div class="switch-row"><div><strong>${esc(x.type)}</strong>
      <div class="tiny">${new Date(x.date).toLocaleDateString('pt-BR')} · ${fmtMin(x.seconds)}${x.total?` · ${x.correct}/${x.total} acertos`:''}</div></div>
      <span class="teal">♫</span></div>`).join('')
      : '<p>Nenhuma sessão ainda. Toca em “Começar agora” e ouve o primeiro acorde em segundos.</p>'}
    </div>
  </div>`;
  bindHeader();
  document.getElementById('home-course').onclick = () => go('curso');
  app.querySelectorAll('[data-path]').forEach(b =>
    b.onclick = () => go('caminho', { pathId: b.dataset.path }));
  document.getElementById('rec-btn').onclick = () => {
    A.ensureCtx();
    if (rec.kind === 'learn') go('licao', { degree: rec.degree });
    else if (rec.kind === 'confusion') go('exercicio', { type:'confusion', a: rec.a, b: rec.b });
    else if (rec.kind === 'degree') go('licao', { degree: rec.degree });
    else go('exercicio', { type:'recognition' });
  };
}

// ---------- TRILHA ----------
const STAGES = [
  { n:1, title:'Sentindo os graus', desc:'Um grau de cada vez: ouvir, sentir, reconhecer. I, IV e V primeiro — depois o resto.' },
  { n:2, title:'Comparação auditiva', desc:'Dois acordes, uma pergunta: qual repousa, qual tensiona, qual prepara?' },
  { n:3, title:'Funções harmônicas', desc:'Tônica, subdominante e dominante — e as progressões que movem louvor e pop.' },
  { n:4, title:'Reconhecimento de graus', desc:'Progressões sem mostrar os acordes. Tu responde o que ouviu.' },
  { n:5, title:'Antecipação harmônica', desc:'A sequência para antes do próximo acorde. Qual vem agora?' },
  { n:6, title:'Aplicação musical', desc:'Progressões de louvor e pop em vários timbres, do piano à banda completa.' },
];
function viewTrail() {
  const learned = ST.S().learned;
  app.innerHTML = `<div class="view">${header('trilha de aprendizagem')}
    <h1>Trilha</h1>
    <p style="margin:8px 0 18px">Ouvir → perceber → comparar → responder → entender → repetir em outra tonalidade.
    Sem teoria antes do som.</p>
    <button class="menu-item" id="trail-course" style="margin-bottom:20px;--accent:#ff7a1a">
      <div class="ico">🎓</div>
      <div style="flex:1"><h3>Curso de Percepção dos Graus</h3>
      <p>O caminho guiado pra realmente reconhecer cada grau: aula, contraste,
      critério 8/10 e domínio por grau. Começa aqui.</p></div>
      <span class="arrow">›</span></button>
    <h2 style="margin-top:0">Etapa 1 · Os sete graus</h2>
    <div class="grid cols3">
      ${T.DEGREES.map(d => `<button class="answer" data-degree="${d.n}">
        <span class="big">${d.roman}</span>
        <span class="sub">${d.name} · ${T.FUNCTIONS[d.fn].name}</span>
        <span class="sub">${learned.includes(d.n) ? '<span class="teal">✓ conhecido</span>' : 'ouvir agora'}</span>
      </button>`).join('')}
    </div>
    ${STAGES.slice(1).map(st => `
      <button class="menu-item" data-stage="${st.n}" style="margin-top:14px">
        <div class="ico ${st.n%2?'':'teal'}">${['','♩','⇄','ƒ','🎧','⏭','🎸'][st.n]}</div>
        <div><h3>Etapa ${st.n} · ${st.title}</h3><p>${st.desc}</p></div>
        <span class="arrow">›</span>
      </button>`).join('')}
  </div>`;
  bindHeader();
  document.getElementById('trail-course').onclick = () => go('curso');
  app.querySelectorAll('[data-degree]').forEach(b =>
    b.onclick = () => go('licao', { degree: Number(b.dataset.degree) }));
  app.querySelectorAll('[data-stage]').forEach(b => b.onclick = () => {
    const st = Number(b.dataset.stage);
    if (st === 2) go('exercicio', { type:'compare' });
    else if (st === 3) go('exercicio', { type:'function' });
    else if (st === 4) go('exercicio', { type:'recognition' });
    else if (st === 5) go('exercicio', { type:'anticipation' });
    else go('exercicio', { type:'application' });
  });
}

// ---------- LIÇÃO DE UM GRAU ----------
function viewLesson() {
  const degree = route.params.degree || 1;
  const info = T.degreeInfo(degree);
  let key = curKey();
  const s = settings();
  app.innerHTML = `<div class="view">${header(`grau ${info.roman}`)}
    <div class="degree-hero">
      <div class="roman">${info.roman}</div>
      <h1 style="font-size:1.4rem">${info.name} · função ${T.FUNCTIONS[info.fn].name.toLowerCase()}</h1>
      <p class="small" id="lesson-chord"></p>
    </div>
    <div class="center">
      <button class="play-orb" id="play-degree" aria-label="Ouvir o grau ${info.roman}">▶</button>
      <p class="small">Primeiro a casa (I), depois o ${info.roman}. Sente o que muda.</p>
    </div>
    <div class="row" style="justify-content:center;margin-top:16px" id="key-chips">
      ${T.KEYS.slice(0,6).map(k => `<button class="chip ${k.id===key.id?'on':''}" data-key="${k.id}">${k.name.replace(' maior','')}</button>`).join('')}
      <button class="chip" id="key-random">🎲 outra tonalidade</button>
    </div>
    <div class="card" style="margin-top:20px">
      <h3 class="orange">A sensação</h3><p>${esc(info.feel)}</p>
      <h3 class="teal" style="margin-top:16px">O comportamento</h3><p>${esc(info.behavior)}</p>
      <h3 style="margin-top:16px">Relação com a tônica</h3><p>${esc(info.relation)}</p>
      <p class="tiny" style="margin-top:14px">Sensação harmônica depende de contexto, timbre e andamento —
      o que tu treina aqui é a tendência do grau dentro da tonalidade, não uma emoção fixa do acorde.</p>
    </div>
    <div class="row" style="margin-top:18px">
      <button class="btn ghost" id="only-degree">Ouvir só o ${info.roman}</button>
      <button class="btn ghost" id="with-seventh">Com sétima (${T.chordName(key, degree, true)})</button>
    </div>
    <button class="btn primary block" id="lesson-quiz" style="margin-top:16px">
      Treinar reconhecer o ${info.roman} →</button>
    <div class="row" style="margin-top:14px;justify-content:space-between">
      ${degree > 1 ? `<button class="btn ghost small-btn" id="prev-degree">‹ ${T.degreeInfo(degree-1).roman}</button>` : '<span></span>'}
      ${degree < 7 ? `<button class="btn ghost small-btn" id="next-degree">${T.degreeInfo(degree+1).roman} ›</button>` : '<span></span>'}
    </div>
  </div>`;
  bindHeader();
  ST.markLearned(degree);
  const chordLabel = () => {
    document.getElementById('lesson-chord').textContent =
      `Em ${key.name}: I = ${T.chordName(key,1)} · ${info.roman} = ${T.chordName(key,degree)}`;
  };
  chordLabel();
  const playPair = (seventh = false) => {
    A.ensureCtx(); stopAudio();
    const chords = [T.chordFor(key, 1), T.chordFor(key, degree, { seventh })];
    currentSeq = A.playSequence(chords, { bpm: s.bpm, beatsPerChord: 4,
      instrument: s.instrument, bass: s.bass });
    const orb = document.getElementById('play-degree');
    orb.classList.add('playing'); orb.textContent = '♫';
    currentSeq.promise.then(() => { orb.classList.remove('playing'); orb.textContent = '▶'; });
  };
  document.getElementById('play-degree').onclick = () => playPair(false);
  document.getElementById('only-degree').onclick = () => {
    A.ensureCtx(); stopAudio();
    A.playChord(T.chordFor(key, degree), { instrument: s.instrument, bass: s.bass, dur: 2.6 });
  };
  document.getElementById('with-seventh').onclick = () => playPair(true);
  app.querySelectorAll('[data-key]').forEach(b => b.onclick = () => {
    key = T.keyById(b.dataset.key);
    app.querySelectorAll('[data-key]').forEach(x => x.classList.toggle('on', x === b));
    chordLabel(); playPair(false);
  });
  document.getElementById('key-random').onclick = () => { key = randomKey(); chordLabel(); playPair(false); toast(key.name); };
  document.getElementById('lesson-quiz').onclick = () =>
    go('exercicio', { type:'degree-focus', degree });
  const prev = document.getElementById('prev-degree'), next = document.getElementById('next-degree');
  if (prev) prev.onclick = () => go('licao', { degree: degree - 1 });
  if (next) next.onclick = () => go('licao', { degree: degree + 1 });
}

// ---------- TREINAR (menu) ----------
const EXERCISES = [
  { type:'compare',      ico:'⇄', title:'Comparação auditiva', desc:'Dois acordes: qual repousa, qual tensiona, qual prepara?' },
  { type:'function',     ico:'ƒ', title:'Funções harmônicas', desc:'Tônica, subdominante ou dominante — pelo sentimento.' },
  { type:'recognition',  ico:'🎧', title:'Reconhecimento de graus', desc:'Ouve a progressão escondida e responde grau por grau.' },
  { type:'anticipation', ico:'⏭', title:'Antecipação', desc:'A sequência para. Qual acorde vem agora?' },
  { type:'application',  ico:'🎸', title:'Louvor & pop aplicado', desc:'Progressões reais de louvor e pop, timbres variados.' },
  { type:'interval',     ico:'↕', title:'Intervalos', desc:'Distância entre duas notas, sem precisar do nome delas.' },
  { type:'bass',         ico:'𝄢', title:'Ouvido de baixo', desc:'Segue a fundamental: que grau o baixo tá marcando?' },
  { type:'cadence',      ico:'⛪', title:'Cadências', desc:'Perfeita, plagal, enganosa ou meia — como a frase termina?' },
  { type:'custom',       ico:'✎', title:'Modo personalizado', desc:'Monta tua progressão, escolhe tonalidade, graus e timbre.' },
];
function viewTrain() {
  const conf = ST.topConfusion();
  app.innerHTML = `<div class="view">${header('treinamento auditivo')}
    <h1>Treinar</h1>
    <p style="margin:8px 0 18px">Sessões curtas de 8 perguntas. O sistema pesa mais os graus
    que tu erra — e muda tonalidade e timbre pra tu não decorar posição, e sim função.</p>
    ${conf ? `<button class="menu-item" id="confusion-btn" style="margin-bottom:14px;border-color:rgba(255,122,26,.5)">
      <div class="ico">◎</div><div><h3>Treino focado: ${T.degreeInfo(conf.a).roman} × ${T.degreeInfo(conf.b).roman}</h3>
      <p>Tu confundiu esses dois ${conf.count} vezes. Comparação direta em várias tonalidades.</p></div>
      <span class="arrow">›</span></button>` : ''}
    <div class="grid">
      ${EXERCISES.map(e => `<button class="menu-item" data-ex="${e.type}">
        <div class="ico ${['function','bass','custom'].includes(e.type)?'teal':''}">${e.ico}</div>
        <div><h3>${e.title}</h3><p>${e.desc}</p></div><span class="arrow">›</span></button>`).join('')}
    </div>
  </div>`;
  bindHeader();
  const cb = document.getElementById('confusion-btn');
  if (cb) cb.onclick = () => go('exercicio', { type:'confusion', a: conf.a, b: conf.b });
  app.querySelectorAll('[data-ex]').forEach(b => b.onclick = () => {
    if (b.dataset.ex === 'custom') go('personalizado');
    else go('exercicio', { type: b.dataset.ex });
  });
}

// ---------- GERADORES DE PERGUNTA ----------
const FN_TENSION = { T:0, S:1, D:2 };
function seqPlayer(degrees, key, opts = {}) {
  return () => {
    A.ensureCtx(); stopAudio();
    const s = settings();
    const chords = degrees.map(d => T.chordFor(key, d, {
      seventh: opts.seventh ?? s.seventh,
      inversion: opts.inversions && Math.random() < 0.35 ? T.rand([1,2]) : 0,
      open: Math.random() < 0.3,
    }));
    currentSeq = A.playSequence(chords, {
      bpm: opts.bpm || s.bpm, beatsPerChord: opts.beats || 4,
      instrument: opts.instrument || s.instrument,
      bass: opts.bass ?? s.bass, onChord: opts.onChord,
    });
    return currentSeq.promise;
  };
}
const degreeAnswers = pool => pool.map(d => ({
  value: d, label: T.degreeInfo(d).roman, sub: T.degreeInfo(d).name,
}));

function genCompare() {
  const key = Math.random() < 0.6 ? randomKey() : curKey();
  const kinds = [
    { q:'Qual dos dois transmite mais repouso?', pick:(a,b)=> FN_TENSION[T.degreeInfo(a).fn] < FN_TENSION[T.degreeInfo(b).fn] ? a : b,
      why:d=>`O ${T.degreeInfo(d).roman} é função ${T.FUNCTIONS[T.degreeInfo(d).fn].name.toLowerCase()}: ${T.degreeInfo(d).feel}` },
    { q:'Qual dos dois cria mais tensão?', pick:(a,b)=> FN_TENSION[T.degreeInfo(a).fn] > FN_TENSION[T.degreeInfo(b).fn] ? a : b,
      why:d=>`O ${T.degreeInfo(d).roman} tensiona porque é função ${T.FUNCTIONS[T.degreeInfo(d).fn].name.toLowerCase()}. ${T.degreeInfo(d).behavior}` },
    { q:'Qual dos dois parece preparar o próximo acorde?', pick:(a,b)=> T.degreeInfo(a).fn==='S' ? a : b,
      why:d=>`O ${T.degreeInfo(d).roman} é subdominante: sai de casa e aponta pra frente. ${T.degreeInfo(d).behavior}` },
  ];
  let a, b, kind;
  do { a = T.rand([1,2,3,4,5,6,7]); b = T.rand([1,2,3,4,5,6,7]); kind = T.rand(kinds); }
  while (a === b || FN_TENSION[T.degreeInfo(a).fn] === FN_TENSION[T.degreeInfo(b).fn]
         || (kind.q.includes('preparar') && T.degreeInfo(a).fn !== 'S' && T.degreeInfo(b).fn !== 'S'));
  const correct = kind.pick(a, b);
  const order = T.shuffle([a, b]);
  return {
    prompt: kind.q, sub: `Em ${key.name}. Primeiro a casa (I) pra referência, depois os dois candidatos.`,
    play: seqPlayer([1, ...order], key, { beats: 3 }),
    answers: order.map((d, i) => ({ value: d, label: i === 0 ? 'Primeiro' : 'Segundo',
      sub: 'acorde ' + (i === 0 ? '1' : '2') })),
    correct: [correct],
    explain: () => `Era o ${T.degreeInfo(correct).roman} (${T.chordName(key, correct)} em ${key.name}). ${kind.why(correct)}`,
    record: { degree: correct },
  };
}

function genFunction() {
  const key = Math.random() < 0.6 ? randomKey() : curKey();
  const degree = ST.pickWeightedDegree([1,2,3,4,5,6,7]);
  const fn = T.degreeInfo(degree).fn;
  return {
    prompt: 'Que função esse acorde exerce?', sub: `Casa primeiro (I), depois o acorde misterioso em ${key.name}.`,
    play: seqPlayer([1, degree], key, { beats: 3 }),
    answers: ['T','S','D'].map(f => ({ value: f, label: T.FUNCTIONS[f].name,
      sub: { T:'repouso', S:'preparação', D:'tensão' }[f] })),
    correct: [fn],
    explain: () => `Era o ${T.degreeInfo(degree).roman} (${T.chordName(key, degree)}), função ${T.FUNCTIONS[fn].name.toLowerCase()}. ${T.FUNCTIONS[fn].desc}`,
    record: { degree, answeredFrom: v => ({ T:1, S:4, D:5 })[v] },
  };
}

function genDegreeFocus(focus) {
  const key = randomKey();
  const pool = T.shuffle([focus, ...T.shuffle([1,2,3,4,5,6,7].filter(d => d !== focus)).slice(0,3)]);
  const degree = Math.random() < 0.55 ? focus : T.rand(pool.filter(d => d !== focus));
  return {
    prompt: `Esse é o ${T.degreeInfo(focus).roman} ou outro grau?`,
    sub: `Casa (I) primeiro, depois o acorde em ${key.name}.`,
    play: seqPlayer([1, degree], key, { beats: 3 }),
    answers: degreeAnswers(pool.sort((x,y)=>x-y)),
    correct: [degree],
    explain: () => degree === focus
      ? `Isso, era o ${T.degreeInfo(focus).roman}. ${T.degreeInfo(focus).feel}`
      : `Era o ${T.degreeInfo(degree).roman}, não o ${T.degreeInfo(focus).roman}. Compara: ${T.degreeInfo(degree).feel} Já o ${T.degreeInfo(focus).roman}: ${T.degreeInfo(focus).feel}`,
    record: { degree },
  };
}

function genConfusion(a, b) {
  const key = randomKey();
  const degree = Math.random() < 0.5 ? a : b;
  const instrument = T.rand(A.INSTRUMENTS).id;
  return {
    prompt: `${T.degreeInfo(a).roman} ou ${T.degreeInfo(b).roman}?`,
    sub: `Em ${key.name}, timbre ${A.INSTRUMENTS.find(i=>i.id===instrument).name.toLowerCase()}. Casa (I) de referência primeiro.`,
    play: seqPlayer([1, degree], key, { beats: 3, instrument }),
    answers: degreeAnswers([a, b].sort((x,y)=>x-y)),
    correct: [degree],
    explain: () => `Era o ${T.degreeInfo(degree).roman} (${T.chordName(key, degree)}). ${T.degreeInfo(degree).feel} O outro, ${T.degreeInfo(degree===a?b:a).roman}: ${T.degreeInfo(degree===a?b:a).feel}`,
    record: { degree },
  };
}

function genRecognition(styleFilter) {
  const pool = T.PROGRESSIONS.filter(p => !styleFilter || p.style === styleFilter || p.style === 'base');
  const prog = T.rand(pool);
  const key = randomKey();
  const instrument = styleFilter ? T.rand(A.INSTRUMENTS).id : settings().instrument;
  return {
    prompt: 'Que graus tu ouviu, na ordem?',
    sub: `${prog.degrees.length} acordes em ${key.name}. Toca de novo quantas vezes precisar.`,
    play: seqPlayer(prog.degrees, key, { beats: 3, instrument, inversions: true }),
    answers: degreeAnswers([1,2,3,4,5,6,7]),
    multi: prog.degrees,
    explain: () => `Era ${prog.name} (${prog.degrees.map(d=>T.chordName(key,d)).join(' – ')} em ${key.name}). ${prog.ctx}`,
    record: {},
  };
}

function genAnticipation() {
  const prog = T.rand(T.PROGRESSIONS.filter(p => p.degrees.length >= 3));
  const cut = 2 + Math.floor(Math.random() * (prog.degrees.length - 2));
  const heard = prog.degrees.slice(0, cut);
  const last = heard[heard.length - 1];
  const accepted = T.ANTICIPATION[last].map(x => x.d);
  const key = randomKey();
  return {
    prompt: 'A sequência parou. Qual acorde vem agora?',
    sub: `Tu ouviu ${heard.map(d=>T.degreeInfo(d).roman).join(' – ')} em ${key.name}. Respostas musicalmente justificáveis contam.`,
    play: seqPlayer(heard, key, { beats: 3 }),
    answers: degreeAnswers([1,2,3,4,5,6,7]),
    correct: accepted,
    explain: chosen => {
      const hit = T.ANTICIPATION[last].find(x => x.d === chosen);
      const original = prog.degrees[cut];
      return (hit ? `Boa: ${hit.why}` : `O caminho mais natural depois do ${T.degreeInfo(last).roman} seria ${accepted.map(d=>T.degreeInfo(d).roman).join(' ou ')}.`)
        + ` Na progressão original (${prog.name}) vinha o ${T.degreeInfo(original).roman}.`;
    },
    record: { degree: accepted[0] },
  };
}

function genInterval() {
  const iv = T.rand(T.INTERVALS);
  const base = 55 + Math.floor(Math.random() * 12);
  const down = Math.random() < 0.3;
  const target = down ? base - iv.semis : base + iv.semis;
  const options = T.shuffle([iv, ...T.shuffle(T.INTERVALS.filter(x => x.semis !== iv.semis)).slice(0,3)]);
  return {
    prompt: 'Que intervalo é esse?', sub: down ? 'Segunda nota mais grave que a primeira.' : 'Segunda nota mais aguda que a primeira.',
    play: () => { A.ensureCtx(); stopAudio();
      A.playNote(base, { dur: 1.5 }); A.playNote(target, { when: A.now() + 1.1, dur: 1.8 });
      return new Promise(r => setTimeout(r, 3000)); },
    answers: options.map(o => ({ value: o.semis, label: o.name, sub: `${o.semis} semitom${o.semis>1?'s':''}` })),
    correct: [iv.semis],
    explain: () => `${iv.name} (${T.midiName(base)} → ${T.midiName(target)}). ${iv.feel}`,
    record: {},
  };
}

function genBass() {
  const key = randomKey();
  const degree = ST.pickWeightedDegree([1,2,3,4,5,6,7]);
  const pool = T.shuffle([degree, ...T.shuffle([1,2,3,4,5,6,7].filter(d => d !== degree)).slice(0,3)]).sort((x,y)=>x-y);
  return {
    prompt: 'Que grau o baixo tá marcando?',
    sub: `Primeiro a tônica de ${key.name} no baixo, depois a fundamental misteriosa — só o baixo, sem acorde.`,
    play: () => { A.ensureCtx(); stopAudio();
      const s = settings();
      A.playNote(key.tonic - 12, { instrument:'bass', dur: 1.8 });
      A.playNote(T.degreeRoot(key, degree) - 12, { instrument:'bass', when: A.now() + 1.5, dur: 2.2 });
      if (s.bass) { /* baixo já é o exercício */ }
      return new Promise(r => setTimeout(r, 3900)); },
    answers: degreeAnswers(pool),
    correct: [degree],
    explain: () => `Era a fundamental do ${T.degreeInfo(degree).roman} (${T.midiName(T.degreeRoot(key, degree))}). ${T.degreeInfo(degree).relation}`,
    record: { degree },
  };
}

function genCadence() {
  const cad = T.rand(T.CADENCES);
  const key = randomKey();
  const lead = cad.id === 'meia' ? [4, ...cad.degrees] : [1, ...cad.degrees];
  return {
    prompt: 'Como essa frase termina?', sub: `Cadência em ${key.name}. Sente se conclui, suspende ou engana.`,
    play: seqPlayer(lead, key, { beats: 3 }),
    answers: T.CADENCES.map(c => ({ value: c.id, label: c.name.split(' (')[0], sub: c.name.match(/\((.*)\)/)[1] })),
    correct: [cad.id],
    explain: () => `${cad.name}: ${cad.feel}`,
    record: { degree: cad.degrees[cad.degrees.length - 1] },
  };
}


function genPathRecognition(path) {
  const prog = T.rand(path.progressions);
  const key = T.keyById(T.rand(path.keys));
  const instrument = T.rand(path.instruments);
  return {
    prompt: `${path.ico} ${path.name}: que graus tu ouviu?`,
    sub: `${prog.degrees.length} acordes em ${key.name}, ${A.INSTRUMENTS.find(i=>i.id===instrument).name.toLowerCase()}, ${path.bpm} bpm.`,
    play: seqPlayer(prog.degrees, key, { beats: path.beats, bpm: path.bpm,
      instrument, seventh: path.seventh, inversions: !!path.inversions }),
    answers: degreeAnswers([1,2,3,4,5,6,7]),
    multi: prog.degrees,
    explain: () => `Era ${prog.name} (${prog.degrees.map(d=>T.chordName(key,d,path.seventh)).join(' – ')} em ${key.name}). ${prog.ctx}`,
    record: {},
  };
}

const GENERATORS = {
  compare: genCompare, function: genFunction, recognition: () => genRecognition(),
  application: () => genRecognition(Math.random() < 0.6 ? 'louvor' : 'pop'),
  anticipation: genAnticipation, interval: genInterval, bass: genBass, cadence: genCadence,
};
const EXERCISE_TITLES = Object.fromEntries(EXERCISES.map(e => [e.type, e.title]));
EXERCISE_TITLES['degree-focus'] = 'Reconhecer o grau';
EXERCISE_TITLES['confusion'] = 'Treino focado';
EXERCISE_TITLES['path'] = 'Caminho de ouvido';

// ---------- MOTOR DE SESSÃO ----------
function viewExercise() {
  const type = route.params.type || 'compare';
  const total = 8;
  let idx = 0, score = 0, q = null, answered = false, qStart = 0, multiPos = 0, multiHits = 0;
  sessionStart = Date.now();
  const gen = () => {
    if (type === 'degree-focus') return genDegreeFocus(route.params.degree);
    if (type === 'confusion') return genConfusion(route.params.a, route.params.b);
    if (type === 'path') return genPathRecognition(pathById(route.params.pathId));
    return GENERATORS[type]();
  };
  app.innerHTML = `<div class="view">${header(EXERCISE_TITLES[type] || 'treino')}
    <div class="row" style="justify-content:space-between">
      <h1 style="font-size:1.35rem">${EXERCISE_TITLES[type] || 'Treino'}</h1>
      <span class="chip" id="ex-count"></span>
    </div>
    <div class="progress" style="margin:14px 0 20px"><div id="ex-bar" style="width:0%"></div></div>
    <div class="card">
      <h2 id="ex-prompt" style="margin-top:0"></h2>
      <p class="small" id="ex-sub"></p>
      <div class="seq" id="ex-slots" style="display:none"></div>
      <div class="center" style="margin-top:10px">
        <button class="play-orb" id="ex-play" aria-label="Ouvir">▶</button>
        <p class="tiny">toca pra ouvir · pode repetir</p>
      </div>
      <div class="answers" id="ex-answers"></div>
      <div id="ex-feedback"></div>
      <button class="btn primary block" id="ex-next" style="margin-top:18px;display:none">Próxima →</button>
    </div>
    <button class="btn ghost block" id="ex-quit" style="margin-top:14px">Encerrar sessão</button>
  </div>`;
  bindHeader();
  const $ = id => document.getElementById(id);

  function renderQuestion() {
    q = gen(); answered = false; multiPos = 0; multiHits = 0; qStart = Date.now();
    $('ex-count').textContent = `${idx + 1} de ${total} · ${score} acertos`;
    $('ex-bar').style.width = `${Math.round(100 * idx / total)}%`;
    $('ex-prompt').textContent = q.prompt;
    $('ex-sub').textContent = q.sub || '';
    $('ex-feedback').innerHTML = '';
    $('ex-next').style.display = 'none';
    const slots = $('ex-slots');
    if (q.multi) {
      slots.style.display = 'flex';
      slots.innerHTML = q.multi.map((_, i) =>
        `<div class="slot" data-slot="${i}">?<small>acorde ${i+1}</small></div>`).join('');
    } else slots.style.display = 'none';
    $('ex-answers').innerHTML = q.answers.map((a, i) =>
      `<button class="answer" data-i="${i}"><span class="big">${esc(a.label)}</span>
       ${a.sub ? `<span class="sub">${esc(a.sub)}</span>` : ''}</button>`).join('');
    $('ex-answers').querySelectorAll('.answer').forEach(btn =>
      btn.onclick = () => answer(q.answers[Number(btn.dataset.i)], btn));
    playQ();
  }
  function playQ() {
    const orb = $('ex-play');
    orb.classList.add('playing'); orb.textContent = '♫';
    Promise.resolve(q.play()).then(() => { orb.classList.remove('playing'); orb.textContent = '↻'; });
  }
  $('ex-play').onclick = playQ;

  function finishQuestion(correct, chosenValue) {
    answered = true;
    if (correct) score++;
    const ms = Date.now() - qStart;
    if (q.record && q.record.degree) {
      ST.recordAnswer({ degree: q.record.degree,
        answered: q.record.answeredFrom ? q.record.answeredFrom(chosenValue)
          : (typeof chosenValue === 'number' ? chosenValue : null),
        correct, ms, keyId: settings().keyId, type });
    } else {
      ST.recordAnswer({ correct, ms, type });
    }
    $('ex-feedback').innerHTML = `<div class="feedback ${correct ? 'good' : 'bad'}">
      <strong>${correct ? '✓ Isso aí.' : '✗ Não foi dessa vez.'}</strong>
      <p style="margin-top:6px">${esc(q.explain(chosenValue))}</p></div>`;
    $('ex-next').style.display = 'block';
    $('ex-next').textContent = idx + 1 >= total ? 'Ver resultado →' : 'Próxima →';
    $('ex-count').textContent = `${idx + 1} de ${total} · ${score} acertos`;
  }
  function answer(a, btn) {
    if (answered) return;
    A.ensureCtx();
    if (q.multi) {
      const expected = q.multi[multiPos];
      const slot = app.querySelector(`[data-slot="${multiPos}"]`);
      const hit = a.value === expected;
      if (hit) multiHits++;
      slot.textContent = '';
      slot.innerHTML = `${T.degreeInfo(expected).roman}<small>${hit ? '✓' : 'era esse'}</small>`;
      slot.classList.add('filled');
      slot.style.borderColor = hit ? 'var(--good)' : 'var(--bad)';
      ST.recordAnswer({ degree: expected, answered: a.value, correct: hit,
        ms: Date.now() - qStart, type });
      multiPos++;
      if (multiPos >= q.multi.length) {
        app.querySelectorAll('#ex-answers .answer').forEach(b => b.disabled = true);
        finishQuestion(multiHits === q.multi.length, a.value);
        if (multiHits < q.multi.length && multiHits > 0) {
          $('ex-feedback').querySelector('strong').textContent =
            `Quase: ${multiHits} de ${q.multi.length} graus certos.`;
        }
      }
      return;
    }
    const correct = q.correct.includes(a.value);
    app.querySelectorAll('#ex-answers .answer').forEach(b => {
      b.disabled = true;
      const v = q.answers[Number(b.dataset.i)].value;
      if (q.correct.includes(v)) b.classList.add(b === btn ? 'correct' : 'reveal');
      else if (b === btn) b.classList.add('wrong');
    });
    finishQuestion(correct, a.value);
  }
  $('ex-next').onclick = () => {
    idx++;
    if (idx >= total) return finishSession();
    renderQuestion();
  };
  function finishSession() {
    const seconds = Math.round((Date.now() - sessionStart) / 1000);
    ST.recordSession({ type: EXERCISE_TITLES[type] || 'Treino', seconds, correct: score, total });
    stopAudio();
    const pct = Math.round(100 * score / total);
    app.innerHTML = `<div class="view">${header('sessão concluída')}
      <div class="card center" style="padding:36px 22px">
        <div class="stat-num" style="font-size:3.2rem">${score}/${total}</div>
        <h2 style="margin-top:6px">${pct >= 85 ? 'Ouvido afiado. 🔥' : pct >= 60 ? 'Tá pegando o sentimento.' : 'É assim que o ouvido aprende — repetindo.'}</h2>
        <p>${pct}% de acertos em ${fmtMin(seconds)}. ${ST.topConfusion()
          ? `Teu ponto de atenção: ${T.degreeInfo(ST.topConfusion().a).roman} × ${T.degreeInfo(ST.topConfusion().b).roman}.`
          : 'O treino adaptativo já ajustou os próximos exercícios.'}</p>
        <div class="row" style="justify-content:center;margin-top:22px">
          <button class="btn primary" id="again">Mais uma sessão</button>
          <button class="btn ghost" id="home-btn">Início</button>
        </div>
      </div></div>`;
    bindHeader();
    document.getElementById('again').onclick = () => go('exercicio', route.params);
    document.getElementById('home-btn').onclick = () => go('inicio');
  }
  $('ex-quit').onclick = () => {
    if (idx > 0) ST.recordSession({ type: EXERCISE_TITLES[type] || 'Treino',
      seconds: Math.round((Date.now() - sessionStart) / 1000), correct: score, total: idx });
    go('treinar');
  };
  renderQuestion();
}

// ---------- MODO IMERSÃO / DESCANSO ----------
const IMMERSION_PROFILES = [
  { id:'familiar', name:'Familiarização', desc:'Acordes e voltas pra casa, sem pressa. Pra acostumar o ouvido.' },
  { id:'funcoes',  name:'Funções', desc:'Repouso → preparação → tensão → resolução, em ciclo.' },
  { id:'graus',    name:'Graus', desc:'Os sete graus em ordens variadas, sempre ancorados no I.' },
  { id:'progs',    name:'Progressões', desc:'Sequências completas de louvor, pop e clássicos.' },
  { id:'baixo',    name:'Baixo', desc:'Só as fundamentais. Treina seguir o movimento harmônico pelo grave.' },
  { id:'revisao',  name:'Revisão', desc:'Reforça os graus que tu mais erra, segundo teu histórico.' },
];
let immersion = null; // {token, endsAt, timerInt, paused, remaining, rest, startedAt, profile}
const sleep = ms => new Promise(r => setTimeout(r, ms));

function immersionSequence(profile, cfg = {}) {
  if (cfg.progressions) return [...T.rand(cfg.progressions).degrees];
  switch (profile) {
    case 'familiar': return [1, ST.pickWeightedDegree([1,4,5,6]), 1, ST.pickWeightedDegree([2,3,4,6])];
    case 'funcoes': return [T.rand([1,3,6]), T.rand([2,4]), T.rand([5,5,7]), 1];
    case 'graus': return [1, ...T.shuffle([2,3,4,5,6,7])];
    case 'progs': return [...T.rand(T.PROGRESSIONS).degrees];
    case 'baixo': return [...T.rand(T.PROGRESSIONS).degrees];
    case 'revisao': {
      const weak = ST.degreeRanking().slice(-3).map(d => d.n);
      return [1, T.rand(weak), T.rand([4,5]), 1, T.rand(weak), 5, 1];
    }
    default: return [1,4,5,1];
  }
}

async function immersionLoop(cfg) {
  const token = immersion.token;
  while (immersion && immersion.token === token && Date.now() < immersion.endsAt) {
    if (immersion.paused) { await sleep(400); continue; }
    const key = cfg.rotateKey ? randomKey() : curKey();
    const instrument = cfg.rotateInstrument
      ? T.rand(A.INSTRUMENTS.filter(i => i.id !== 'band')).id : cfg.instrument;
    const degrees = immersionSequence(cfg.profile, cfg);
    const label = document.getElementById('imm-now');
    if (label) label.textContent =
      `${degrees.map(d => T.degreeInfo(d).roman).join(' – ')} · ${key.name} · ${A.INSTRUMENTS.find(i=>i.id===instrument)?.name || ''}`;
    if (cfg.narration) speak(degrees.map(d =>
      `${T.degreeInfo(d).roman}, ${T.FUNCTIONS[T.degreeInfo(d).fn].name}`).join('. '));
    if (cfg.profile === 'baixo') {
      const beatMs = 60000 / cfg.bpm * 2;
      for (const d of degrees) {
        if (!immersion || immersion.token !== token || immersion.paused) break;
        A.playNote(T.degreeRoot(key, d) - 12, { instrument:'bass', dur: beatMs/1000 * 0.95 });
        await sleep(beatMs);
      }
    } else {
      const chords = degrees.map(d => T.chordFor(key, d, { seventh: settings().seventh }));
      currentSeq = A.playSequence(chords, { bpm: cfg.bpm, beatsPerChord: cfg.rest ? 6 : 4,
        instrument, bass: cfg.bass });
      await currentSeq.promise;
    }
    if (cfg.gapSec > 0 && immersion && immersion.token === token) await sleep(cfg.gapSec * 1000);
  }
  if (immersion && immersion.token === token) finishImmersion(true);
}
function finishImmersion(completed) {
  if (!immersion) return;
  const seconds = Math.round((Date.now() - immersion.startedAt) / 1000);
  const wasRest = immersion.rest;
  stopImmersion(false);
  if (seconds > 20) ST.recordSession({
    type: wasRest ? 'Modo Descanso' : 'Modo Imersão', seconds });
  A.restoreMaster();
  if (route.name === 'imersao') {
    toast(completed ? 'Sessão concluída. Teu ouvido agradece. ♫' : 'Sessão encerrada.');
    render();
  }
}
function stopImmersion(rerender = true) {
  if (!immersion) return;
  immersion.token++;
  clearInterval(immersion.timerInt);
  immersion = null;
  A.stopAll();
  if (window.speechSynthesis) speechSynthesis.cancel();
  const overlay = document.getElementById('rest-overlay');
  if (overlay) overlay.remove();
  if (rerender && route.name === 'imersao') render();
}
function startImmersion(cfg) {
  A.ensureCtx(); stopAudio();
  immersion = { token: Date.now(), endsAt: Date.now() + cfg.minutes * 60000,
    startedAt: Date.now(), paused: false, rest: !!cfg.rest, cfg };
  if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(() => {});
  immersion.timerInt = setInterval(() => {
    const el = document.getElementById('imm-timer');
    const left = Math.max(0, immersion.endsAt - Date.now());
    if (el) {
      const m = Math.floor(left / 60000), s = Math.floor(left % 60000 / 1000);
      el.textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
    }
    // fade-out gradual no último minuto (descanso) ou últimos 20s (imersão)
    const fadeWindow = cfg.rest ? 60000 : 20000;
    if (left < fadeWindow && !immersion.fading) {
      immersion.fading = true;
      A.fadeMasterTo(0.0001, left / 1000);
    }
    if (left <= 0) finishImmersion(true);
  }, 500);
  immersionLoop(cfg);
}

function viewImmersion() {
  if (immersion) {
    app.innerHTML = `<div class="view">${header(immersion.rest ? 'modo descanso' : 'modo imersão')}
      <div class="card center" style="padding:38px 22px">
        <div class="stat-label">${immersion.rest ? 'Descansando' : 'Imersão em andamento'}</div>
        <div class="timer-big" id="imm-timer">--:--</div>
        <p id="imm-now" class="small" style="min-height:1.5em"></p>
        <div class="row" style="justify-content:center;margin-top:22px">
          <button class="btn ghost" id="imm-pause">${immersion.paused ? '▶ Retomar' : '⏸ Pausar'}</button>
          <button class="btn primary" id="imm-stop">Encerrar</button>
        </div>
        <p class="tiny" style="margin-top:16px">Pode bloquear a tela: o áudio continua enquanto o navegador permitir.
        Se o sistema pausar, volta aqui e toca em Retomar.</p>
      </div></div>`;
    bindHeader();
    document.getElementById('imm-pause').onclick = e => {
      immersion.paused = !immersion.paused;
      if (immersion.paused) { A.stopAll(); immersion.pausedAt = Date.now(); }
      else if (immersion.pausedAt) {
        immersion.endsAt += Date.now() - immersion.pausedAt;
        immersion.startedAt += Date.now() - immersion.pausedAt;
      }
      e.target.textContent = immersion.paused ? '▶ Retomar' : '⏸ Pausar';
    };
    document.getElementById('imm-stop').onclick = () => finishImmersion(false);
    return;
  }
  const s = settings();
  let profile = 'familiar', minutes = 30;
  app.innerHTML = `<div class="view">${header('modo imersão')}
    <h1>Modo Imersão</h1>
    <p style="margin:8px 0 18px">Treinamento passivo: progressões contínuas enquanto tu faz outra coisa.
    O ouvido aprende o mapa harmônico por exposição repetida — e os exercícios ativos fixam.</p>
    <div class="card">
      <h3>Perfil</h3>
      <div class="grid" style="margin-top:12px" id="imm-profiles">
        ${IMMERSION_PROFILES.map(p => `<button class="menu-item" data-profile="${p.id}"
          style="${p.id===profile?'border-color:var(--orange)':''}">
          <div><h3>${p.name}</h3><p>${p.desc}</p></div></button>`).join('')}
      </div>
      <label class="field">Duração</label>
      <div class="row" id="imm-minutes">
        ${[15,30,60,120].map(m => `<button class="chip ${m===minutes?'on':''}" data-min="${m}">${m} min</button>`).join('')}
        <input type="number" id="imm-custom-min" min="1" max="480" placeholder="outra (min)"
          style="width:130px;padding:9px 12px">
      </div>
      <label class="field">Timbre</label>
      <select id="imm-instrument">
        ${A.INSTRUMENTS.map(i => `<option value="${i.id}" ${i.id===s.instrument?'selected':''}>${i.name}</option>`).join('')}
      </select>
      <div class="switch-row"><div><strong>Alternar timbres</strong><div class="tiny">Troca de instrumento a cada progressão</div></div>
        <label class="switch"><input type="checkbox" id="imm-rot-inst"><span class="track"></span></label></div>
      <div class="switch-row"><div><strong>Variar tonalidades</strong><div class="tiny">Essencial pra ouvir função, não posição</div></div>
        <label class="switch"><input type="checkbox" id="imm-rot-key" checked><span class="track"></span></label></div>
      <div class="switch-row"><div><strong>Com baixo</strong><div class="tiny">Fundamental marcada no grave</div></div>
        <label class="switch"><input type="checkbox" id="imm-bass" ${s.bass?'checked':''}><span class="track"></span></label></div>
      <div class="switch-row"><div><strong>Narração</strong><div class="tiny">Fala os graus e funções de cada progressão</div></div>
        <label class="switch"><input type="checkbox" id="imm-narr" ${s.narration?'checked':''}><span class="track"></span></label></div>
      <label class="field">Silêncio entre progressões: <span id="imm-gap-label">2s</span></label>
      <input type="range" id="imm-gap" min="0" max="10" step="1" value="2">
      <label class="field">Volume</label>
      <input type="range" id="imm-vol" min="0" max="100" value="${Math.round(s.volume*100)}">
      <button class="btn primary block" id="imm-start" style="margin-top:18px">▶ Iniciar imersão</button>
    </div>

    <div class="card" style="margin-top:16px">
      <h3>🌙 Modo Descanso</h3>
      <p class="small" style="margin-top:6px">Progressões suaves de piano/pad, volume com teto,
      tela apagada e fade-out gradual até o silêncio. Sem perguntas, sem estímulo visual.</p>
      <p class="tiny" style="margin-top:8px">Honestidade: ouvir durante o sono <strong>não tem eficácia de
      aprendizagem garantida</strong>. Trata como exposição sonora experimental e relaxamento —
      quem fixa o aprendizado é o treino acordado.</p>
      <label class="field">Desligar em</label>
      <div class="row" id="rest-minutes">
        ${[15,30,45,60].map(m => `<button class="chip ${m===30?'on':''}" data-rmin="${m}">${m} min</button>`).join('')}
      </div>
      <label class="field">Volume máximo do descanso</label>
      <input type="range" id="rest-vol" min="5" max="60" value="30">
      <label class="field">Timbre suave</label>
      <select id="rest-instrument"><option value="pad">Pad</option><option value="piano">Piano</option></select>
      <button class="btn teal block" id="rest-start" style="margin-top:18px">🌙 Iniciar descanso</button>
    </div>
  </div>`;
  bindHeader();
  let restMinutes = 30;
  app.querySelectorAll('[data-profile]').forEach(b => b.onclick = () => {
    profile = b.dataset.profile;
    app.querySelectorAll('[data-profile]').forEach(x =>
      x.style.borderColor = x === b ? 'var(--orange)' : '');
  });
  app.querySelectorAll('[data-min]').forEach(b => b.onclick = () => {
    minutes = Number(b.dataset.min);
    app.querySelectorAll('[data-min]').forEach(x => x.classList.toggle('on', x === b));
    document.getElementById('imm-custom-min').value = '';
  });
  app.querySelectorAll('[data-rmin]').forEach(b => b.onclick = () => {
    restMinutes = Number(b.dataset.rmin);
    app.querySelectorAll('[data-rmin]').forEach(x => x.classList.toggle('on', x === b));
  });
  const gap = document.getElementById('imm-gap');
  gap.oninput = () => document.getElementById('imm-gap-label').textContent = gap.value + 's';
  document.getElementById('imm-vol').oninput = e => {
    A.ensureCtx(); A.setVolume(e.target.value / 100); ST.setSetting('volume', e.target.value / 100);
  };
  document.getElementById('imm-start').onclick = () => {
    const custom = Number(document.getElementById('imm-custom-min').value);
    startImmersion({
      profile, minutes: custom > 0 ? custom : minutes, rest: false,
      instrument: document.getElementById('imm-instrument').value,
      rotateInstrument: document.getElementById('imm-rot-inst').checked,
      rotateKey: document.getElementById('imm-rot-key').checked,
      bass: document.getElementById('imm-bass').checked,
      narration: document.getElementById('imm-narr').checked,
      gapSec: Number(gap.value), bpm: settings().bpm,
    });
    render();
  };
  document.getElementById('rest-start').onclick = () => {
    const cap = Number(document.getElementById('rest-vol').value) / 100;
    A.ensureCtx(); A.setVolume(Math.min(settings().volume, cap));
    startImmersion({
      profile: 'progs', minutes: restMinutes, rest: true,
      instrument: document.getElementById('rest-instrument').value,
      rotateInstrument: false, rotateKey: true, bass: true,
      narration: false, gapSec: 4, bpm: 48,
    });
    const overlay = document.createElement('div');
    overlay.className = 'rest-mode'; overlay.id = 'rest-overlay';
    overlay.innerHTML = `<div><div class="timer-big dim" id="imm-timer">--:--</div>
      <p class="dim" id="imm-now"></p>
      <button class="btn ghost" id="rest-stop" style="margin-top:26px;opacity:.55">Encerrar descanso</button></div>`;
    document.body.appendChild(overlay);
    document.getElementById('rest-stop').onclick = () => finishImmersion(false);
  };
}


// ---------- CAMINHO DE OUVIDO ----------
function viewPath() {
  const path = pathById(route.params.pathId) || PATHS[0];
  const s = settings();
  app.innerHTML = `<div class="view">${header(path.name.toLowerCase())}
    <section class="path-hero" style="--accent:${PATH_ACCENTS[path.id] || '#ff7a1a'}">
      <div class="path-ico">${path.ico}</div>
      <h1>${path.name}</h1>
      <p class="tagline2">${esc(path.tagline)}</p>
      <div class="wave" aria-hidden="true" style="height:38px;margin-top:18px">${waveBars()}</div>
    </section>
    <p style="margin:14px 0">${esc(path.desc)}</p>
    <div class="row">
      <span class="chip">🎹 ${path.instruments.map(i => A.INSTRUMENTS.find(x=>x.id===i).name).join(' · ')}</span>
      <span class="chip">⏱ ${path.bpm} bpm</span>
      <span class="chip">Graus de foco: ${path.focus.map(d => T.degreeInfo(d).roman).join(' ')}</span>
      ${path.seventh ? '<span class="chip teal-on">acordes com sétima</span>' : ''}
      ${path.inversions ? '<span class="chip teal-on">com inversões</span>' : ''}
    </div>
    <button class="btn primary block" id="path-train" style="margin-top:20px">
      🎧 Treinar reconhecimento ${path.name.replace('Ouvido ','do ').replace('do Conservatório','de conservatório')}</button>
    <button class="btn teal block" id="path-immersion" style="margin-top:12px">
      🌙 Imersão de 30 min nesse estilo</button>
    <h2>Progressões típicas</h2>
    <div class="grid">
      ${path.progressions.map((p, i) => `<div class="card">
        <div class="row" style="justify-content:space-between"><h3>${esc(p.name)}</h3>
        <button class="btn ghost small-btn" data-path-play="${i}">▶ Ouvir</button></div>
        <p class="small" style="margin-top:6px">${esc(p.ctx)}</p></div>`).join('')}
    </div>
    <h2>Graus de foco</h2>
    <div class="answers" style="grid-template-columns:repeat(auto-fit,minmax(96px,1fr))">
      ${path.focus.map(d => `<button class="answer" data-focus-degree="${d}">
        <span class="big">${T.degreeInfo(d).roman}</span>
        <span class="sub">${T.degreeInfo(d).name}</span></button>`).join('')}
    </div>
    <h2>Outros caminhos</h2>
    <div class="row">
      ${PATHS.filter(p => p.id !== path.id).map(p =>
        `<button class="chip" data-other-path="${p.id}">${p.ico} ${p.name}</button>`).join('')}
    </div>
  </div>`;
  bindHeader();
  document.getElementById('path-train').onclick = () =>
    go('exercicio', { type:'path', pathId: path.id });
  document.getElementById('path-immersion').onclick = () => {
    startImmersion({ profile:'progs', progressions: path.progressions, minutes: 30,
      rest: false, instrument: path.instruments[0], rotateInstrument: true,
      rotateKey: true, bass: s.bass, narration: s.narration, gapSec: 2, bpm: path.bpm });
    route = { name: 'imersao', params: {} }; render(); window.scrollTo(0, 0);
  };
  app.querySelectorAll('[data-path-play]').forEach(b => b.onclick = () => {
    const p = path.progressions[Number(b.dataset.pathPlay)];
    const key = T.keyById(T.rand(path.keys));
    toast(`${p.name} em ${key.name}`);
    seqPlayer(p.degrees, key, { beats: path.beats, bpm: path.bpm,
      instrument: T.rand(path.instruments), seventh: path.seventh,
      inversions: !!path.inversions })();
  });
  app.querySelectorAll('[data-focus-degree]').forEach(b =>
    b.onclick = () => go('licao', { degree: Number(b.dataset.focusDegree) }));
  app.querySelectorAll('[data-other-path]').forEach(b =>
    b.onclick = () => go('caminho', { pathId: b.dataset.otherPath }));
}

// ---------- PERSONALIZADO ----------
function viewCustom() {
  const s = settings();
  let degrees = [6,4,1,5], key = curKey(), instrument = s.instrument;
  app.innerHTML = `<div class="view">${header('modo personalizado')}
    <h1>Personalizado</h1>
    <p style="margin:8px 0 18px">Monta a progressão do louvor que tu toca, ouve em qualquer
    tonalidade e timbre, salva e transforma em exercício.</p>
    <div class="card">
      <h3>Tua progressão</h3>
      <div class="seq" id="custom-seq"></div>
      <div class="answers" style="grid-template-columns:repeat(auto-fit,minmax(72px,1fr))">
        ${T.DEGREES.map(d => `<button class="answer" data-add="${d.n}">
          <span class="big" style="font-size:1.2rem">${d.roman}</span>
          <span class="sub">+ adicionar</span></button>`).join('')}
      </div>
      <div class="row" style="margin-top:14px">
        <button class="btn ghost small-btn" id="custom-undo">⌫ tirar último</button>
        <button class="btn ghost small-btn" id="custom-clear">Limpar</button>
        <button class="btn ghost small-btn" id="custom-louvor">Preset louvor vi–IV–I–V</button>
      </div>
      <label class="field">Tonalidade</label>
      <select id="custom-key">${T.KEYS.map(k =>
        `<option value="${k.id}" ${k.id===key.id?'selected':''}>${k.name}</option>`).join('')}</select>
      <label class="field">Timbre</label>
      <select id="custom-instrument">${A.INSTRUMENTS.map(i =>
        `<option value="${i.id}" ${i.id===instrument?'selected':''}>${i.name}</option>`).join('')}</select>
      <label class="field">Andamento: <span id="custom-bpm-label">${s.bpm} bpm</span></label>
      <input type="range" id="custom-bpm" min="40" max="140" value="${s.bpm}">
      <div class="switch-row"><div><strong>Acordes com sétima</strong><div class="tiny">Imaj7, ii7, V7… cor de louvor/jazz</div></div>
        <label class="switch"><input type="checkbox" id="custom-seventh" ${s.seventh?'checked':''}><span class="track"></span></label></div>
      <div class="row" style="margin-top:18px">
        <button class="btn primary" id="custom-play" style="flex:1">▶ Ouvir em loop</button>
        <button class="btn ghost" id="custom-stop">■ Parar</button>
      </div>
      <div class="row" style="margin-top:12px">
        <input type="text" id="custom-name" placeholder="Nome pra salvar (ex.: Louvor de domingo)"
          style="flex:1;width:auto">
        <button class="btn teal" id="custom-save">Salvar</button>
      </div>
    </div>
    <h2>Progressões de referência</h2>
    <div class="grid">
      ${T.PROGRESSIONS.map(p => `<div class="card">
        <div class="row" style="justify-content:space-between">
          <h3>${esc(p.name)}</h3>
          <span class="chip ${p.style==='louvor'?'teal-on':''}">${p.style}</span></div>
        <p class="small" style="margin:8px 0">${esc(p.ctx)}</p>
        <div class="row">
          <button class="btn ghost small-btn" data-play-prog="${p.id}">▶ Ouvir</button>
          <button class="btn ghost small-btn" data-use-prog="${p.id}">Usar como base</button>
          <button class="btn ghost small-btn" data-fav-prog="${p.id}">
            ${ST.S().favorites.includes(p.id) ? '★ favorita' : '☆ favoritar'}</button>
        </div></div>`).join('')}
    </div>
    <h2>Salvas por ti</h2>
    <div class="grid" id="custom-saved"></div>
  </div>`;
  bindHeader();
  const $ = id => document.getElementById(id);
  let looping = false;
  const renderSeq = () => {
    $('custom-seq').innerHTML = degrees.length
      ? degrees.map(d => `<div class="slot filled">${T.degreeInfo(d).roman}
          <small>${T.chordName(key, d, $('custom-seventh')?.checked)}</small></div>`).join('')
      : '<p class="small">Nenhum acorde ainda — toca nos graus acima.</p>';
  };
  const renderSaved = () => {
    const saved = ST.S().custom;
    $('custom-saved').innerHTML = saved.length ? saved.map((c, i) => `<div class="card">
      <h3>${esc(c.name)}</h3>
      <p class="small">${c.degrees.map(d => T.degreeInfo(d).roman).join(' – ')} · ${T.keyById(c.keyId).name}</p>
      <div class="row" style="margin-top:10px">
        <button class="btn ghost small-btn" data-saved-play="${i}">▶ Ouvir</button>
        <button class="btn ghost small-btn" data-saved-load="${i}">Carregar</button>
        <button class="btn ghost small-btn" data-saved-del="${i}">Excluir</button>
      </div></div>`).join('')
      : '<p class="small">Nada salvo ainda.</p>';
    $('custom-saved').querySelectorAll('[data-saved-play]').forEach(b => b.onclick = () => {
      const c = ST.S().custom[Number(b.dataset.savedPlay)];
      seqPlayer(c.degrees, T.keyById(c.keyId), { instrument })();
    });
    $('custom-saved').querySelectorAll('[data-saved-load]').forEach(b => b.onclick = () => {
      const c = ST.S().custom[Number(b.dataset.savedLoad)];
      degrees = [...c.degrees]; key = T.keyById(c.keyId);
      $('custom-key').value = key.id; renderSeq();
    });
    $('custom-saved').querySelectorAll('[data-saved-del]').forEach(b => b.onclick = () => {
      ST.S().custom.splice(Number(b.dataset.savedDel), 1); ST.save(); renderSaved();
    });
  };
  renderSeq(); renderSaved();
  app.querySelectorAll('[data-add]').forEach(b => b.onclick = () => {
    if (degrees.length >= 12) return toast('Máximo de 12 acordes por progressão.');
    degrees.push(Number(b.dataset.add)); renderSeq();
    A.ensureCtx(); A.playChord(T.chordFor(key, Number(b.dataset.add),
      { seventh: $('custom-seventh').checked }), { instrument, dur: 1.6 });
  });
  $('custom-undo').onclick = () => { degrees.pop(); renderSeq(); };
  $('custom-clear').onclick = () => { degrees = []; renderSeq(); };
  $('custom-louvor').onclick = () => { degrees = [6,4,1,5]; renderSeq(); };
  $('custom-key').onchange = e => { key = T.keyById(e.target.value); renderSeq(); };
  $('custom-instrument').onchange = e => { instrument = e.target.value; };
  $('custom-bpm').oninput = e => $('custom-bpm-label').textContent = e.target.value + ' bpm';
  $('custom-seventh').onchange = renderSeq;
  $('custom-play').onclick = async () => {
    if (!degrees.length) return toast('Adiciona pelo menos um acorde.');
    looping = true;
    while (looping && route.name === 'personalizado') {
      const play = seqPlayer(degrees, key, { instrument,
        bpm: Number($('custom-bpm').value), seventh: $('custom-seventh').checked,
        onChord: i => {
          app.querySelectorAll('#custom-seq .slot').forEach((el, j) =>
            el.classList.toggle('playing', j === i));
        } });
      const done = await play();
      if (!done) break;
    }
    app.querySelectorAll('#custom-seq .slot').forEach(el => el.classList.remove('playing'));
  };
  $('custom-stop').onclick = () => { looping = false; stopAudio(); };
  $('custom-save').onclick = () => {
    if (!degrees.length) return toast('Monta a progressão primeiro.');
    const name = $('custom-name').value.trim() || degrees.map(d => T.degreeInfo(d).roman).join('–');
    ST.S().custom.unshift({ name, degrees: [...degrees], keyId: key.id });
    ST.save(); renderSaved(); toast('Progressão salva ✓');
  };
  app.querySelectorAll('[data-play-prog]').forEach(b => b.onclick = () => {
    const p = T.PROGRESSIONS.find(x => x.id === b.dataset.playProg);
    seqPlayer(p.degrees, key, { instrument, seventh: $('custom-seventh').checked })();
  });
  app.querySelectorAll('[data-use-prog]').forEach(b => b.onclick = () => {
    const p = T.PROGRESSIONS.find(x => x.id === b.dataset.useProg);
    degrees = [...p.degrees]; renderSeq(); window.scrollTo(0, 0);
  });
  app.querySelectorAll('[data-fav-prog]').forEach(b => b.onclick = () => {
    const favs = ST.S().favorites, id = b.dataset.favProg;
    const i = favs.indexOf(id);
    if (i >= 0) favs.splice(i, 1); else favs.push(id);
    ST.save(); b.textContent = favs.includes(id) ? '★ favorita' : '☆ favoritar';
  });
}

// ---------- AJUSTES ----------
function viewSettings() {
  const s = settings();
  app.innerHTML = `<div class="view">${header('ajustes')}
    <h1>Ajustes</h1>
    <div class="card" style="margin-top:18px">
      <label class="field" style="margin-top:0">Instrumento padrão</label>
      <select id="set-instrument">${A.INSTRUMENTS.map(i =>
        `<option value="${i.id}" ${i.id===s.instrument?'selected':''}>${i.name}</option>`).join('')}</select>
      <label class="field">Tonalidade de referência</label>
      <select id="set-key">${T.KEYS.map(k =>
        `<option value="${k.id}" ${k.id===s.keyId?'selected':''}>${k.name}</option>`).join('')}</select>
      <label class="field">Andamento: <span id="set-bpm-label">${s.bpm} bpm</span></label>
      <input type="range" id="set-bpm" min="40" max="140" value="${s.bpm}">
      <label class="field">Volume</label>
      <input type="range" id="set-vol" min="0" max="100" value="${Math.round(s.volume*100)}">
      <div class="switch-row"><div><strong>Baixo marcado</strong><div class="tiny">Fundamental no grave junto do acorde</div></div>
        <label class="switch"><input type="checkbox" id="set-bass" ${s.bass?'checked':''}><span class="track"></span></label></div>
      <div class="switch-row"><div><strong>Acordes com sétima</strong><div class="tiny">Cor de louvor/jazz nos exercícios</div></div>
        <label class="switch"><input type="checkbox" id="set-seventh" ${s.seventh?'checked':''}><span class="track"></span></label></div>
      <div class="switch-row"><div><strong>Narração</strong><div class="tiny">Voz anuncia graus e funções (imersão)</div></div>
        <label class="switch"><input type="checkbox" id="set-narr" ${s.narration?'checked':''}><span class="track"></span></label></div>
      <label class="field">Meta diária de treino</label>
      <select id="set-goal">${[5,10,15,20,30,45,60].map(m =>
        `<option value="${m}" ${m===s.goalMin?'selected':''}>${m} minutos</option>`).join('')}</select>
      <button class="btn ghost block" id="set-test" style="margin-top:18px">▶ Ouvir I–IV–V–I com esses ajustes</button>
    </div>
    <div class="card" style="margin-top:16px">
      <h3>Teus dados</h3>
      <p class="small" style="margin:8px 0">Progresso, estatísticas e progressões salvas ficam
      só neste aparelho (armazenamento local). Nada sai daqui. O app funciona offline
      depois do primeiro carregamento.</p>
      <button class="btn ghost" id="set-reset" style="color:var(--bad)">Apagar meu progresso</button>
    </div>
    <p class="tiny center" style="margin-top:20px">HARMONIC · percepção harmônica pelo sentimento ·
    feito por Fernando Fernandes Santos</p>
  </div>`;
  bindHeader();
  const $ = id => document.getElementById(id);
  $('set-instrument').onchange = e => ST.setSetting('instrument', e.target.value);
  $('set-key').onchange = e => ST.setSetting('keyId', e.target.value);
  $('set-bpm').oninput = e => { $('set-bpm-label').textContent = e.target.value + ' bpm';
    ST.setSetting('bpm', Number(e.target.value)); };
  $('set-vol').oninput = e => { A.ensureCtx(); A.setVolume(e.target.value/100);
    ST.setSetting('volume', e.target.value/100); };
  $('set-bass').onchange = e => ST.setSetting('bass', e.target.checked);
  $('set-seventh').onchange = e => ST.setSetting('seventh', e.target.checked);
  $('set-narr').onchange = e => ST.setSetting('narration', e.target.checked);
  $('set-goal').onchange = e => ST.setSetting('goalMin', Number(e.target.value));
  $('set-test').onclick = () => seqPlayer([1,4,5,1], curKey(), {})();
  $('set-reset').onclick = () => {
    if (confirm('Apagar todo o progresso, estatísticas e progressões salvas?')) {
      localStorage.removeItem('harmonic-v1'); location.reload();
    }
  };
}

// ---------- início ----------
A.setVolume(settings().volume);
render();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

// ---------- CURSO DE PERCEPÇÃO DOS GRAUS ----------
const COURSE_ORDER = [1, 5, 4, 6, 2, 3, 7];
const COURSE_CONFUSE = { 1:6, 5:4, 4:5, 6:1, 2:4, 3:6, 7:5 };
const COURSE_STAGES = [
  { n:0, name:'Aula guiada', desc:'Ouvir o contraste com a casa, sentir e cantarolar a fundamental.' },
  { n:1, name:'É ele ou é a casa?', desc:'Binário contra o I, até a diferença ficar óbvia.' },
  { n:2, name:'Entre três', desc:'Entra o grau que mais confunde com ele.' },
  { n:3, name:'Entre os aprendidos', desc:'Todos os graus já estudados, misturados.' },
  { n:4, name:'Dentro da progressão', desc:'Achar o grau no meio da música, não isolado.' },
  { n:5, name:'Mundo real', desc:'Tonalidade, timbre, inversão e sétima aleatórios.' },
];
const courseState = d => (ST.S().course[d] ||= { stage: 0, best: {}, mastered: false });
function courseProgressPct(d) {
  const c = courseState(d);
  if (c.mastered) return 100;
  return Math.round(100 * (c.stage / COURSE_STAGES.length));
}

function viewCourse() {
  app.innerHTML = `<div class="view">${header('curso de percepção')}
    <section class="hero">
      <h1>Curso de Percepção<br><span class="orange">dos Graus</span></h1>
      <p>Um grau de cada vez, em 6 fases, com critério de verdade:
      só avança quem acerta <strong style="color:var(--text)">8 de 10</strong>.
      É assim que o ouvido aprende — contraste, repetição e contexto.</p>
      <div class="wave" aria-hidden="true">${waveBars()}</div>
    </section>
    <div class="grid" style="margin-top:18px">
      ${COURSE_ORDER.map((d, i) => {
        const c = courseState(d), info = T.degreeInfo(d);
        const prev = i > 0 ? courseState(COURSE_ORDER[i-1]) : null;
        const locked = prev && !prev.mastered && c.stage === 0;
        return `<button class="menu-item" data-module="${d}"
            style="--accent:${c.mastered ? '#34d399' : '#ff7a1a'};${locked ? 'opacity:.62' : ''}">
          <div class="ico" style="font-weight:900">${info.roman}</div>
          <div style="flex:1">
            <h3>${i+1}. Grau ${info.roman} — ${info.name}
              ${c.mastered ? '<span class="teal">· dominado ✓</span>' : ''}</h3>
            <p>${c.mastered ? 'Reconhece em qualquer contexto. Revisão livre.'
              : locked ? `Recomendado depois de dominar o ${T.degreeInfo(COURSE_ORDER[i-1]).roman} — mas pode abrir se quiser.`
              : `Fase atual: ${COURSE_STAGES[c.stage].name}`}</p>
            <div class="progress" style="margin-top:9px"><div style="width:${courseProgressPct(d)}%"></div></div>
          </div>
          <span class="arrow">›</span></button>`;
      }).join('')}
    </div>
    <div class="card" style="margin-top:16px">
      <h3>Como treinar pra funcionar</h3>
      <p class="small" style="margin-top:7px">Sessões curtas todo dia vencem maratona uma vez por semana:
      10 minutos focados num grau só. Usa fone, cantarola a fundamental quando a aula pedir,
      e não pula fase — o critério 8/10 é o que transforma "acho que é" em "é esse".
      Depois do curso, os Caminhos de Ouvido aplicam isso no estilo que tu toca.</p>
    </div>
  </div>`;
  bindHeader();
  app.querySelectorAll('[data-module]').forEach(b =>
    b.onclick = () => go('modulo', { degree: Number(b.dataset.module) }));
}

function viewModule() {
  const degree = route.params.degree || 1;
  const info = T.degreeInfo(degree);
  const c = courseState(degree);
  const confuse = COURSE_CONFUSE[degree];
  app.innerHTML = `<div class="view">${header(`módulo do grau ${info.roman}`)}
    <div class="degree-hero">
      <div class="roman">${info.roman}</div>
      <h1 style="font-size:1.45rem">${info.name} · função ${T.FUNCTIONS[info.fn].name.toLowerCase()}</h1>
      <p class="small">${esc(info.feel)}</p>
    </div>
    <div class="progress" style="margin:16px 0 6px"><div style="width:${courseProgressPct(degree)}%"></div></div>
    <p class="tiny center">${c.mastered ? 'Grau dominado ✓ — revisão livre em qualquer fase'
      : `Domínio: ${courseProgressPct(degree)}% · fase atual: ${COURSE_STAGES[c.stage].name}`}</p>
    <div class="grid" style="margin-top:18px">
      ${COURSE_STAGES.map(st => {
        const best = c.best[st.n];
        const isCurrent = !c.mastered && st.n === c.stage;
        const done = c.mastered || st.n < c.stage;
        return `<button class="menu-item" data-stage="${st.n}"
            style="--accent:${done ? '#34d399' : isCurrent ? '#ff7a1a' : '#555'}">
          <div class="ico">${done ? '✓' : st.n === 0 ? '🎓' : st.n}</div>
          <div style="flex:1"><h3>Fase ${st.n} · ${st.name}
            ${isCurrent ? '<span class="orange">· tu tá aqui</span>' : ''}</h3>
            <p>${st.desc}${best != null && st.n > 0 ? ` <span class="teal">Melhor: ${best}/10</span>` : ''}</p></div>
          <span class="arrow">›</span></button>`;
      }).join('')}
    </div>
    <div class="card" style="margin-top:16px">
      <h3>Contraste que importa</h3>
      <p class="small" style="margin-top:7px">O ${info.roman} se confunde mais com o
      <strong style="color:var(--text)">${T.degreeInfo(confuse).roman}</strong>.
      ${esc(info.behavior)}</p>
      <div class="row" style="margin-top:13px">
        <button class="btn ghost small-btn" id="mod-compare">▶ I → ${info.roman} → I</button>
        <button class="btn ghost small-btn" id="mod-vs">▶ ${info.roman} × ${T.degreeInfo(confuse).roman}</button>
        <button class="btn ghost small-btn" id="mod-lesson">Aula completa do grau</button>
      </div>
    </div>
    <button class="btn ghost block" id="mod-back" style="margin-top:16px">‹ Voltar ao curso</button>
  </div>`;
  bindHeader();
  const key = curKey(), s = settings();
  document.getElementById('mod-compare').onclick = () =>
    seqPlayer([1, degree, 1], key, { beats: 3 })();
  document.getElementById('mod-vs').onclick = () =>
    seqPlayer([1, degree, confuse, degree], key, { beats: 3 })();
  document.getElementById('mod-lesson').onclick = () => go('licao', { degree });
  document.getElementById('mod-back').onclick = () => go('curso');
  app.querySelectorAll('[data-stage]').forEach(b => b.onclick = () => {
    const stage = Number(b.dataset.stage);
    if (stage === 0) go('aula-guiada', { degree });
    else go('curso-treino', { degree, stage });
  });
}

// Aula guiada: passos de escuta ativa, sem nota
function viewGuidedLesson() {
  const degree = route.params.degree || 1;
  const info = T.degreeInfo(degree), confuse = COURSE_CONFUSE[degree];
  let key = curKey();
  const s = settings();
  const steps = [
    { title:'1 · Sente a casa', text:'Ouve o I sozinho. Esse é o ponto de repouso — tudo vai ser medido a partir dele.',
      play:() => seqPlayer([1,1], key, { beats:4 })() },
    { title:`2 · Casa → ${info.roman} → casa`, text:`Agora o contraste: sai do I, vai pro ${info.roman} e volta. ${info.feel}`,
      play:() => seqPlayer([1,degree,1], key, { beats:4 })() },
    { title:'3 · A fundamental no baixo', text:`Só o baixo: tônica, depois a fundamental do ${info.roman}. Cantarola junto a segunda nota — quem canta a fundamental, reconhece o grau.`,
      play:() => { A.ensureCtx(); stopAudio();
        A.playNote(key.tonic-12, { instrument:'bass', dur:2 });
        A.playNote(T.degreeRoot(key,degree)-12, { instrument:'bass', when:A.now()+1.8, dur:2.6 });
        A.playNote(T.degreeRoot(key,degree)-12, { instrument:'bass', when:A.now()+4.6, dur:2.6 }); } },
    { title:`4 · ${info.roman} contra ${T.degreeInfo(confuse).roman}`,
      text:`Os dois que se confundem, um depois do outro, com a casa de referência. ${T.degreeInfo(confuse).feel}`,
      play:() => seqPlayer([1,degree,confuse,degree], key, { beats:3 })() },
    { title:'5 · Em outra tonalidade', text:'Mesmo grau, outra casa. Se tu reconhece aqui, reconheceu a função — não a posição.',
      play:() => { key = randomKey(); toast(key.name); seqPlayer([1,degree,1], key, { beats:4 })(); } },
    { title:'6 · No meio da música', text:'Uma progressão real terminando no grau. Sente ele chegando.',
      play:() => { const p = T.rand(T.PROGRESSIONS.filter(p=>p.degrees.includes(degree)));
        const idx = p.degrees.indexOf(degree);
        seqPlayer(p.degrees.slice(0, idx+1), key, { beats:3 })();
        toast(`${p.name} — parou no ${info.roman}`); } },
  ];
  app.innerHTML = `<div class="view">${header(`aula guiada · ${info.roman}`)}
    <div class="degree-hero"><div class="roman">${info.roman}</div>
      <h1 style="font-size:1.4rem">Aula guiada — ${info.name}</h1>
      <p class="small">Faz os 6 passos ouvindo de verdade. Repete quantas vezes quiser, sem pressa.</p></div>
    <div class="grid" style="margin-top:18px">
      ${steps.map((st, i) => `<div class="card">
        <h3>${st.title}</h3><p class="small" style="margin:7px 0 13px">${esc(st.text)}</p>
        <button class="btn ${i===1?'primary':'ghost'} small-btn" data-step="${i}">▶ Ouvir</button>
      </div>`).join('')}
    </div>
    <button class="btn primary block" id="guided-done" style="margin-top:20px">
      Entendi o contraste — ir pra Fase 1 →</button>
    <button class="btn ghost block" id="guided-back" style="margin-top:12px">‹ Voltar ao módulo</button>
  </div>`;
  bindHeader();
  app.querySelectorAll('[data-step]').forEach(b =>
    b.onclick = () => steps[Number(b.dataset.step)].play());
  document.getElementById('guided-done').onclick = () => {
    const c = courseState(degree);
    if (c.stage === 0) { c.stage = 1; ST.save(); }
    ST.markLearned(degree);
    go('curso-treino', { degree, stage: 1 });
  };
  document.getElementById('guided-back').onclick = () => go('modulo', { degree });
}

// Treino de fase do curso: 10 perguntas, critério 8/10, erro toca contraste
function viewCourseTraining() {
  const degree = route.params.degree || 1;
  const stage = route.params.stage || 1;
  const info = T.degreeInfo(degree), confuse = COURSE_CONFUSE[degree];
  const total = 10;
  let idx = 0, score = 0, q = null, answered = false, qStart = 0;
  const startedAt = Date.now();
  const learnedPool = COURSE_ORDER.slice(0, COURSE_ORDER.indexOf(degree) + 1);

  function genQ() {
    const s = settings();
    if (stage === 1) {
      const key = Math.random() < 0.5 ? curKey() : randomKey();
      const target = Math.random() < 0.6 ? degree : 1;
      return { key, target, pool:[1, degree],
        prompt:`É o ${info.roman} ou é a casa?`,
        sub:`Casa de referência primeiro, depois o acorde — em ${key.name}.`,
        play:() => seqPlayer([1, target], key, { beats:3 })() };
    }
    if (stage === 2) {
      const key = randomKey();
      const pool = [...new Set([1, degree, confuse])];
      const target = Math.random() < 0.5 ? degree : T.rand(pool.filter(d=>d!==degree));
      return { key, target, pool,
        prompt:`Qual grau é esse? (${pool.map(d=>T.degreeInfo(d).roman).join(' · ')})`,
        sub:`Casa primeiro, depois o acorde em ${key.name}.`,
        play:() => seqPlayer([1, target], key, { beats:3 })() };
    }
    if (stage === 3) {
      const key = randomKey();
      const target = Math.random() < 0.45 ? degree : T.rand(learnedPool);
      return { key, target, pool: learnedPool,
        prompt:'Qual grau é esse?',
        sub:`Entre os graus já estudados, em ${key.name}. Casa de referência primeiro.`,
        play:() => seqPlayer([1, target], key, { beats:3 })() };
    }
    if (stage === 4) {
      const key = randomKey();
      const progs = T.PROGRESSIONS.filter(p => p.degrees.length >= 3);
      const p = T.rand(progs);
      const cut = 2 + Math.floor(Math.random() * (p.degrees.length - 1));
      const heard = p.degrees.slice(0, Math.min(cut, p.degrees.length));
      const target = heard[heard.length - 1];
      return { key, target, pool: learnedPool.length >= 3 ? learnedPool : [1,4,5,6],
        prompt:'Qual foi o último grau da progressão?',
        sub:`${heard.length} acordes em ${key.name}. Ouve o caminho inteiro e foca onde ele pousou.`,
        play:() => seqPlayer(heard, key, { beats:3 })() };
    }
    // fase 5: mundo real
    const key = randomKey();
    const instrument = T.rand(A.INSTRUMENTS).id;
    const target = Math.random() < 0.4 ? degree : T.rand([1,2,3,4,5,6,7]);
    const withAnchor = Math.random() < 0.6;
    return { key, target, pool:[1,2,3,4,5,6,7],
      prompt:'Qual grau é esse? Sem moleza.',
      sub:`${key.name}, ${A.INSTRUMENTS.find(i=>i.id===instrument).name.toLowerCase()}${withAnchor ? ', casa de referência primeiro' : ', sem referência — só o acorde'}.`,
      play:() => seqPlayer(withAnchor ? [1, target] : [target], key,
        { beats:3, instrument, seventh: Math.random() < 0.5, inversions: true })() };
  }

  app.innerHTML = `<div class="view">${header(`curso · ${info.roman} · fase ${stage}`)}
    <div class="row" style="justify-content:space-between">
      <h1 style="font-size:1.3rem">Grau ${info.roman} · ${COURSE_STAGES[stage].name}</h1>
      <span class="chip" id="ct-count"></span>
    </div>
    <div class="progress" style="margin:14px 0 6px"><div id="ct-bar" style="width:0%"></div></div>
    <p class="tiny">Critério da fase: <strong style="color:var(--orange2)">8 de 10</strong> pra avançar.</p>
    <div class="card" style="margin-top:14px">
      <h2 id="ct-prompt" style="margin-top:0"></h2>
      <p class="small" id="ct-sub"></p>
      <div class="center" style="margin-top:8px">
        <button class="play-orb" id="ct-play" aria-label="Ouvir">▶</button>
        <p class="tiny">toca pra ouvir · pode repetir</p>
      </div>
      <div class="answers" id="ct-answers"></div>
      <div id="ct-feedback"></div>
      <button class="btn primary block" id="ct-next" style="margin-top:18px;display:none">Próxima →</button>
    </div>
    <button class="btn ghost block" id="ct-quit" style="margin-top:14px">Voltar ao módulo</button>
  </div>`;
  bindHeader();
  const $ = id => document.getElementById(id);

  function renderQ() {
    q = genQ(); answered = false; qStart = Date.now();
    $('ct-count').textContent = `${idx+1} de ${total} · ${score} acertos`;
    $('ct-bar').style.width = `${Math.round(100*idx/total)}%`;
    $('ct-prompt').textContent = q.prompt;
    $('ct-sub').textContent = q.sub;
    $('ct-feedback').innerHTML = '';
    $('ct-next').style.display = 'none';
    $('ct-answers').innerHTML = q.pool.map(d =>
      `<button class="answer" data-d="${d}"><span class="big">${T.degreeInfo(d).roman}</span>
       <span class="sub">${d === 1 ? 'a casa' : T.degreeInfo(d).name}</span></button>`).join('');
    $('ct-answers').querySelectorAll('.answer').forEach(b =>
      b.onclick = () => answer(Number(b.dataset.d), b));
    playQ();
  }
  function playQ() {
    const orb = $('ct-play');
    orb.classList.add('playing'); orb.textContent = '♫';
    Promise.resolve(q.play()).then(() => { orb.classList.remove('playing'); orb.textContent = '↻'; });
  }
  $('ct-play').onclick = playQ;

  function answer(chosen, btn) {
    if (answered) return;
    answered = true;
    const correct = chosen === q.target;
    if (correct) score++;
    ST.recordAnswer({ degree: q.target, answered: chosen, correct,
      ms: Date.now() - qStart, type: 'curso' });
    $('ct-answers').querySelectorAll('.answer').forEach(b => {
      b.disabled = true;
      const d = Number(b.dataset.d);
      if (d === q.target) b.classList.add(b === btn ? 'correct' : 'reveal');
      else if (b === btn) b.classList.add('wrong');
    });
    const t = T.degreeInfo(q.target);
    $('ct-feedback').innerHTML = `<div class="feedback ${correct ? 'good' : 'bad'}">
      <strong>${correct ? `✓ É o ${t.roman}.` : `✗ Era o ${t.roman}, não o ${T.degreeInfo(chosen).roman}.`}</strong>
      <p style="margin-top:6px">${esc(t.feel)}</p>
      <div class="row" style="margin-top:12px">
        ${correct
          ? `<button class="btn ghost small-btn" id="ct-again">▶ I → ${t.roman} de novo</button>`
          : `<button class="btn ghost small-btn" id="ct-contrast">
               ▶ Ouvir a diferença: ${T.degreeInfo(chosen).roman} × ${t.roman}</button>`}
      </div></div>`;
    const again = $('ct-again'), contrast = $('ct-contrast');
    if (again) again.onclick = () => seqPlayer([1, q.target], q.key, { beats:3 })();
    if (contrast) contrast.onclick = () =>
      seqPlayer([1, chosen, q.target, chosen, q.target], q.key, { beats:3 })();
    $('ct-next').style.display = 'block';
    $('ct-next').textContent = idx + 1 >= total ? 'Ver resultado →' : 'Próxima →';
    $('ct-count').textContent = `${idx+1} de ${total} · ${score} acertos`;
  }
  $('ct-next').onclick = () => { idx++; idx >= total ? finish() : renderQ(); };
  $('ct-quit').onclick = () => go('modulo', { degree });

  function finish() {
    stopAudio();
    const seconds = Math.round((Date.now() - startedAt) / 1000);
    ST.recordSession({ type:`Curso ${info.roman} fase ${stage}`, seconds, correct: score, total });
    const c = courseState(degree);
    c.best[stage] = Math.max(c.best[stage] || 0, score);
    const passed = score >= 8;
    let advanced = false, masteredNow = false;
    if (passed && stage >= c.stage) {
      if (stage === 5) { if (!c.mastered) masteredNow = true; c.mastered = true; }
      else { c.stage = stage + 1; advanced = true; }
    }
    ST.save();
    const nextDegree = COURSE_ORDER[COURSE_ORDER.indexOf(degree) + 1];
    app.innerHTML = `<div class="view">${header(`curso · ${info.roman}`)}
      <div class="card center" style="padding:36px 22px">
        <div class="stat-num" style="font-size:3.2rem">${score}/${total}</div>
        <h2 style="margin-top:6px">${masteredNow ? `Grau ${info.roman} dominado! 🏆`
          : passed ? `Fase ${stage} vencida. 🎉`
          : score >= 6 ? 'Perto. O contraste tá quase entrando.'
          : 'Ainda não — e tá tudo bem, é assim que se constrói.'}</h2>
        <p>${masteredNow
          ? `Tu reconhece o ${info.roman} em qualquer tonalidade, timbre e contexto.${nextDegree ? ` Próximo da fila: grau ${T.degreeInfo(nextDegree).roman}.` : ' Curso completo — agora é aplicar nos Caminhos de Ouvido.'}`
          : passed ? `Critério batido. Próxima: Fase ${stage+1} · ${COURSE_STAGES[stage+1].name}.`
          : `Precisa de 8/10 pra avançar. Repete a fase — os exercícios mudam, e cada erro tocou o contraste pra teu ouvido registrar.`}</p>
        <div class="row" style="justify-content:center;margin-top:22px">
          ${masteredNow && nextDegree
            ? `<button class="btn primary" id="ct-next-degree">Começar o grau ${T.degreeInfo(nextDegree).roman} →</button>`
            : passed
              ? `<button class="btn primary" id="ct-next-stage">Fase ${stage+1} →</button>`
              : `<button class="btn primary" id="ct-retry">Repetir a fase</button>`}
          <button class="btn ghost" id="ct-module">Mapa do módulo</button>
          <button class="btn ghost" id="ct-course">Curso</button>
        </div>
      </div></div>`;
    bindHeader();
    const nd = document.getElementById('ct-next-degree');
    if (nd) nd.onclick = () => go('modulo', { degree: nextDegree });
    const ns = document.getElementById('ct-next-stage');
    if (ns) ns.onclick = () => go('curso-treino', { degree, stage: stage + 1 });
    const rt = document.getElementById('ct-retry');
    if (rt) rt.onclick = () => go('curso-treino', { degree, stage });
    document.getElementById('ct-module').onclick = () => go('modulo', { degree });
    document.getElementById('ct-course').onclick = () => go('curso');
  }
  renderQ();
}
