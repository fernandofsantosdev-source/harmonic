// HARMONIC — app (router + telas). Áudio em audio.js, teoria em theory.js,
// progresso/adaptativo em store.js. Tudo local, funciona offline após carregar.
import * as T from './theory.js';
import * as A from './audio.js';
import * as ST from './store.js';
import { PATHS, pathById } from './paths.js';
import * as CU from './cursos.js';
import * as MU from './musicas.js';
import * as PR from './professor.js';
import * as EN from './ensaio.js';
import * as MR from './musica-real.js';
import * as MIC from './ouvido-mic.js';
import * as ESC from './escola.js';
import * as CU2 from './cursos-escola.js';
import * as JR from './jornal.js';
import * as CP from './capas.js'; // capas SVG (namespace CP, depois de JR no bundle)
import * as VA from './videoaulas.js';
import * as VALA from './videoaulas-longas-a.js';
import * as VALB from './videoaulas-longas-b.js';
import * as VALC from './videoaulas-longas-c.js'; // longas C (namespace VALC, depois de VALB)
import * as CV from './cena-videoaula.js'; // cena da videoaula (namespace CV, depois de VALB no bundle)
import * as SN from './sincronizacao.js'; // exportar/importar progresso (namespace SN, depois de CV)
import * as VOZ from './voz.js'; // voz do Tom robusta (namespace VOZ, depois de SN no bundle)

// Todos os cursos didáticos: ouvido (cursos.js) + escola (cursos-escola.js)
const TODOS_CURSOS = () => [...CU.CURSOS, ...CU2.CURSOS_ESCOLA];
const aulasDe = c => CU.aulasDoCurso(c);
const localizarAulaGeral = (cursoId, aulaId) =>
  CU.localizarAula(cursoId, aulaId) || CU2.localizarAulaEscola(cursoId, aulaId);
// Ícones desenhados (SVG de traço, sem emoji na interface)
const icoSVG = paths => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const ICONES = {
  inicio: icoSVG('<path d="M4 11 12 4l8 7"/><path d="M6 10v9h12v-9"/>'),
  aprender: icoSVG('<path d="M5 4h13v16H5z"/><path d="M9 4v16"/>'),
  treinar: icoSVG('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>'),
  jornal: icoSVG('<path d="M4 5h13v14H4z"/><path d="M17 8h3v11h-3"/><path d="M7 9h7M7 13h7M7 17h4"/>'),
  imersao: icoSVG('<path d="M20 14A8 8 0 1 1 10 4a6.5 6.5 0 0 0 10 10z"/>'),
  progresso: icoSVG('<path d="M4 19V5"/><path d="M4 19h16"/><path d="M8 15l4-5 3 3 4-6"/>'),
  mic: icoSVG('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4"/>'),
  ferramentas: icoSVG('<path d="M14 7a4 4 0 0 1 5-4l-3 3 2 2 3-3a4 4 0 0 1-5 5L7 19a2 2 0 0 1-3-3l9-9z"/>'),
  escola: icoSVG('<path d="M3 9l9-5 9 5-9 5z"/><path d="M7 11v5c0 1.5 10 1.5 10 0v-5"/>'),
  video: icoSVG('<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M10 9.5v5l4.5-2.5z"/>'),
  ajustes: icoSVG('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/>'),
};

const app = document.getElementById('app');
const tabbar = document.getElementById('tabbar');
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let currentSeq = null;          // sequência tocando (p/ cancelar ao trocar de tela)
let sessionStart = null;        // início da sessão de treino atual

const buzz = ok => { try { navigator.vibrate && navigator.vibrate(ok ? 35 : [45,40,45]); } catch(_){} };
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2600);
}
function stopAudio() {
  if (currentSeq) { currentSeq.cancel(); currentSeq = null; }
  A.stopAll();
  VOZ.pararVoz();
}
const settings = () => ST.S().settings;
const PATH_ACCENTS = { completo:'#ff7a00', gospel:'#ffb020', forro:'#e85d00',
  conservatorio:'#c9ccd1', bossa:'#9aa0a6', pop:'#d7dade', sertanejo:'#ffb020' };
const waveBars = () => Array.from({length: 36}, (_, i) => {
  const h = 22 + Math.round(66 * Math.abs(Math.sin(i * 0.62)) * (0.55 + 0.45 * Math.sin(i * 1.7)));
  return `<i style="height:${h}%;animation-delay:${(i * 0.055).toFixed(2)}s"></i>`;
}).join('');
const curKey = () => T.keyById(settings().keyId);
const randomKey = () => T.rand(T.KEYS);
function speak(text) {
  if (!settings().narration) return;
  VOZ.falarTom(text, { rate: 0.95 });
}
const fmtMin = sec => sec < 60 ? `${Math.round(sec)}s` : `${Math.floor(sec/60)}min${sec%60?` ${Math.round(sec%60)}s`:''}`;

// ---------- navegação ----------
const TABS = [
  { id:'inicio',    ico:ICONES.inicio, label:'Início' },
  { id:'cursos',    ico:ICONES.aprender, label:'Aprender' },
  { id:'treinar',   ico:ICONES.treinar, label:'Treinar' },
  { id:'jornal',    ico:ICONES.jornal, label:'Jornal' },
  { id:'imersao',   ico:ICONES.imersao, label:'Imersão' },
  { id:'progresso', ico:ICONES.progresso, label:'Progresso' },
];
let route = { name:'inicio', params:{} };
let viewSeq = 0; // sobe a cada render: async de tela antiga percebe que morreu
const grauValido = d => { const n = Math.round(Number(d)); return n >= 1 && n <= 7 ? n : 1; };
function go(name, params = {}, push = true) {
  stopAudio();
  // imersão/descanso continua tocando ao trocar de aba (chip flutuante traz de volta)
  const mesmaTela = route.name === name;
  const mesmosParams = JSON.stringify(route.params) === JSON.stringify(params);
  route = { name, params };
  if (push) {
    // digitar na busca / filtrar o jornal / tocar na aba atual não enche o
    // histórico: Voltar tem que sair da tela, não desfazer letra por letra
    const substituir = mesmaTela && (mesmosParams || name === 'busca' || name === 'jornal');
    try {
      if (substituir) history.replaceState({ name, params }, '', '#' + name);
      else history.pushState({ name, params }, '', '#' + name);
    } catch (_) {}
  }
  render();
  window.scrollTo(0, 0);
  updateImmChip();
}
window.addEventListener('popstate', e => {
  const st = e.state;
  if (st && st.name) go(st.name, st.params || {}, false);
  else go('inicio', {}, false);
});
function updateImmChip() {
  const chip = document.getElementById('imm-chip');
  if (!chip) return;
  const show = typeof immersion !== 'undefined' && !!immersion && route.name !== 'imersao';
  chip.hidden = !show;
  chip.onclick = () => go('imersao');
}
function render() {
  viewSeq++;
  const tabAtiva = ['cursos','curso-didatico','aula','trilha','licao','curso','modulo',
    'aula-guiada','curso-treino','escola','videoaulas','videoaula'].includes(route.name) ? 'cursos'
    : ['progresso','estatisticas','perfil','diagnostico'].includes(route.name) ? 'progresso'
    : ['exercicio','caminho','cantar','ditado','absoluto','ritmo','leitura','diario','personalizado','musicas','musica-jogo','ensaio','progressoes','mic','ditado-completo','ritmo-leitura','ferramentas'].includes(route.name) ? 'treinar'
    : ['jornal','artigo'].includes(route.name) ? 'jornal'
    : route.name;
  tabbar.innerHTML = TABS.map(t =>
    `<button data-tab="${t.id}" class="${tabAtiva===t.id?'on':''}" aria-label="${t.label}"${tabAtiva===t.id?' aria-current="page"':''}>
       <span class="ico">${t.ico}</span>${t.label}</button>`).join('');
  tabbar.querySelectorAll('button').forEach(b => b.onclick = () => go(b.dataset.tab));
  const views = { inicio:viewHome, cursos:viewCursos, 'curso-didatico':viewCursoDidatico,
    aula:viewAulaDidatica, progresso:viewProgresso, musicas:viewMusicas,
    'musica-jogo':viewMusicaJogo, ensaio:viewEnsaio, progressoes:viewProgressoes, trilha:viewTrail, licao:viewLesson, treinar:viewTrain,
    exercicio:viewExercise, caminho:viewPath, curso:viewCourse, modulo:viewModule,
    'aula-guiada':viewGuidedLesson, 'curso-treino':viewCourseTraining,
    diagnostico:viewDiagnostic, perfil:viewProfile, cantar:viewSing, ditado:viewDictation,
    absoluto:viewAbsolute, ritmo:viewRhythm, diario:viewDaily, estatisticas:viewStats, leitura:viewSightSinging, imersao:viewImmersion, personalizado:viewCustom, ajustes:viewSettings,
    busca:viewBusca, 'boas-vindas':viewBoasVindas, mic:viewMic, 'ditado-completo':viewDitadoCompleto, 'ritmo-leitura':viewRitmoLeitura, ferramentas:viewFerramentas, escola:viewEscola, jornal:viewJornal, artigo:viewArtigo, videoaulas:viewVideoaulas, videoaula:viewVideoaula };
  (views[route.name] || viewHome)();
  const h = app.querySelector('h1');
  if (h) { h.setAttribute('tabindex', '-1'); h.style.outline = 'none'; try { h.focus({ preventScroll: true }); } catch (_) {} }
}
const ROTAS_RAIZ = ['inicio', 'cursos', 'treinar', 'jornal', 'imersao', 'progresso'];
function header(sub = 'percepção · harmonia · evolução') {
  const mostrarVoltar = !ROTAS_RAIZ.includes(route.name);
  return `<div class="topbar">
    ${mostrarVoltar ? '<button class="btn-voltar" id="h-voltar" aria-label="Voltar pra tela anterior">‹ Voltar</button>' : ''}
    <div class="logo-img" aria-hidden="true"><img src="logo-oficial-icone.png" alt="" width="52" height="52"></div>
    <div><div class="wordmark">HARM<span>O</span>NIC</div><div class="tagline">${esc(sub)}</div></div>
    <div class="spacer"></div>
    <button class="icon-btn" id="h-busca" aria-label="Buscar aula, exercício, música ou artigo">${icoSVG('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/>')}</button>
    <button class="icon-btn" id="h-settings" aria-label="Ajustes">${ICONES.ajustes}</button>
  </div>`;
}
function bindHeader() {
  const b = document.getElementById('h-settings');
  if (b) b.onclick = () => go('ajustes');
  const busca = document.getElementById('h-busca');
  if (busca) busca.onclick = () => go('busca');
  const voltar = document.getElementById('h-voltar');
  if (voltar) voltar.onclick = () => {
    if (history.length > 1) history.back();
    else go('inicio');
  };
}


// ---------- BUSCA GLOBAL ----------
function indiceBusca() {
  const itens = [];
  const add = (grupo, titulo, desc, rota, params = {}) =>
    itens.push({ grupo, titulo, desc, rota, params });
  add('Começar', 'Plano de hoje', 'Sessão do professor: revisão, confusão, aula e música', 'diario');
  add('Começar', 'Teste de nível do ouvido', 'Descobre teu perfil e por onde começar', 'diagnostico');
  add('Começar', 'Curso de Percepção dos Graus', 'Um grau de cada vez, 6 fases por grau', 'curso');
  add('Começar', 'Escola Completa', 'Trilha de ouvido, teoria, ritmo e leitura', 'escola');
  add('Começar', 'Ferramentas do músico', 'Metrônomo, afinador, transpositor, campo e piano', 'ferramentas');
  add('Começar', 'Ajustes e sincronização', 'Instrumento, volume, exportar/importar progresso', 'ajustes');
  for (const c of TODOS_CURSOS()) {
    add('Cursos', c.titulo, c.descricao, 'curso-didatico', { cursoId: c.id });
    for (const a of aulasDe(c))
      add('Aulas', a.titulo, `${c.titulo} — ${a.objetivo}`, 'aula', { cursoId: c.id, aulaId: a.id });
  }
  for (const e of EXERCISES)
    add('Exercícios', e.title, e.desc, 'treinar', {});
  for (const a of JR.ARTIGOS)
    add('Jornal', a.titulo, a.resumo, 'artigo', { id: a.id });
  for (const v of TODAS_VIDEOAULAS())
    add('Videoaulas', v.titulo, v.desc, 'videoaula', { id: v.id });
  for (const m of MU.MUSICAS)
    add('Músicas', m.titulo, `${m.artista} · ${m.estilo}`, 'musica-jogo', { musicaId: m.id });
  for (const caminho of PATHS)
    add('Caminhos de ouvido', caminho.name, caminho.tagline, 'caminho', { pathId: caminho.id });
  return itens;
}
const semAcentoBusca = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
function filtrarBusca(termo) {
  const palavras = semAcentoBusca(termo).split(/\s+/).filter(Boolean);
  if (!palavras.length) return [];
  return indiceBusca().filter(i => {
    const texto = semAcentoBusca(i.grupo + ' ' + i.titulo + ' ' + i.desc);
    return palavras.every(p => texto.includes(p));
  }).slice(0, 40);
}
function viewBusca() {
  const termo = route.params.termo || '';
  const resultados = filtrarBusca(termo);
  const grupos = [...new Set(resultados.map(r => r.grupo))];
  app.innerHTML = `<div class="view">${header('buscar')}
    <h1>O que tu procura?</h1>
    <p style="margin:8px 0 16px">Aula, exercício, música, artigo do Jornal ou videoaula — digita e vai direto.</p>
    <input type="search" id="busca-input" value="${esc(termo)}" placeholder="Ex.: cadência, metrônomo, harmonia negativa…"
      aria-label="Buscar no HARMONIC" style="width:100%;font-size:1.05rem;padding:16px">
    ${termo && !resultados.length ? `<div class="empty-state" style="margin-top:20px">
      <h3>Nada com “${esc(termo)}”</h3><p>Tenta uma palavra mais curta, tipo “grau”, “ritmo” ou “jornal”.</p></div>` : ''}
    ${!termo ? `<div class="row" style="margin-top:16px;flex-wrap:wrap;gap:8px" role="group" aria-label="Buscas rápidas">
      ${['graus', 'cadência', 'metrônomo', 'ditado', 'jornal', 'videoaula', 'menor'].map(t =>
        `<button class="chip" data-busca-rapida="${t}">${t}</button>`).join('')}
    </div>` : ''}
    ${grupos.map(g => `<div class="busca-grupo"><h2>${esc(g)}</h2>
      ${resultados.filter(r => r.grupo === g).map(r => {
        const idx = resultados.indexOf(r);
        return `<button class="busca-item" data-busca-idx="${idx}">
          <span style="flex:1"><strong>${esc(r.titulo)}</strong>
          <small class="tiny" style="display:block;margin-top:2px">${esc(r.desc)}</small></span>
          <span aria-hidden="true">›</span></button>`;
      }).join('')}
    </div>`).join('')}
  </div>`;
  bindHeader();
  const input = document.getElementById('busca-input');
  let timer = null;
  input.oninput = e => {
    clearTimeout(timer);
    timer = setTimeout(() => go('busca', { termo: e.target.value }), 350);
  };
  if (termo) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
  app.querySelectorAll('[data-busca-rapida]').forEach(b => b.onclick = () =>
    go('busca', { termo: b.dataset.buscaRapida }));
  app.querySelectorAll('[data-busca-idx]').forEach(b => b.onclick = () => {
    const r = resultados[Number(b.dataset.buscaIdx)];
    if (r.grupo === 'Exercícios') {
      const ex = EXERCISES.find(e => e.title === r.titulo);
      if (ex) { goExercise(ex.type); return; }
    }
    go(r.rota, r.params);
  });
}

// ---------- INÍCIO / DASHBOARD ----------
function primeiroUso() {
  const s = ST.S();
  if (s.onboarding && s.onboarding.done) return false;
  const temDados = (s.sessions || []).length || Object.keys(s.aulas || {}).length ||
    s.profile || (s.respostasLog || []).length;
  return !temDados;
}
function viewBoasVindas() {
  let objetivo = 'completo', passo = 1, respondeu = null;
  const objetivos = [
    ['assembleiano', 'Tocar na igreja', 'Louvor, Harpa, tirar música de ouvido no culto'],
    ['ouvido', 'Tocar de ouvido', 'Reconhecer acordes e progressões em qualquer música'],
    ['conservatorio', 'Estudar a fundo', 'Teoria, leitura, harmonia completa'],
    ['completo', 'Tudo isso', 'A escola completa, no meu ritmo'],
  ];
  const desenha = () => {
    app.innerHTML = `<div class="view">${header('boas-vindas')}
      <section class="plano-dia" aria-label="Boas-vindas">
        <div>
          <p class="kicker">Eu sou o Tom, teu maestro</p>
          <h1 style="margin:8px 0">Um minuto e tu já<br>está ouvindo.</h1>
          ${passo === 1 ? `<p>Qual é teu objetivo aqui?</p>
            <div style="display:grid;gap:10px;margin:16px 0">
            ${objetivos.map(([id, t, d]) => `<button class="menu-item" data-obj="${id}" style="--accent:#ff7a1a">
              <div style="flex:1"><h3>${t}</h3><p>${d}</p></div><span class="arrow">›</span></button>`).join('')}
            </div>`
          : passo === 2 ? `<p>Ouve: primeiro a casa, depois a tensão pedindo pra voltar.</p>
            <button class="btn" id="bv-ouvir" style="margin:16px 0">Ouvir os dois acordes</button>
            <p>O segundo acorde te deu sensação de quê?</p>
            <div style="display:grid;gap:10px;margin:14px 0">
              <button class="menu-item" data-resp="tensao" style="--accent:#ff7a1a"><div style="flex:1"><h3>Queria continuar</h3><p>Não parecia o fim</p></div></button>
              <button class="menu-item" data-resp="repouso" style="--accent:#c9ccd1"><div style="flex:1"><h3>Descanso total</h3><p>Podia acabar ali</p></div></button>
            </div>
            ${respondeu ? `<p aria-live="polite"><strong>${respondeu === 'tensao' ? 'Isso. Tu já ouviu a dominante.' : 'Quase — o segundo era a dominante, o acorde que pede resolução.'}</strong>
              É essa sensação que a gente treina aqui, grau por grau.</p>
              <button class="btn" id="bv-fim" style="margin-top:14px">Montar meu plano de hoje</button>` : ''}`
          : ''}
          <button class="btn ghost" id="bv-pular" style="margin-top:16px">Pular e ir direto pro app</button>
        </div>
        <div class="plano-tom" aria-hidden="true">${VA.mascoteSVG('apontando')}</div>
      </section></div>`;
    bindHeader();
    const fim = () => {
      const st = ST.S();
      st.onboarding = { done: true, objetivo, date: new Date().toISOString().slice(0, 10) };
      ST.save(); go('inicio');
    };
    document.getElementById('bv-pular').onclick = fim;
    app.querySelectorAll('[data-obj]').forEach(b => b.onclick = () => { objetivo = b.dataset.obj; passo = 2; desenha(); });
    const ouvir = document.getElementById('bv-ouvir');
    if (ouvir) ouvir.onclick = () => {
      const key = curKey();
      currentSeq = A.playSequence([T.chordFor(key, 1), T.chordFor(key, 5)],
        { bpm: 60, beatsPerChord: 3, instrument: settings().instrument, bass: true });
    };
    app.querySelectorAll('[data-resp]').forEach(b => b.onclick = () => { respondeu = b.dataset.resp; desenha(); });
    const f = document.getElementById('bv-fim');
    if (f) f.onclick = fim;
  };
  desenha();
}
function viewHome() {
  if (primeiroUso()) return viewBoasVindas();
  const s = ST.S(), overall = ST.overallRate(), strong = ST.strongest(), weak = ST.weakest();
  const rec = ST.recommendation();
  const goalSec = settings().goalMin * 60, todaySec = ST.todaySeconds();
  const goalPct = Math.min(100, Math.round(100 * todaySec / goalSec));
  const ranking = ST.degreeRanking().sort((a,b) => a.n - b.n);
  const totalSeen = ranking.reduce((x,d) => x + d.seen, 0);
  app.innerHTML = `<div class="view">${header()}
    <section class="brand-hero">
      <div>
        <p class="kicker">Percepção harmônica pelo ouvido</p>
        <h1 style="margin-top:10px">Sentir antes<br><span class="orange">de decorar.</span></h1>
        <p>Repouso, movimento, tensão e resolução — o professor explica, toca o exemplo,
        tu tenta reconhecer e a correção diz o porquê. Sem depender de cifra.</p>
        <div class="brand-slogan" aria-label="Percepção, harmonia, evolução">
          <span class="selo">Percepção</span><span class="selo teal">Harmonia</span><span class="selo ambar">Evolução</span>
        </div>
      </div>
      <div class="brand-logo"><img src="logo-oficial.png" alt="Logo oficial do HARMONIC: H prata com faixa laranja e barrinhas de som sobre preto, slogan Percepção, Harmonia, Evolução" width="392" height="392"></div>
    </section>

    ${(() => { const plano = PR.planoDoDia(s, { cursos: TODOS_CURSOS(), musicas: MU.MUSICAS });
      return `<section class="plano-dia" aria-label="Plano de hoje">
        <div>
          <p class="kicker">Plano de hoje · professor</p>
          <h2>${esc((plano[0] || {}).titulo || 'Sessão curta e misturada')}</h2>
          <p>Revisão, tua confusão, próxima aula e música — na ordem certa, sem tu precisar montar a sessão.</p>
          <ol class="plano-passos">
            ${plano.slice(0, 3).map((b, i) => `<li><span class="num">${i + 1}</span>
              <span>${esc(b.titulo)}<small>${b.minutos ? '±' + b.minutos + ' min · ' : ''}${esc(b.desc || '')}</small></span></li>`).join('')}
          </ol>
          <button class="btn" id="home-daily">Começar o plano de hoje</button>
        </div>
        <div class="plano-tom" aria-hidden="true">${VA.mascoteSVG('ritmo')}</div>
      </section>`; })()}

    ${(() => { const fracos = ST.degreeRanking().filter(d => d.seen >= 3 && d.rate < 0.75)
        .sort((a, b) => a.rate - b.rate).slice(0, 3);
      const vistas = Object.keys(s.aulas || {}).filter(id => s.aulas[id] && s.aulas[id].done).length;
      if (!fracos.length && !vistas) return '';
      return `<section aria-label="Revisão de hoje" style="margin-top:18px">
        <p class="kicker">Revisão de hoje · espaçada</p>
        <div style="display:grid;gap:10px;margin-top:10px">
        ${fracos.map(d => `<button class="menu-item" data-revisao-grau="${d.n}" style="--accent:#ff7a1a">
          <div style="flex:1"><h3>Grau ${T.degreeInfo(d.n).roman} — ${Math.round(d.rate * 100)}% de acerto</h3>
          <p>Revisar agora fixa mais que aprender coisa nova.</p></div><span class="arrow">›</span></button>`).join('')}
        ${vistas ? `<button class="menu-item" id="home-revisao-aulas" style="--accent:#c9ccd1">
          <div style="flex:1"><h3>${vistas} aula${vistas > 1 ? 's' : ''} concluída${vistas > 1 ? 's' : ''}</h3>
          <p>Continua de onde parou ou revisita uma aula.</p></div><span class="arrow">›</span></button>` : ''}
        </div></section>`; })()}

    ${(() => { const prox = proximaAula(); const conf = ST.topConfusion();
      return `${prox ? `<button class="menu-item" id="home-proxima" style="margin-top:18px;--accent:#ff7a1a">
        <div class="ico">▶</div>
        <div style="flex:1"><h3>${ST.progressoAulas(TODOS_CURSOS().flatMap(c => aulasDe(c).map(a => a.id))).done ? 'Continuar a aula' : 'Tua primeira aula'}: ${esc(prox.aula.titulo)}</h3>
        <p>${esc(prox.curso.titulo)} — ${esc(prox.aula.objetivo)}</p></div>
        <span class="arrow">›</span></button>` : ''}
      ${conf ? `<button class="menu-item" id="home-confusao" style="margin-top:14px;--accent:#c9ccd1">
        <div class="ico">⇄</div>
        <div style="flex:1"><h3>Tu confunde ${T.degreeInfo(conf.a).roman} com ${T.degreeInfo(conf.b).roman}</h3>
        <p>Detectado no teu histórico (${conf.count} trocas). Aula e comparação feitas pra esse par.</p></div>
        <span class="arrow">›</span></button>` : ''}`; })()}


    <nav class="atalhos" aria-label="O que tu quer fazer agora">
      <button class="atalho" data-atalho="cursos" style="--accent:#ff7a1a">
        <span class="ico">${ICONES.escola}</span><h3>Aprender</h3>
        <p>Cursos e aulas passo a passo</p></button>
      <button class="atalho" data-atalho="treinar" style="--accent:#c9ccd1">
        <span class="ico">${icoSVG('<path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 10v4"/>')}</span><h3>Treinar</h3>
        <p>Exercícios de ouvido por objetivo</p></button>
      <button class="atalho" data-atalho="jornal" style="--accent:#ffb020">
        <span class="ico">${icoSVG('<rect x="4" y="5" width="13" height="15" rx="2"/><path d="M17 9h2a1 1 0 0 1 1 1v9a2 2 0 0 1-2 2M8 9h5M8 13h5M8 17h5"/>')}</span><h3>Jornal</h3>
        <p>Artigo e vídeo do Tom de hoje</p></button>
      <button class="atalho" data-atalho="videoaulas" style="--accent:#ff7a1a">
        <span class="ico">${icoSVG('<circle cx="12" cy="12" r="8.5"/><path d="m10 8.5 5 3.5-5 3.5Z"/>')}</span><h3>Videoaulas</h3>
        <p>O Tom explica no teclado</p></button>
    </nav>

    ${(() => { const art = JR.artigoDoDia(new Date().toISOString().slice(0,10));
      return `<button class="destaque-jornal" id="home-jornal">
        <span class="capa capa-video">${CP.capaVideoJornalSVG(art)}<span class="play-selo" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg></span></span>
        <span class="corpo">
          <span class="selo">Jornal · artigo do dia</span>
          <h3>${esc(art.titulo)}</h3>
          <p>${esc(art.resumo)}</p>
          <p style="margin-top:12px;font-weight:850;color:var(--laranja)">Ler a edição de hoje ›</p>
        </span></button>`; })()}
    <div class="tom-faixa">
      <div class="tom-arte" aria-hidden="true">${VA.mascoteSVG('apontando')}</div>
      <div>
        <p class="kicker teal">Videoaulas com o Tom</p>
        <h3>O maestro explica, toca e pergunta</h3>
        <p>Aula guiada cena a cena, com narração, exemplo tocado na hora que ele menciona
        e pausa pra tu responder antes da correção.</p>
        <button class="btn teal" id="home-videoaulas" style="margin-top:14px">Assistir com o Tom</button>
      </div>
    </div>

    <details class="ver-tudo">
      <summary>Ver tudo: cursos, progresso e caminhos</summary>
    <h2>Aprender: cursos</h2>
    <p class="small" style="margin-bottom:12px">Aqui o app ensina antes de exercitar:
    cada aula explica o conceito, toca exemplos guiados e só depois manda pro treino.
    ${(() => { const p = ST.progressoAulas(TODOS_CURSOS().flatMap(c => aulasDe(c).map(a => a.id)));
      return p.done ? `Tu já concluiu ${p.done} de ${p.total} aulas (${p.pct}%).` : `${TODOS_CURSOS().reduce((n,c)=>n+aulasDe(c).length,0)} aulas em ${TODOS_CURSOS().length} cursos.`; })()}</p>
    <div class="revista-grade">
      ${CU.CURSOS.slice(0, 3).map(cursoCard).join('')}
    </div>
    <button class="btn ghost block" id="home-cursos" style="margin-top:14px">
      Ver todos os ${TODOS_CURSOS().length} cursos →</button>

    <div class="card stat-card" style="margin-top:16px">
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
      <div class="card stat-card teal"><div class="stat-label">Grau mais forte</div>
        <div class="stat-num">${strong ? T.degreeInfo(strong.n).roman : '—'}</div>
        <p class="small">${strong ? `${Math.round(strong.rate*100)}% de reconhecimento` : 'Faz alguns exercícios pra descobrir.'}</p></div>
      <div class="card stat-card ambar"><div class="stat-label">Maior dificuldade</div>
        <div class="stat-num">${weak ? T.degreeInfo(weak.n).roman : '—'}</div>
        <p class="small">${weak ? `${Math.round(weak.rate*100)}% — o treino adaptativo já foca nele.` : 'Sem dados ainda.'}</p></div>
    </div>

    <h2 class="sec-teal">Reconhecimento por grau</h2>
    <div class="card"><div class="bars">
      ${ranking.map(d => `<div class="bar-row">
        <span class="roman">${T.degreeInfo(d.n).roman}</span>
        <div class="bar-track"><div class="bar-fill ${d.rate<0.6?'low':''}" style="width:${d.seen?Math.round(d.rate*100):0}%"></div></div>
        <span class="small">${d.seen ? Math.round(d.rate*100)+'%' : 'novo'}</span></div>`).join('')}
    </div>
    <p class="tiny" style="margin-top:12px">${totalSeen} respostas registradas · tempo total de treino: ${fmtMin(s.totalSeconds)}</p></div>

    ${ST.S().profile
      ? `<button class="menu-item" id="home-profile" style="margin-top:14px;--accent:#c9ccd1">
          <div class="ico">◎</div>
          <div style="flex:1"><h3>Teu perfil: ${esc(ST.S().profile.level)} · ${ST.S().profile.overall}%</h3>
          <p>Análise por habilidade, graus fortes/fracos e teu plano. Toca pra ver ou refazer o teste.</p></div>
          <span class="arrow">›</span></button>`
      : `<button class="menu-item" id="home-profile" style="margin-top:14px;--accent:#c9ccd1">
          <div class="ico">◎</div>
          <div style="flex:1"><h3>Primeiro: descobre teu nível</h3>
          <p>Teste de 18 perguntas que cria teu perfil do ouvido e diz exatamente por onde começar.</p></div>
          <span class="arrow">›</span></button>`}
    ${(() => { const due = COURSE_ORDER.filter(d => { const c = ST.S().course[d];
        return c && (c.mastered || c.stage > 0) && c.lastTrained &&
          (Date.now() - new Date(c.lastTrained)) > 2*864e5; });
      return due.length ? `<button class="menu-item" id="home-review" data-review="${due[0]}"
          style="margin-top:14px;--accent:#ffb020">
          <div class="ico">↻</div>
          <div style="flex:1"><h3>Revisão espaçada: grau ${T.degreeInfo(due[0]).roman}</h3>
          <p>Faz mais de 2 dias. Revisar agora, antes de esquecer, é o que fixa de verdade.</p></div>
          <span class="arrow">›</span></button>` : ''; })()}
    <button class="menu-item" id="home-course" style="margin-top:22px;--accent:#ff7a1a">
      <div class="ico">♫</div>
      <div style="flex:1"><h3>Curso de Percepção dos Graus</h3>
      <p>Um grau de cada vez, 6 fases por grau, critério 8/10 pra avançar.
      Começa pelo I e pelo V — a base de tudo.</p></div>
      <span class="arrow">›</span></button>

    <div class="grid" style="margin-top:16px">
      <button class="menu-item" id="home-escola" style="--accent:#c9ccd1">
        <div class="ico">${ICONES.escola}</div>
        <div style="flex:1"><h3>Escola Completa</h3>
        <p>Trilha de ouvido, teoria, ritmo e leitura em 6 níveis.</p></div><span class="arrow">›</span></button>
      <button class="menu-item" id="home-ferramentas" style="--accent:#ffb020">
        <div class="ico">${ICONES.ferramentas}</div>
        <div style="flex:1"><h3>Ferramentas do músico</h3>
        <p>Metrônomo, afinador, transpositor, campo harmônico e piano.</p></div><span class="arrow">›</span></button>
    </div>
    <h2 class="sec-teal">Caminhos de ouvido</h2>
    <p class="small" style="margin-bottom:12px">Cada estilo treina o ouvido do seu jeito:
    progressões, timbre, andamento e tonalidades típicas.</p>
    <div class="grid cols2">
      ${PATHS.map(p => `<button class="menu-item" data-path="${p.id}"
          style="--accent:${PATH_ACCENTS[p.id] || '#ff7a1a'}">
        <div class="ico">${p.ico}</div>
        <div><h3>${p.name}</h3><p>${p.tagline}</p></div><span class="arrow">›</span></button>`).join('')}
    </div>

    <h2 class="sec-ambar">Últimas sessões</h2>
    <div class="card">${s.sessions.length ? s.sessions.slice(0,5).map(x => `
      <div class="switch-row"><div><strong>${esc(x.type)}</strong>
      <div class="tiny">${new Date(x.date).toLocaleDateString('pt-BR')} · ${fmtMin(x.seconds)}${x.total?` · ${x.correct}/${x.total} acertos`:''}</div></div>
      <span class="teal">♫</span></div>`).join('')
      : '<p>Nenhuma sessão ainda. Toca em “Começar agora” e ouve o primeiro acorde em segundos.</p>'}
    </div>
    </details>
  </div>`;
  bindHeader();
  const hp = document.getElementById('home-proxima');
  if (hp) hp.onclick = () => { const prox = proximaAula();
    if (prox) go('aula', { cursoId: prox.curso.id, aulaId: prox.aula.id }); };
  const hc = document.getElementById('home-confusao');
  if (hc) hc.onclick = () => { const conf = ST.topConfusion();
    if (conf) { const r = aulaParaConfusao(conf.a, conf.b);
      go('aula', { cursoId: r.cursoId, aulaId: r.aulaId }); } };
  app.querySelectorAll('[data-atalho]').forEach(b => b.onclick = () => go(b.dataset.atalho));
  document.getElementById('home-cursos').onclick = () => go('cursos');
  app.querySelectorAll('[data-curso]').forEach(b =>
    b.onclick = () => go('curso-didatico', { cursoId: b.dataset.curso }));
  document.getElementById('home-course').onclick = () => go('curso');
  document.getElementById('home-daily').onclick = () => go('diario');
  app.querySelectorAll('[data-revisao-grau]').forEach(b => b.onclick = () =>
    go('exercicio', { type: 'degree-focus', degree: Number(b.dataset.revisaoGrau) }));
  const revAulas = document.getElementById('home-revisao-aulas');
  if (revAulas) revAulas.onclick = () => go('cursos');
  document.getElementById('home-escola').onclick = () => go('escola');
  document.getElementById('home-jornal').onclick = () => go('jornal');
  document.getElementById('home-videoaulas').onclick = () => go('videoaulas');
  document.getElementById('home-ferramentas').onclick = () => go('ferramentas');
  document.getElementById('home-profile').onclick = () =>
    go(ST.S().profile ? 'perfil' : 'diagnostico');
  const rev = document.getElementById('home-review');
  if (rev) rev.onclick = () => { const d = Number(rev.dataset.review);
    const c = courseState(d); go('curso-treino', { degree: d, stage: Math.max(1, Math.min(5, c.stage || 5)) }); };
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
    <p style="margin:8px 0 18px">Primeiro aprende nos cursos — conceito explicado e exemplo ouvido —
    depois exercita. Ouvir → entender → comparar → responder → repetir em outra tonalidade.</p>
    <h2 style="margin-top:0">≡ Cursos didáticos</h2>
    <div class="grid" style="margin-bottom:20px">
      ${CU.CURSOS.map(c => { const aulas = CU.aulasDoCurso(c);
        const p = ST.progressoAulas(aulas.map(a => a.id));
        return `<button class="menu-item" data-curso="${c.id}" style="--accent:${c.accent}">
          <div class="ico">${c.ico}</div>
          <div style="flex:1"><h3>${esc(c.titulo)}</h3><p>${esc(c.descricao)}</p>
          <p class="tiny" style="margin-top:6px">${c.nivel} · ${aulas.length} aulas · ${p.done}/${p.total} concluídas (${p.pct}%)</p></div>
          <span class="arrow">›</span></button>`; }).join('')}
    </div>
    <h2>Treino guiado por grau</h2>
    <button class="menu-item" id="trail-course" style="margin-bottom:20px;--accent:#ff7a1a">
      <div class="ico">♫</div>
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
        <div class="ico ${st.n%2?'':'teal'}">${['','♩','⇄','ƒ','◉','→','♩'][st.n]}</div>
        <div><h3>Etapa ${st.n} · ${st.title}</h3><p>${st.desc}</p></div>
        <span class="arrow">›</span>
      </button>`).join('')}
  </div>`;
  bindHeader();
  app.querySelectorAll('[data-curso]').forEach(b =>
    b.onclick = () => go('curso-didatico', { cursoId: b.dataset.curso }));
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
      <button class="chip" id="key-random">⚄ outra tonalidade</button>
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

// ---------- CURSOS DIDÁTICOS (ensina antes de exercitar) ----------
function goExercise(type, params = {}) {
  if (type === 'custom') go('personalizado');
  else if (type === 'sing') go('cantar');
  else if (type === 'dictation') go('ditado');
  else if (type === 'absoluto') go('absoluto');
  else if (type === 'ritmo') go('ritmo');
  else if (type === 'leitura') go('leitura');
  else if (type === 'mic') go('mic');
  else if (type === 'ditado-completo') go('ditado-completo');
  else if (type === 'ritmo-leitura') go('ritmo-leitura');
  else if (type === 'ferramentas') go('ferramentas', params);
  else if (type === 'videoaulas') go('videoaulas');
  else go('exercicio', { type, ...params });
}
// Próxima aula não concluída na ordem dos cursos (caminho claro ao abrir)
function proximaAula() {
  for (const c of TODOS_CURSOS()) {
    const a = aulasDe(c).find(x => !ST.aulaConcluida(x.id));
    if (a) return { curso: c, aula: a };
  }
  return null;
}
// Confusão detectada -> aula que separa exatamente esse par
function aulaParaConfusao(a, b) {
  const par = [a, b].sort((x, y) => x - y).join('x');
  const mapa = { '1x6': 'grau-6', '1x3': 'grau-3', '2x4': 'grau-2', '4x5': 'grau-4',
                 '5x7': 'grau-7', '3x6': 'grau-3', '2x5': 'grau-2' };
  return { cursoId: 'graus', aulaId: mapa[par] || 'graus-mapa' };
}
const NIVEIS = [
  { n:1, titulo:'Repouso e movimento', desc:'Sentir a casa e o sair dela, sem nome de acorde.', cursoId:'fundamentos', aulaId:'fund-casa' },
  { n:2, titulo:'Estabilidade e tensão', desc:'O que descansa, o que aperta e pede continuação.', cursoId:'fundamentos', aulaId:'fund-triade-cor' },
  { n:3, titulo:'Funções T, S e D', desc:'Repouso, afastamento e tensão como enredo.', cursoId:'funcoes-cadencias', aulaId:'func-tres' },
  { n:4, titulo:'I, IV e V', desc:'Os três pilares que sustentam hino e louvor.', cursoId:'graus', aulaId:'grau-1' },
  { n:5, titulo:'Os demais graus', desc:'vi, ii, iii e vii° — cor, caminho e instabilidade.', cursoId:'graus', aulaId:'grau-6' },
  { n:6, titulo:'Progressões completas', desc:'Cadências, ciclos e o campo menor inteiro.', cursoId:'funcoes-cadencias', aulaId:'func-ciclos' },
  { n:7, titulo:'Antecipação', desc:'Prever o próximo acorde antes dele tocar.', cursoId:'funcoes-cadencias', aulaId:'func-ciclos' },
  { n:8, titulo:'Músicas reais', desc:'Biblioteca de músicas: ouve e fala os graus de cada uma.', musicas:true },
];
function cursoCard(c) {
  const aulas = CU.aulasDoCurso(c);
  const p = ST.progressoAulas(aulas.map(a => a.id));
  const proxima = aulas.find(a => !ST.aulaConcluida(a.id));
  return `<button class="curso-card ${p.done === p.total && p.total ? 'concluido' : ''}" data-curso="${c.id}" style="--accent:${c.accent}"
      aria-label="Curso ${esc(c.titulo)}, ${p.done} de ${p.total} aulas concluídas">
    <span class="capa">${CP.capaCursoSVG(c)}</span>
    <span class="corpo">
      <span class="curso-topo"><span class="selo ${p.done === p.total && p.total ? 'teal' : 'contorno'}">${p.done === p.total && p.total ? 'Concluído' : esc(c.nivel)}</span>
      <span class="pct-selo">${p.pct}%</span></span>
      <h3>${esc(c.titulo)}</h3><p>${esc(c.descricao)}</p>
      <span class="progress" role="progressbar" aria-valuenow="${p.pct}" aria-valuemin="0" aria-valuemax="100"
        aria-label="Progresso do curso"><div style="width:${p.pct}%"></div></span>
      <p class="tiny" style="margin-top:9px">${c.modulos.length} módulos · ${aulas.length} aulas · ${p.done}/${p.total} concluídas
      ${proxima ? `· próxima: ${esc(proxima.titulo)}` : '· curso concluído'}</p>
    </span></button>`;
}
function viewCursos() {
  const todas = TODOS_CURSOS().flatMap(c => aulasDe(c).map(a => a.id));
  const p = ST.progressoAulas(todas);
  const prox = proximaAula();
  app.innerHTML = `<div class="view">${header('aprender')}
    <h1>Aprender</h1>
    <p style="margin:8px 0 6px">Aula particular, sem blocão de teoria: conceito simples,
    demonstração no áudio, o que prestar atenção, tu tenta reconhecer e a correção explica o motivo.
    Só depois vem o exercício.</p>
    <p class="small" style="margin-bottom:18px">Progresso: ${p.done} de ${p.total} aulas (${p.pct}%).</p>
    ${prox ? `<button class="menu-item" id="aprender-proxima" style="--accent:#ff7a1a;margin-bottom:22px">
      <div class="ico">▶</div>
      <div style="flex:1"><h3>${p.done ? 'Continuar' : 'Começar'}: ${esc(prox.aula.titulo)}</h3>
      <p>${esc(prox.curso.titulo)} — ${esc(prox.aula.objetivo)}</p></div>
      <span class="arrow">›</span></button>` : ''}
    <details class="ver-tudo" style="margin-top:0">
      <summary>Caminho por dificuldade (${NIVEIS.length} níveis)</summary>
    <p class="small" style="margin-bottom:12px">Não são os sete graus de uma vez:
    primeiro sensação, depois função, depois grau, depois música real.</p>
    <div class="grid" style="margin-bottom:8px">
      ${NIVEIS.map(nv => `<button class="menu-item" data-nivel="${nv.n}" style="--accent:${['#ff7a00','#c9ccd1','#ffb020'][nv.n % 3]}">
        <div class="ico">${nv.n}</div>
        <div style="flex:1"><h3>Nível ${nv.n} · ${esc(nv.titulo)}</h3><p>${esc(nv.desc)}</p></div>
        <span class="arrow">›</span></button>`).join('')}
    </div>
    </details>
    <h2 class="sec-teal">Cursos completos</h2>
    <div class="revista-grade">${TODOS_CURSOS().slice(0, 6).map(cursoCard).join('')}</div>
    <details class="ver-tudo"><summary>Ver todos os cursos (${TODOS_CURSOS().length})</summary>
      <div class="revista-grade" style="margin-top:14px">${TODOS_CURSOS().slice(6).map(cursoCard).join('')}</div>
    </details>
    <button class="menu-item" id="aprender-escola" style="margin-top:20px;--accent:#c9ccd1">
      <div class="ico">${ICONES.escola}</div>
      <div style="flex:1"><h3>Escola Completa: a trilha</h3>
      <p>Ouvido, teoria, ritmo e leitura juntos, nível por nível — o caminho de quem quer ser músico completo, não só tirar cifra.</p></div>
      <span class="arrow">›</span></button>
    <button class="menu-item" id="aprender-videoaulas" style="--accent:#ff7a1a">
      <div class="ico">${ICONES.video}</div>
      <div style="flex:1"><h3>Videoaulas com o mascote</h3>
      <p>${VA.VIDEOAULAS.length} aulas guiadas cena a cena: ele explica, toca o exemplo na hora e pergunta no fim.</p></div>
      <span class="arrow">›</span></button>
    <button class="menu-item" id="aprender-musicas" style="margin-top:20px;--accent:#ff7a1a">
      <div class="ico">♪</div>
      <div style="flex:1"><h3>Biblioteca de músicas: fala os graus</h3>
      <p>${MU.MUSICAS.length} músicas reais — louvor, pop, sertanejo, forró, MPB, rock e tradicionais.
      Ouve a progressão e responde grau por grau. É o nível 8.</p></div>
      <span class="arrow">›</span></button>
    <button class="menu-item" id="cursos-trilha" style="margin-top:20px;--accent:#c9ccd1">
      <div class="ico">♫</div>
      <div style="flex:1"><h3>Trilha e treino guiado por grau</h3>
      <p>Os sete graus um a um, etapas de comparação, função, reconhecimento e antecipação.</p></div>
      <span class="arrow">›</span></button>
    <button class="menu-item" id="cursos-treinar" style="margin-top:14px;--accent:#ff7a1a">
      <div class="ico">◉</div>
      <div style="flex:1"><h3>Exercícios</h3>
      <p>Todos os treinos continuam aqui: graus, funções, cadências, ditado, ritmo e mais.</p></div>
      <span class="arrow">›</span></button>
  </div>`;
  bindHeader();
  const proxBtn = document.getElementById('aprender-proxima');
  if (proxBtn && prox) proxBtn.onclick = () =>
    go('aula', { cursoId: prox.curso.id, aulaId: prox.aula.id });
  app.querySelectorAll('[data-nivel]').forEach(b => b.onclick = () => {
    const nv = NIVEIS[Number(b.dataset.nivel) - 1];
    if (nv.musicas) go('musicas');
    else go('aula', { cursoId: nv.cursoId, aulaId: nv.aulaId });
  });
  app.querySelectorAll('[data-curso]').forEach(b =>
    b.onclick = () => go('curso-didatico', { cursoId: b.dataset.curso }));
  document.getElementById('aprender-musicas').onclick = () => go('musicas');
  document.getElementById('aprender-escola').onclick = () => go('escola');
  document.getElementById('aprender-videoaulas').onclick = () => go('videoaulas');
  document.getElementById('cursos-trilha').onclick = () => go('trilha');
  document.getElementById('cursos-treinar').onclick = () => go('treinar');
}
function viewCursoDidatico() {
  const curso = CU.cursoDidaticoById(route.params.cursoId) || CU2.cursoEscolaById(route.params.cursoId) || CU.CURSOS[0];
  const aulas = CU.aulasDoCurso(curso);
  const p = ST.progressoAulas(aulas.map(a => a.id));
  const proxima = aulas.find(a => !ST.aulaConcluida(a.id)) || aulas[0];
  let numero = 0;
  app.innerHTML = `<div class="view">${header('curso')}
    <button class="btn ghost small-btn" id="curso-voltar">‹ Todos os cursos</button>
    <div class="curso-hero-capa" style="margin-top:16px"><div class="capa">${CP.capaCursoSVG(curso)}</div></div>
    <div class="path-hero" style="--accent:${curso.accent};margin-top:16px">
      <div class="path-ico" aria-hidden="true">${curso.ico}</div>
      <h1>${esc(curso.titulo)}</h1>
      <div class="tagline2">${esc(curso.nivel)} · ${aulas.length} aulas</div>
      <p style="margin-top:10px">${esc(curso.descricao)}</p>
      <div class="progress" style="margin-top:16px"><div style="width:${p.pct}%"></div></div>
      <p class="small" style="margin-top:8px">${p.done}/${p.total} aulas concluídas (${p.pct}%)</p>
    </div>
    <button class="btn primary block" id="curso-continuar" style="margin-top:18px">
      ${p.done === 0 ? '▶ Começar a primeira aula' : p.done === p.total ? '↻ Revisar desde o começo' : '▶ Continuar de onde parei'}:
      ${esc(proxima.titulo)}</button>
    ${curso.modulos.map(m => `
      <h2>${esc(m.titulo)}</h2>
      <div class="grid">
      ${m.aulas.map(a => { numero++; const done = ST.aulaConcluida(a.id);
        return `<button class="menu-item" data-aula="${a.id}" style="--accent:${curso.accent}">
          <div class="ico">${done ? '✓' : numero}</div>
          <div style="flex:1"><h3>${esc(a.titulo)}</h3><p>${esc(a.objetivo)}</p>
          <p class="tiny" style="margin-top:5px">${done ? '<span class="teal">✓ concluída</span>' : 'aula com exemplos sonoros'}${a.exercicio ? ` · exercício: ${esc(a.exercicio.label)}` : ''}</p></div>
          <span class="arrow">›</span></button>`; }).join('')}
      </div>`).join('')}
  </div>`;
  bindHeader();
  document.getElementById('curso-voltar').onclick = () => go('cursos');
  document.getElementById('curso-continuar').onclick = () =>
    go('aula', { cursoId: curso.id, aulaId: proxima.id });
  app.querySelectorAll('[data-aula]').forEach(b =>
    b.onclick = () => go('aula', { cursoId: curso.id, aulaId: b.dataset.aula }));
}
// Resolve um exemplo sonoro nos acordes que vão soar (mesma regra do
// playExemploAula) — a cena da videoaula usa pra montar teclado/pauta.
function acordesDoExemplo(ex) {
  if (!ex) return [];
  if (ex.notas) return ex.notas.map(n => ({ notes: [n], bass: n }));
  if (ex.acordes) return ex.acordes.map(ns => ({ notes: ns, bass: Math.min(...ns) - 12 }));
  if (ex.menor) {
    const key = T.MINOR_KEYS.find(k => k.id === ex.keyId) || T.MINOR_KEYS[0];
    return (ex.graus || [1]).map(g => T.minorChord(key, g, !!ex.setima));
  }
  const key = ex.keyId ? T.keyById(ex.keyId) : curKey();
  return (ex.graus || [1]).map(g => T.chordFor(key, g, { seventh: !!ex.setima }));
}
function playExemploAula(ex, opts = {}) {
  A.ensureCtx(); stopAudio();
  const s = settings();
  const bpm = ex.bpm || s.bpm, beats = ex.beats || 4;
  const instrumento = ex.instrumento || s.instrument;
  const chords = acordesDoExemplo(ex);
  currentSeq = A.playSequence(chords, { bpm, beatsPerChord: beats,
    instrument: instrumento,
    bass: ex.notas ? false : s.bass,
    voiceLead: ex.acordes ? false : undefined,
    onChord: opts.onChord });
  return currentSeq.promise;
}
function quizDaAula(aula) {
  const exGraus = aula.exemplos.find(e => e.graus && e.graus.length);
  if (exGraus) {
    const grau = exGraus.graus[exGraus.graus.length - 1];
    const fnMenor = { 1:'T', 2:'D', 3:'T', 4:'S', 5:'D', 6:'T', 7:'S' };
    const fn = exGraus.menor ? fnMenor[grau] : T.degreeInfo(grau).fn;
    const roman = exGraus.menor ? T.MINOR_DEGREES[grau - 1].roman : T.degreeInfo(grau).roman;
    const nome = exGraus.menor ? T.MINOR_DEGREES[grau - 1].name : T.degreeInfo(grau).name;
    const sensacao = exGraus.menor ? T.MINOR_DEGREES[grau - 1].feel : T.degreeInfo(grau).feel;
    return { exemplo: exGraus,
      pergunta: 'Ouve a progressão sem olhar a descrição. O ÚLTIMO acorde: repousa, prepara ou tensiona?',
      opcoes: [ { v:'T', label:'Repousa', sub:'função tônica' },
                { v:'S', label:'Prepara / afasta', sub:'função subdominante' },
                { v:'D', label:'Tensiona', sub:'função dominante' } ],
      certa: fn,
      explica: escolhida => escolhida === fn
        ? `Isso: o último acorde é o ${roman} (${nome}), função ${T.FUNCTIONS[fn].name.toLowerCase()}. ${sensacao}`
        : `O último acorde é o ${roman} (${nome}), função ${T.FUNCTIONS[fn].name.toLowerCase()} — não ${T.FUNCTIONS[escolhida].name.toLowerCase()}. ${sensacao} Presta atenção no baixo e em se a frase poderia parar ali.` };
  }
  const exNotas = aula.exemplos.find(e => e.notas && e.notas.length > 1);
  if (exNotas) {
    const ini = exNotas.notas[0], fim = exNotas.notas[exNotas.notas.length - 1];
    const certa = fim > ini ? 'subiu' : fim < ini ? 'desceu' : 'voltou';
    return { exemplo: exNotas,
      pergunta: 'Ouve a frase. Comparando a última nota com a primeira: subiu, desceu ou voltou pro mesmo lugar?',
      opcoes: [ { v:'subiu', label:'Subiu' }, { v:'desceu', label:'Desceu' },
                { v:'voltou', label:'Voltou pro mesmo lugar' } ],
      certa,
      explica: escolhida => escolhida === certa
        ? `Isso: a frase ${certa === 'voltou' ? 'voltou pra nota inicial' : certa}. Ouvir o desenho geral antes do detalhe é o primeiro passo do ditado.`
        : `A frase ${certa === 'voltou' ? 'voltou pra nota inicial' : certa}. Ouve de novo cantando a primeira e a última nota: o desenho geral vem antes das notas do meio.` };
  }
  const exAcordes = aula.exemplos.find(e => e.acordes && e.acordes.length);
  if (exAcordes) {
    const ns = [...exAcordes.acordes[0]].sort((a, b) => a - b);
    const maior = (ns[1] - ns[0]) === 4;
    return { exemplo: exAcordes,
      pergunta: 'Ouve o primeiro acorde. A cor dele é maior (aberta) ou menor (fechada)?',
      opcoes: [ { v:'maior', label:'Maior', sub:'cor aberta' },
                { v:'menor', label:'Menor', sub:'cor fechada' } ],
      certa: maior ? 'maior' : 'menor',
      explica: escolhida => (escolhida === (maior ? 'maior' : 'menor'))
        ? `Isso: acorde ${maior ? 'maior' : 'menor'}. Quem manda na cor é a terça, a nota do meio.`
        : `Era ${maior ? 'maior' : 'menor'}. Compara de novo prestando atenção na nota do meio do acorde: é a terça que abre ou fecha a cor.` };
  }
  return null;
}
function viewAulaDidatica() {
  const loc = localizarAulaGeral(route.params.cursoId, route.params.aulaId)
    || CU.localizarAula(CU.CURSOS[0].id, CU.aulasDoCurso(CU.CURSOS[0])[0].id);
  const { curso, aula, idx, total, anterior, proxima } = loc;
  const done = ST.aulaConcluida(aula.id);
  const quiz = quizDaAula(aula);
  const conceito = aula.texto.slice(0, 2), resto = aula.texto.slice(2);
  app.innerHTML = `<div class="view">${header(curso.titulo)}
    <button class="btn ghost small-btn" id="aula-voltar">‹ ${esc(curso.titulo)}</button>
    <p class="tiny" style="margin-top:16px">Aula ${idx + 1} de ${total} · ${esc(curso.titulo)}${done ? ' · <span class="teal">✓ concluída</span>' : ''}</p>
    <h1 style="margin-top:6px">${esc(aula.titulo)}</h1>
    <p style="margin-top:8px"><strong class="teal">Objetivo:</strong> ${esc(aula.objetivo)}</p>

    <h2><span class="orange">1.</span> O conceito, simples</h2>
    <div class="lesson-text">${conceito.map(par => `<p>${esc(par)}</p>`).join('')}</div>

    <h2><span class="orange">2.</span> Demonstração: ouve comigo</h2>
    <p class="small" style="margin-bottom:12px">Preste atenção em cada exemplo antes de ler a explicação dele.
    Repete quantas vezes precisar — ouvido aprende por repetição com atenção, não por pressa.</p>
    <div class="grid">
      ${aula.exemplos.map((ex, i) => `
        <div class="card">
          <h3>${esc(ex.titulo)}</h3>
          <p class="small" style="margin:6px 0 14px">${esc(ex.descricao || '')}</p>
          <div class="row">
            <button class="btn teal" data-exemplo="${i}" aria-label="Ouvir exemplo: ${esc(ex.titulo)}">▶ Ouvir</button>
            <button class="btn ghost" data-exemplo="${i}" aria-label="Ouvir novamente: ${esc(ex.titulo)}">↻ Ouvir novamente</button>
          </div>
        </div>`).join('')}
    </div>
    ${aula.exemplos.length >= 2 ? `<button class="btn ghost block" id="aula-ab" style="margin-top:14px">
      ⇄ Comparar A/B: exemplo 1, depois o 2</button>` : ''}

    <h2><span class="orange">3.</span> O que prestar atenção</h2>
    <div class="lesson-text">${resto.map(par => `<p>${esc(par)}</p>`).join('')}</div>
    <div class="feedback bad" style="margin-top:16px">
      <h3>! Erro comum</h3>
      <p style="margin-top:6px">${esc(aula.atencao)}</p>
    </div>

    ${quiz ? `<h2><span class="orange">4.</span> Agora tu: tenta reconhecer</h2>
    <div class="card">
      <p style="color:var(--text)">${esc(quiz.pergunta)}</p>
      <div class="row" style="margin-top:14px">
        <button class="btn teal" id="quiz-ouvir">▶ Ouvir a verificação</button>
        <button class="btn ghost" id="quiz-repetir">↻ Ouvir novamente</button>
      </div>
      <div class="answers" id="quiz-opcoes">
        ${quiz.opcoes.map(o => `<button class="answer" data-quiz="${o.v}">
          <span class="big" style="font-size:1.05rem">${esc(o.label)}</span>
          ${o.sub ? `<span class="sub">${esc(o.sub)}</span>` : ''}</button>`).join('')}
      </div>
      <div id="quiz-feedback" aria-live="polite"></div>
    </div>` : ''}

    <h2><span class="orange">${quiz ? 5 : 4}.</span> Resumo e próximo passo</h2>
    <div class="feedback good">
      <p>${esc(aula.resumo)}</p>
      <p class="tiny" style="margin-top:8px">Sensação harmônica é tendência dependente de contexto,
      timbre e andamento — não regra emocional absoluta. O que tu treina é o comportamento do grau.</p>
    </div>
    <button class="btn ${done ? 'ghost' : 'primary'} block" id="aula-concluir" style="margin-top:20px">
      ${done ? '✓ Aula concluída — tocar pra desmarcar' : '✓ Marcar aula como concluída'}</button>
    ${aula.exercicio ? `<button class="btn teal block" id="aula-exercicio" style="margin-top:12px">
      ◉ Agora exercita: ${esc(aula.exercicio.label)}</button>` : ''}
    <div class="row" style="margin-top:16px;justify-content:space-between">
      ${anterior ? `<button class="btn ghost small-btn" id="aula-anterior">‹ Aula anterior</button>` : '<span></span>'}
      ${proxima ? `<button class="btn ghost small-btn" id="aula-proxima">Próxima aula ›</button>`
        : `<button class="btn ghost small-btn" id="aula-fim">Voltar ao curso ›</button>`}
    </div>
  </div>`;
  bindHeader();
  document.getElementById('aula-voltar').onclick = () =>
    go('curso-didatico', { cursoId: curso.id });
  const tocarExemplo = (i, btn) => {
    const original = btn.textContent;
    btn.textContent = '♫ Tocando…';
    playExemploAula(aula.exemplos[i]).then(() => { btn.textContent = original; });
  };
  app.querySelectorAll('[data-exemplo]').forEach(b => b.onclick = () =>
    tocarExemplo(Number(b.dataset.exemplo), b));
  const ab = document.getElementById('aula-ab');
  if (ab) ab.onclick = async () => {
    ab.disabled = true; ab.textContent = '♫ A: primeiro exemplo…';
    await playExemploAula(aula.exemplos[0]);
    ab.textContent = '♫ B: segundo exemplo…';
    await playExemploAula(aula.exemplos[1]);
    ab.disabled = false; ab.textContent = '⇄ Comparar A/B: exemplo 1, depois o 2';
  };
  if (quiz) {
    const ouvirQuiz = () => playExemploAula(quiz.exemplo);
    document.getElementById('quiz-ouvir').onclick = ouvirQuiz;
    document.getElementById('quiz-repetir').onclick = ouvirQuiz;
    app.querySelectorAll('[data-quiz]').forEach(b => b.onclick = () => {
      const escolhida = b.dataset.quiz;
      const hit = escolhida === quiz.certa;
      app.querySelectorAll('[data-quiz]').forEach(x => {
        x.disabled = true;
        if (x.dataset.quiz === quiz.certa) x.classList.add(x === b ? 'correct' : 'reveal');
        else if (x === b) x.classList.add('wrong');
      });
      document.getElementById('quiz-feedback').innerHTML =
        `<div class="feedback ${hit ? 'good' : 'bad'}">
          <strong>${hit ? '✓ Reconheceu.' : '✗ Ainda não — e o motivo importa mais que o erro.'}</strong>
          <p style="margin-top:6px">${esc(quiz.explica(escolhida))}</p>
          <div class="row" style="margin-top:12px">
            <button class="btn ghost small-btn" id="quiz-ouvir-2">↻ Ouvir outro exemplo</button>
          </div>
        </div>`;
      document.getElementById('quiz-ouvir-2').onclick = () =>
        playExemploAula(aula.exemplos[aula.exemplos.length - 1]);
      if (hit && !ST.aulaConcluida(aula.id)) { /* concluir continua escolha do aluno */ }
    });
  }
  document.getElementById('aula-concluir').onclick = () => {
    ST.marcarAula(aula.id, !done);
    toast(done ? 'Aula desmarcada.' : 'Aula concluída.');
    render();
  };
  const exBtn = document.getElementById('aula-exercicio');
  if (exBtn) exBtn.onclick = () => {
    if (!done) ST.marcarAula(aula.id, true);
    goExercise(aula.exercicio.type, aula.exercicio.params || {});
  };
  const ant = document.getElementById('aula-anterior');
  if (ant) ant.onclick = () => go('aula', { cursoId: curso.id, aulaId: anterior.id });
  const prox = document.getElementById('aula-proxima');
  if (prox) prox.onclick = () => go('aula', { cursoId: curso.id, aulaId: proxima.id });
  const fim = document.getElementById('aula-fim');
  if (fim) fim.onclick = () => go('curso-didatico', { cursoId: curso.id });
}

// ---------- PROGRESSO ----------

// Gráfico honesto: só desenha o que o log de respostas realmente tem.
function graficoEvolucao(s) {
  const log = (s.respostasLog || []).map(r => ({ date: r.d, degree: r.grau, correct: r.ok }));
  const ev = PR.evolucaoPorGrau({ ...s, respostas: log });
  if (ev.fonte !== 'historico' || log.length < 8) {
    return `<div class="empty-state"><h3>Ainda sem histórico suficiente</h3>
      <p>Treina alguns dias e a curva de acertos por grau aparece aqui — com dados reais, sem enfeite.
      ${log.length ? `Já há ${log.length} respostas registradas.` : ''}</p></div>`;
  }
  const porDia = {};
  for (const r of log) { (porDia[r.date] ||= { seen: 0, correct: 0 }); porDia[r.date].seen++; if (r.correct) porDia[r.date].correct++; }
  const dias = Object.keys(porDia).sort().slice(-14);
  const W = 320, H = 110, pad = 24;
  const pts = dias.map((d, i) => {
    const x = pad + (dias.length === 1 ? (W - 2 * pad) / 2 : i * (W - 2 * pad) / (dias.length - 1));
    const taxa = porDia[d].correct / porDia[d].seen;
    return [x, H - pad - taxa * (H - 2 * pad), d, Math.round(taxa * 100), porDia[d].seen];
  });
  const linha = pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img"
      aria-label="Acertos por dia nos últimos ${dias.length} dias de treino">
      <line x1="${pad}" y1="${H - pad}" x2="${W - pad}" y2="${H - pad}" stroke="rgba(255,255,255,.18)"/>
      <line x1="${pad}" y1="${pad}" x2="${W - pad}" y2="${pad}" stroke="rgba(255,255,255,.08)" stroke-dasharray="3 4"/>
      <polyline points="${linha}" fill="none" stroke="#ff7a1a" stroke-width="2.5" stroke-linejoin="round"/>
      ${pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="#c9ccd1"><title>${p[2]}: ${p[3]}% em ${p[4]} respostas</title></circle>`).join('')}
    </svg>
    <p class="tiny">% de acertos por dia (últimos ${dias.length} dias com treino, ${log.length} respostas no total).
    Dia com poucas respostas balança mais — olha a tendência, não um ponto só.</p>
    <div class="bars" style="margin-top:12px">
      ${[1,2,3,4,5,6,7].map(n => { const g = ev.graus[n]; return `<div class="bar-row">
        <span class="roman">${T.degreeInfo(n).roman}</span>
        <div class="bar-track"><div class="bar-fill ${g.taxa != null && g.taxa < 0.6 ? 'low' : ''}" style="width:${g.taxa != null ? Math.round(g.taxa * 100) : 0}%"></div></div>
        <span class="small">${g.seen ? Math.round(g.taxa * 100) + '% · ' + g.seen : 'novo'}</span></div>`; }).join('')}
    </div>`;
}

function viewProgresso() {
  const s = ST.S(), overall = ST.overallRate(), conf = ST.topConfusion();
  const weak = ST.weakest(), strong = ST.strongest();
  const todas = TODOS_CURSOS().flatMap(c => aulasDe(c).map(a => a.id));
  const p = ST.progressoAulas(todas);
  const ranking = ST.degreeRanking().sort((a, b) => a.n - b.n);
  const prox = proximaAula();
  app.innerHTML = `<div class="view">${header('progresso')}
    <h1>Progresso</h1>
    <p style="margin:8px 0 18px">Onde teu ouvido está, o que ele confunde e qual é o próximo passo.
    Sem número bonito sem sentido: só o que muda teu estudo.</p>
    <div class="grid cols2">
      <div class="card stat-card"><div class="stat-label">Aulas concluídas</div>
        <div class="stat-num">${p.done}<span class="small">/${p.total}</span></div>
        <div class="progress" style="margin-top:10px"><div style="width:${p.pct}%"></div></div></div>
      <div class="card stat-card teal"><div class="stat-label">Acertos nos exercícios</div>
        <div class="stat-num">${overall ? overall.pct + '%' : '—'}</div>
        <p class="small">${overall ? `${overall.correct} de ${overall.seen} respostas` : 'Sem respostas ainda.'}</p></div>
      <div class="card stat-card ambar"><div class="stat-label">Tempo de treino</div>
        <div class="stat-num">${fmtMin(s.totalSeconds)}</div>
        <p class="small">Sequência: ${ST.streakDays()} dia${ST.streakDays() === 1 ? '' : 's'} · hoje ${fmtMin(ST.todaySeconds())}</p></div>
      <div class="card stat-card teal"><div class="stat-label">Grau forte × fraco</div>
        <div class="stat-num">${strong ? T.degreeInfo(strong.n).roman : '—'} <span class="small">×</span> ${weak ? T.degreeInfo(weak.n).roman : '—'}</div>
        <p class="small">${weak ? `O ${T.degreeInfo(weak.n).roman} pede revisão guiada.` : 'Treina um pouco pra mapear.'}</p></div>
    </div>
    ${conf ? `<div class="feedback bad" style="margin-top:18px">
      <h3>Tua confusão principal: ${T.degreeInfo(conf.a).roman} × ${T.degreeInfo(conf.b).roman}</h3>
      <p style="margin-top:6px">Tu trocou esses dois ${conf.count} vezes. Eles se confundem porque
      ${T.degreeInfo(conf.a).fn === T.degreeInfo(conf.b).fn
        ? 'têm a mesma função (' + T.FUNCTIONS[T.degreeInfo(conf.a).fn].name.toLowerCase() + ')'
        : 'vivem colados nas progressões'}.
      A aula certa separa exatamente esse par, e a comparação direta fixa a diferença.</p>
      <div class="row" style="margin-top:14px">
        <button class="btn primary small-btn" id="prog-conf-aula">Revisar a aula do par</button>
        <button class="btn ghost small-btn" id="prog-conf-treino">Comparar os dois agora</button>
      </div></div>` : ''}
    ${prox ? `<button class="menu-item" id="prog-proxima" style="margin-top:18px;--accent:#ff7a1a">
      <div class="ico">▶</div>
      <div style="flex:1"><h3>Próxima aula: ${esc(prox.aula.titulo)}</h3>
      <p>${esc(prox.curso.titulo)} — ${esc(prox.aula.objetivo)}</p></div>
      <span class="arrow">›</span></button>` : ''}
    <h2>Reconhecimento por grau</h2>
    <div class="card"><div class="bars">
      ${ranking.map(d => `<div class="bar-row">
        <span class="roman">${T.degreeInfo(d.n).roman}</span>
        <div class="bar-track"><div class="bar-fill ${d.rate < 0.6 ? 'low' : ''}" style="width:${d.seen ? Math.round(d.rate * 100) : 0}%"></div></div>
        <span class="small">${d.seen ? Math.round(d.rate * 100) + '%' : 'novo'}</span></div>`).join('')}
    </div></div>
    <h2>Evolução</h2>
    <div class="card">${graficoEvolucao(s)}</div>
    <h2>Cursos</h2>
    <div class="grid">${CU.CURSOS.map(cursoCard).join('')}</div>
    <h2>Histórico</h2>
    <div class="card">${s.sessions.length ? s.sessions.slice(0, 8).map(x => `
      <div class="switch-row"><div><strong>${esc(x.type)}</strong>
      <div class="tiny">${new Date(x.date).toLocaleDateString('pt-BR')} · ${fmtMin(x.seconds)}${x.total ? ` · ${x.correct}/${x.total} acertos` : ''}</div></div>
      <span class="teal">♫</span></div>`).join('')
      : '<p>Nenhuma sessão ainda. Começa pela próxima aula acima.</p>'}</div>
    <div class="grid cols2" style="margin-top:18px">
      <button class="menu-item" id="prog-perfil" style="--accent:#c9ccd1">
        <div class="ico">◎</div><div><h3>${s.profile ? 'Teu perfil do ouvido' : 'Teste de nível'}</h3>
        <p>${s.profile ? `${esc(s.profile.level)} · ${s.profile.overall}% — ver análise ou refazer.` : '18 perguntas pra mapear teu ouvido.'}</p></div>
        <span class="arrow">›</span></button>
      <button class="menu-item" id="prog-stats" style="--accent:#ffb020">
        <div class="ico">↗</div><div><h3>Estatísticas detalhadas</h3>
        <p>Por grau, tonalidade, tipo de exercício e confusões.</p></div>
        <span class="arrow">›</span></button>
    </div>
  </div>`;
  bindHeader();
  app.querySelectorAll('[data-curso]').forEach(b =>
    b.onclick = () => go('curso-didatico', { cursoId: b.dataset.curso }));
  const pa = document.getElementById('prog-proxima');
  if (pa && prox) pa.onclick = () => go('aula', { cursoId: prox.curso.id, aulaId: prox.aula.id });
  const ca = document.getElementById('prog-conf-aula');
  if (ca && conf) ca.onclick = () => { const r = aulaParaConfusao(conf.a, conf.b);
    go('aula', { cursoId: r.cursoId, aulaId: r.aulaId }); };
  const ct = document.getElementById('prog-conf-treino');
  if (ct && conf) ct.onclick = () => go('exercicio', { type: 'confusion', a: conf.a, b: conf.b });
  document.getElementById('prog-perfil').onclick = () => go(s.profile ? 'perfil' : 'diagnostico');
  document.getElementById('prog-stats').onclick = () => go('estatisticas');
}

// ---------- BIBLIOTECA DE MÚSICAS: ouve e fala os graus ----------
const semAcento = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
function viewMusicas() {
  let estilo = route.params.estilo || 'Todos';
  let dificuldade = route.params.dificuldade || 0;
  let busca = '';
  app.innerHTML = `<div class="view">${header('biblioteca de músicas')}
    <h1>Músicas reais: quais são os graus?</h1>
    <p style="margin:8px 0 6px">Escolhe uma música, ouve a <strong>gravação de verdade</strong>
    (YouTube ou áudio do teu aparelho) e vai falando os graus conforme o acorde troca —
    eu digo na hora se tá certo ou errado. Sem gravação à mão, o modo “Só a harmonia” toca a progressão sintetizada.</p>
    <p class="tiny" style="margin-bottom:16px">${MU.MUSICAS.length} músicas · referência é a progressão principal
    simplificada de cada uma (arranjo ao vivo pode variar).</p>
    <input type="text" id="mus-busca" placeholder="Buscar música ou artista…" aria-label="Buscar música ou artista">
    <div class="row" style="margin-top:14px" id="mus-estilos">
      ${['Todos', ...MU.ESTILOS_MUSICAS].map(e =>
        `<button class="chip ${e === estilo ? 'on' : ''}" data-estilo="${esc(e)}">${esc(e)}</button>`).join('')}
    </div>
    <div class="row" style="margin-top:10px" id="mus-difs">
      ${[[0,'Todas as dificuldades'],[1,'1 · I–IV–V'],[2,'2 · com vi/ii'],[3,'3 · sétimas e além']].map(([d, label]) =>
        `<button class="chip ${d === dificuldade ? 'on' : ''}" data-dif="${d}">${label}</button>`).join('')}
    </div>
    <button class="btn primary block" id="mus-aleatoria" style="margin-top:16px">▶ Música aleatória do filtro</button>
    <p class="small" id="mus-contagem" style="margin:16px 0 10px"></p>
    <div class="grid" id="mus-lista"></div>
  </div>`;
  bindHeader();
  const filtradas = () => MU.MUSICAS.filter(m =>
    (estilo === 'Todos' || m.estilo === estilo) &&
    (!dificuldade || m.dificuldade === dificuldade) &&
    (!busca || semAcento(m.titulo + ' ' + m.artista).includes(semAcento(busca))));
  const renderLista = () => {
    const lista = filtradas();
    document.getElementById('mus-contagem').textContent =
      `${lista.length} música${lista.length === 1 ? '' : 's'} no filtro`;
    document.getElementById('mus-lista').innerHTML = lista.slice(0, 60).map(m => {
      const prog = ST.progressoMusica(m.id);
      return `<button class="menu-item" data-musica="${m.id}" style="--accent:#ff7a1a">
        <div class="ico">♪</div>
        <div style="flex:1"><h3>${esc(m.titulo)}</h3>
        <p>${esc(m.artista)} · ${esc(m.estilo)}</p>
        <p class="tiny" style="margin-top:5px">dificuldade ${m.dificuldade} · ${m.graus.length} acordes${prog ? ` · melhor: ${prog.melhor}/${prog.total}` : ''}</p></div>
        <span class="arrow">›</span></button>`;
    }).join('') + (lista.length > 60
      ? `<p class="small">Mostrando 60 de ${lista.length}. Busca ou filtra pra achar as outras.</p>` : '')
      + (!lista.length ? '<p>Nenhuma música nesse filtro. Limpa a busca ou troca o estilo.</p>' : '');
    app.querySelectorAll('[data-musica]').forEach(b => b.onclick = () =>
      go('musica-jogo', { musicaId: b.dataset.musica }));
  };
  document.getElementById('mus-busca').oninput = e => { busca = e.target.value; renderLista(); };
  app.querySelectorAll('[data-estilo]').forEach(b => b.onclick = () => {
    estilo = b.dataset.estilo;
    app.querySelectorAll('[data-estilo]').forEach(x => x.classList.toggle('on', x === b));
    renderLista();
  });
  app.querySelectorAll('[data-dif]').forEach(b => b.onclick = () => {
    dificuldade = Number(b.dataset.dif);
    app.querySelectorAll('[data-dif]').forEach(x => x.classList.toggle('on', x === b));
    renderLista();
  });
  document.getElementById('mus-aleatoria').onclick = () => {
    const lista = filtradas();
    if (lista.length) go('musica-jogo', { musicaId: T.rand(lista).id });
  };
  renderLista();
}
let ytApiPromise = null;
function carregarYoutubeApi() {
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;
  ytApiPromise = new Promise((resolve, reject) => {
    const antes = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { if (antes) antes(); resolve(window.YT); };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = () => { ytApiPromise = null; reject(new Error('sem rede')); };
    document.head.appendChild(s);
    setTimeout(() => { if (!(window.YT && window.YT.Player)) { ytApiPromise = null; reject(new Error('timeout')); } }, 12000);
  });
  return ytApiPromise;
}
function viewMusicaJogo() {
  const musica = MU.musicaById(route.params.musicaId) || MU.MUSICAS[0];
  const romans = musica.menor ? T.MINOR_DEGREES.map(d => d.roman) : T.DEGREES.map(d => d.roman);
  const keyNome = musica.menor
    ? (T.MINOR_KEYS.find(k => k.id === musica.tonalidade) || {}).name
    : T.keyById(musica.tonalidade).name;
  const caminho = () => musica.graus.map(g => romans[g - 1]).join(' – ');
  sessionStart = Date.now();
  let fonte = 'real';           // 'real' (gravação) | 'harmonia' (sintetizado)
  let modoResposta = 'grau';    // 'grau' | 'funcao'
  let revelado = false;
  const juiz = MR.criarJuiz(musica.graus, { menor: !!musica.menor });
  let ytPlayer = null, arquivoUrl = null;
  const trechoRef = musica.trecho || MU.trechoFor(musica.id);
  const videoIdSalvo = () => ST.youtubeLink(musica.id) || MU.youtubeIdFor(musica.id);

  app.innerHTML = `<div class="view">${header('músicas reais')}
    <button class="btn ghost small-btn" id="mus-voltar">‹ Biblioteca</button>
    <h1 style="margin-top:16px">${esc(musica.titulo)}</h1>
    <p class="small">${esc(musica.artista)} · ${esc(musica.estilo)} · tonalidade típica ${esc(keyNome || musica.tonalidade)}
      · dificuldade ${musica.dificuldade}</p>
    <p style="margin-top:10px">Ouve a <strong>música de verdade</strong> e vai tocando no grau (ou na função)
    conforme o acorde troca. Eu falo na hora se tá certo ou errado.</p>
    <p class="tiny" style="margin-top:6px">Como funciona: o app <strong>sabe a progressão principal
    esperada</strong> desta música (${musica.graus.length} acordes em ciclo, da biblioteca) e compara
    com os graus que tu toca. Ele <strong>não analisa o áudio do vídeo</strong> em tempo real.
    Arranjo ao vivo pode variar — o treino é reconhecer a função que está soando.</p>
    <div class="row" style="margin-top:16px" role="tablist" aria-label="Fonte do áudio">
      <button class="chip on" id="fonte-real">▶ Música real</button>
      <button class="chip" id="fonte-harmonia">Só a harmonia</button>
    </div>

    <div class="card" id="painel-real" style="margin-top:14px">
      <div id="yt-box" style="aspect-ratio:16/9;background:#000;border-radius:14px;overflow:hidden;display:grid;place-items:center">
        <p class="small" id="yt-aviso" style="padding:18px;text-align:center"></p>
      </div>
      <div class="row" style="margin-top:12px;justify-content:center">
        ${trechoRef ? `<button class="btn ghost small-btn" id="yt-trecho">↪ ${esc(trechoRef.rotulo || 'Trecho da progressão')}</button>` : ''}
        <button class="btn ghost small-btn" id="yt-menos10">−10s</button>
        <button class="btn primary small-btn" id="yt-playpause">▶ Tocar</button>
        <button class="btn ghost small-btn" id="yt-mais10">+10s</button>
      </div>
      <div class="row" style="margin-top:14px">
        <a class="btn ghost small-btn" id="yt-buscar" target="_blank" rel="noopener"
           href="${esc(MR.buscaYoutubeUrl(musica.titulo, musica.artista))}">Buscar no YouTube</a>
        <label class="btn ghost small-btn" for="mus-arquivo">Áudio do meu aparelho</label>
        <input type="file" id="mus-arquivo" accept="audio/*" style="display:none">
      </div>
      <audio id="mus-audio" controls style="width:100%;margin-top:12px;display:none"></audio>
      <p class="tiny" style="margin-top:8px">Arquivo do aparelho toca aqui dentro, sem enviar pra lugar nenhum.</p>
      <label class="field" for="yt-link">Colar link do YouTube desta música</label>
      <div class="row">
        <input type="url" id="yt-link" placeholder="https://youtube.com/watch?v=…" style="flex:1;min-width:180px">
        <button class="btn ghost small-btn" id="yt-salvar">Usar este vídeo</button>
      </div>
    </div>

    <div class="card" id="painel-harmonia" style="margin-top:14px;display:none">
      <div class="center">
        <button class="play-orb" id="mus-play" aria-label="Ouvir só a harmonia">▶</button>
        <p class="tiny">progressão sintetizada no timbre do estilo · pode repetir</p>
      </div>
    </div>

    <div class="card" style="margin-top:14px">
      <div class="row" style="justify-content:space-between;align-items:center">
        <strong id="mus-placar" aria-live="polite">Placar: 0 certos · 0 erros · volta 1</strong>
        <div class="row">
          <button class="chip on" id="modo-grau">Responder graus</button>
          <button class="chip" id="modo-funcao">Responder funções</button>
        </div>
      </div>
      <div class="seq" id="mus-slots" style="margin-top:14px">
        ${musica.graus.map((_, i) => `<div class="slot" data-slot="${i}">?<small>acorde ${i + 1}</small></div>`).join('')}
      </div>
      <div class="answers" id="mus-respostas"></div>
      <div id="mus-feedback" aria-live="polite"></div>
      <div class="row" style="margin-top:16px">
        <button class="btn ghost small-btn" id="mus-reiniciar">↻ Reiniciar tentativa</button>
        <button class="btn ghost small-btn" id="mus-revelar">Revelar sequência</button>
        <button class="btn primary small-btn" id="mus-proxima">Próxima música →</button>
      </div>
    </div>
  </div>`;
  bindHeader();
  const $ = id => document.getElementById(id);

  const renderRespostas = () => {
    $('mus-respostas').innerHTML = modoResposta === 'grau'
      ? romans.map((r, i) => `<button class="answer" data-resposta="${i + 1}">
          <span class="big">${r}</span>
          <span class="sub">${MR.FUNCOES[MR.funcaoDoGrau(i + 1, !!musica.menor)].nome}</span></button>`).join('')
      : ['T', 'S', 'D'].map(f => `<button class="answer" data-resposta="${f}">
          <span class="big">${f}</span>
          <span class="sub">${MR.FUNCOES[f].nome} · ${MR.FUNCOES[f].sensacao}</span></button>`).join('');
    app.querySelectorAll('#mus-respostas .answer').forEach(b =>
      b.onclick = () => responder(modoResposta === 'grau' ? Number(b.dataset.resposta) : b.dataset.resposta, b));
  };
  const atualizarPlacar = () => {
    $('mus-placar').textContent =
      `Placar: ${juiz.acertos} certos · ${juiz.erros} erros · volta ${juiz.voltas + 1}`;
    musica.graus.forEach((g, i) => {
      const slot = app.querySelector(`[data-slot="${i}"]`);
      if (revelado) { slot.innerHTML = `${romans[g - 1]}<small>${MR.funcaoDoGrau(g, !!musica.menor)}</small>`; return; }
      const feito = i < juiz.pos || juiz.voltas > 0;
      slot.innerHTML = feito ? `${romans[g - 1]}<small>✓</small>` : `?<small>acorde ${i + 1}</small>`;
      slot.classList.toggle('filled', feito);
      slot.style.borderColor = i === juiz.pos ? 'var(--orange)' : '';
    });
  };
  const explicar = (esperado) => {
    const info = musica.menor ? T.MINOR_DEGREES[esperado - 1] : T.degreeInfo(esperado);
    const fn = MR.funcaoDoGrau(esperado, !!musica.menor);
    return `${romans[esperado - 1]} (${info.name}, função ${MR.FUNCOES[fn].nome.toLowerCase()} — ${MR.FUNCOES[fn].sensacao}). ${info.feel}`;
  };
  const responder = (resposta, btn) => {
    const r = juiz.responder(resposta, modoResposta);
    if (r.tipo === 'repeticao') {
      $('mus-feedback').innerHTML = `<div class="feedback"><strong>Esse ainda é o acorde anterior.</strong>
        <p style="margin-top:6px">Espera a troca: o próximo da progressão é outro grau. Ouve o baixo mudar.</p></div>`;
      return;
    }
    const hit = r.tipo === 'acerto';
    buzz(hit);
    if (btn) { btn.classList.add(hit ? 'correct' : 'wrong');
      setTimeout(() => btn.classList.remove('correct', 'wrong'), 650); }
    if (!musica.menor && modoResposta === 'grau')
      ST.recordAnswer({ degree: r.esperado, answered: resposta, correct: hit, type: 'musicas-reais' });
    $('mus-feedback').innerHTML = `<div class="feedback ${hit ? 'good' : 'bad'}">
      <strong>${hit ? '✓ Certo.' : '✗ Errado.'}</strong>
      <p style="margin-top:6px">${hit ? esc(explicar(r.esperado))
        : `Era ${esc(explicar(r.esperado))}`}</p>
      ${r.voltaCompleta ? `<p style="margin-top:6px"><strong>Volta completa do ciclo (${caminho()}).</strong>
        A progressão recomeça — continua acompanhando a música.</p>` : ''}</div>`;
    if (r.voltaCompleta) {
      ST.registrarMusicaReal(musica.id, juiz.acertos);
      ST.recordSession({ type: `Música real: ${musica.titulo}`,
        seconds: Math.max(5, Math.round((Date.now() - sessionStart) / 1000)),
        correct: juiz.acertos, total: juiz.acertos + juiz.erros });
      sessionStart = Date.now();
    }
    atualizarPlacar();
  };

  // --- fonte: música real (YouTube) ---
  const montarYoutube = async videoId => {
    if (!videoId) {
      if ($('yt-aviso')) $('yt-aviso').textContent = 'Ainda não tenho o vídeo desta música salvo. Busca no YouTube, copia o link e cola aqui embaixo — fica guardado pra próxima vez. Ou toca um áudio do teu aparelho.';
      return;
    }
    if ($('yt-aviso')) $('yt-aviso').textContent = 'Carregando o player do YouTube…';
    try {
      const YT = await carregarYoutubeApi();
      if (!$('yt-box')) return; // trocou de tela
      $('yt-box').innerHTML = '<div id="yt-player"></div>';
      ytPlayer = new YT.Player('yt-player', {
        videoId, width: '100%', height: '100%',
        playerVars: { rel: 0, playsinline: 1,
          ...(trechoRef && trechoRef.inicio ? { start: trechoRef.inicio } : {}),
          ...(trechoRef && trechoRef.fim ? { end: trechoRef.fim } : {}) },
        events: { onError: () => {
          const box = $('yt-box');
          if (box) box.innerHTML = `<p class="small" style="padding:18px;text-align:center">
            Este vídeo não permite tocar dentro do app. Busca outra versão no YouTube e cola o link aqui embaixo.</p>`;
        } },
      });
    } catch (_) {
      const box = $('yt-box');
      if (box) box.innerHTML = `<p class="small" style="padding:18px;text-align:center">
        Sem conexão com o YouTube agora. Usa um áudio do teu aparelho ou o modo “Só a harmonia”, que funciona offline.</p>`;
    }
  };
  const ytCall = (fn, arg) => { try { if (ytPlayer && ytPlayer[fn]) ytPlayer[fn](arg); } catch (_) {} };
  $('yt-playpause').onclick = () => {
    if (!ytPlayer) {
      if (!videoIdSalvo()) { toast('Sem vídeo ainda: busca no YouTube e cola o link aqui embaixo, ou toca um áudio do teu aparelho.'); return; }
      montarYoutube(videoIdSalvo()); return;
    }
    let estado = null;
    try { estado = ytPlayer.getPlayerState(); } catch (_) {}
    if (estado === 1) { ytCall('pauseVideo'); $('yt-playpause').textContent = '▶ Tocar'; }
    else { ytCall('playVideo'); $('yt-playpause').textContent = '⏸ Pausar'; }
  };
  const btnTrecho = $('yt-trecho');
  if (btnTrecho) btnTrecho.onclick = () => {
    const audio = $('mus-audio');
    if (!ytPlayer && !(audio && audio.src)) {
      toast('Sem vídeo/áudio ainda: cola o link aqui embaixo pra pular direto pro trecho.');
      return;
    }
    try { ytPlayer.seekTo(trechoRef.inicio || 0, true); ytPlayer.playVideo(); } catch (_) {}
    if (audio && audio.src) { audio.currentTime = trechoRef.inicio || 0; audio.play().catch(() => {}); }
    juiz.reiniciar(); revelado = false; atualizarPlacar();
  };
  const pular10 = delta => () => {
    const audio = $('mus-audio');
    if (audio && audio.src) { audio.currentTime = Math.max(0, audio.currentTime + delta); return; }
    if (!ytPlayer) { toast('Nada tocando ainda: cola o link do vídeo ou escolhe um áudio do teu aparelho.'); return; }
    try { ytPlayer.seekTo(Math.max(0, ytPlayer.getCurrentTime() + delta), true); } catch (_) {}
  };
  $('yt-menos10').onclick = pular10(-10);
  $('yt-mais10').onclick = pular10(10);
  $('yt-salvar').onclick = () => {
    const id = MR.extrairYoutubeId($('yt-link').value);
    if (!id) { toast('Link não reconhecido. Cola o link completo do vídeo.'); return; }
    ST.salvarYoutubeLink(musica.id, id);
    toast('Vídeo salvo pra esta música.');
    montarYoutube(id);
  };
  $('mus-arquivo').onchange = e => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (arquivoUrl) URL.revokeObjectURL(arquivoUrl);
    arquivoUrl = URL.createObjectURL(file);
    const audio = $('mus-audio');
    audio.src = arquivoUrl; audio.style.display = 'block';
    ytCall('pauseVideo');
    audio.play().catch(() => {});
    toast('Tocando teu arquivo. Vai falando os graus conforme troca o acorde.');
  };

  // --- fonte: só a harmonia (sintetizado, offline) ---
  const tocarHarmonia = () => {
    A.ensureCtx(); stopAudio();
    const chords = musica.menor
      ? musica.graus.map(g => T.minorChord(
          T.MINOR_KEYS.find(k => k.id === musica.tonalidade) || T.MINOR_KEYS[0], g, !!musica.setima))
      : musica.graus.map(g => T.chordFor(T.keyById(musica.tonalidade), g, { seventh: !!musica.setima }));
    currentSeq = A.playSequence(chords, { bpm: musica.bpm || 84, beatsPerChord: 4,
      instrument: musica.instrumento || settings().instrument, bass: true });
    return currentSeq.promise;
  };
  $('mus-play').onclick = () => { $('mus-play').textContent = '♫';
    tocarHarmonia().then(() => { const b = $('mus-play'); if (b) b.textContent = '↻'; }); };

  const trocarFonte = nova => {
    fonte = nova;
    $('fonte-real').classList.toggle('on', fonte === 'real');
    $('fonte-harmonia').classList.toggle('on', fonte === 'harmonia');
    $('painel-real').style.display = fonte === 'real' ? '' : 'none';
    $('painel-harmonia').style.display = fonte === 'harmonia' ? '' : 'none';
    if (fonte === 'harmonia') { ytCall('pauseVideo'); const a = $('mus-audio'); if (a) a.pause(); }
    else stopAudio();
  };
  $('fonte-real').onclick = () => trocarFonte('real');
  $('fonte-harmonia').onclick = () => trocarFonte('harmonia');
  $('modo-grau').onclick = () => { modoResposta = 'grau';
    $('modo-grau').classList.add('on'); $('modo-funcao').classList.remove('on'); renderRespostas(); };
  $('modo-funcao').onclick = () => { modoResposta = 'funcao';
    $('modo-funcao').classList.add('on'); $('modo-grau').classList.remove('on'); renderRespostas(); };
  $('mus-reiniciar').onclick = () => { juiz.reiniciar(); revelado = false;
    $('mus-feedback').innerHTML = ''; atualizarPlacar(); };
  $('mus-revelar').onclick = () => {
    revelado = true;
    $('mus-feedback').innerHTML = `<div class="feedback">
      <strong>Sequência: ${caminho()}</strong>
      <p style="margin-top:6px">Progressão principal simplificada de “${esc(musica.titulo)}”
      em ${esc(keyNome || musica.tonalidade)}: ${musica.graus.map(g =>
        `${romans[g - 1]} (${MR.FUNCOES[MR.funcaoDoGrau(g, !!musica.menor)].nome.toLowerCase()})`).join(' → ')}.
      Agora ouve a música acompanhando cada troca com o dedo no grau certo.</p></div>`;
    atualizarPlacar();
  };
  $('mus-proxima').onclick = () => {
    const pool = MU.MUSICAS.filter(m => m.id !== musica.id && m.estilo === musica.estilo);
    go('musica-jogo', { musicaId: (pool.length ? T.rand(pool) : T.rand(MU.MUSICAS)).id });
  };
  $('mus-voltar').onclick = () => go('musicas');
  renderRespostas();
  atualizarPlacar();
  montarYoutube(videoIdSalvo());
}

// ---------- TREINAR (menu) ----------
const EXERCISES = [
  { type:'compare',      ico:'⇄', title:'Comparação auditiva', desc:'Dois acordes: qual repousa, qual tensiona, qual prepara?' },
  { type:'function',     ico:'ƒ', title:'Funções harmônicas', desc:'Tônica, subdominante ou dominante — pelo sentimento.' },
  { type:'recognition',  ico:'◉', title:'Reconhecimento de graus', desc:'Ouve a progressão escondida e responde grau por grau.' },
  { type:'anticipation', ico:'→', title:'Antecipação', desc:'A sequência para. Qual acorde vem agora?' },
  { type:'application',  ico:'♩', title:'Louvor & pop aplicado', desc:'Progressões reais de louvor e pop, timbres variados.' },
  { type:'interval',     ico:'↕', title:'Intervalos', desc:'Distância entre duas notas, sem precisar do nome delas.' },
  { type:'bass',         ico:'𝄢', title:'Ouvido de baixo', desc:'Segue a fundamental: que grau o baixo tá marcando?' },
  { type:'cadence',      ico:'♬', title:'Cadências', desc:'Perfeita, plagal, enganosa ou meia — como a frase termina?' },
  { type:'secundarias', ico:'♯', title:'Dominantes secundárias e empréstimo', desc:'V/V, V/vi, ♭VII, iv emprestado: o acorde de fora do campo.' },
  { type:'metrica', ico:'▦', title:'Métrica e compasso', desc:'4/4, 3/4, 6/8 ou 2/4 só pelo acento.' },
  { type:'leitura', ico:'♫', title:'Leitura cantada', desc:'Vê os graus e canta sem ouvir antes. Audiation: ouvir por dentro.' },
  { type:'inversoes', ico:'⇄', title:'Inversões', desc:'Estado fundamental, 1ª ou 2ª inversão — o baixo entrega.' },
  { type:'tensoes', ico:'✦', title:'Tensões e extensões', desc:'sus2, sus4, add9, 9, 7M(9), m9, 6 — a cor por cima da tríade.' },
  { type:'modulacao', ico:'↑', title:'Modulação', desc:'O refrão subiu meio tom, um tom ou é pegadinha?' },
  { type:'melodia', ico:'♪', title:'Melodia sobre harmonia', desc:'Que grau é a nota cantando por cima do acorde?' },
  { type:'afinacao', ico:'≋', title:'Afinação fina', desc:'Nota alta, baixa ou no centro — ouvido de quem afina.' },
  { type:'bpm', ico:'◷', title:'Estimar BPM', desc:'Quantos batimentos por minuto tem esse clique?' },
  { type:'eq', ico:'≋', title:'Golden ears: frequências', desc:'Que faixa foi reforçada no ruído? Ouvido de estúdio.' },
  { type:'menor', ico:'◐', title:'Campo menor', desc:'i, III, iv, V, VI, VII: sofrência, hino menor e descida andaluza pelo ouvido.' },
  { type:'absoluto', ico:'◎', title:'Ouvido Absoluto Artificial', desc:'Memória de altura sem referência: nota isolada, qualquer oitava e timbre, nível por nível.' },
  { type:'acordes', ico:'▤', title:'Qualidade de acordes', desc:'Maior, menor, diminuto, aumentado e sétimas — só pela cor.' },
  { type:'escalas', ico:'≣', title:'Escalas e modos', desc:'Maior, menores, dórico, mixolídio e pentatônicas pelo ouvido.' },
  { type:'ritmo', ico:'♩', title:'Ritmo: toca de volta', desc:'Ouve o padrão de batidas e repete no tambor, no tempo.' },
  { type:'dictation', ico:'✎', title:'Ditado melódico cantado', desc:'Ouve a frase e canta de volta nota por nota. O coração da formação auditiva clássica.' },
  { type:'sing', ico:'♪', title:'Canta a fundamental', desc:'Ouve o grau, canta a nota e o app mede tua afinação. Voz e ouvido treinam juntos.' },
  { type:'custom',       ico:'✎', title:'Modo personalizado', desc:'Monta tua progressão, escolhe tonalidade, graus e timbre.' },
  { type:'mic',          ico:'◉', title:'Toca aí que eu digo', desc:'Microfone reconhece a nota e o acorde que tu tocar — e confere o grau pedido.' },
  { type:'ditado-completo', ico:'✎', title:'Ditado melódico completo', desc:'Frase de 4 a 8 notas: monta nota por nota no teclado de graus.' },
  { type:'ritmo-leitura', ico:'♩', title:'Leitura rítmica', desc:'Padrão com figuras e compasso: ouve, lê e bate de volta no tempo.' },
  { type:'ferramentas',  ico:'⚙', title:'Ferramentas do músico', desc:'Metrônomo, afinador, transpositor de cifra, campo harmônico e piano.' },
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
    <button class="menu-item" id="train-ensaio" style="margin-bottom:14px;--accent:#ffb020">
      <div class="ico">${ICONES.escola}</div>
      <div style="flex:1"><h3>Preparação pra ensaio e culto</h3>
      <p>Escolhe a tonalidade do culto: progressões assembleianas, subida de meio tom e tirar música de ouvido passo a passo.</p></div>
      <span class="arrow">›</span></button>
    <button class="menu-item" id="train-progressoes" style="margin-bottom:14px;--accent:#c9ccd1">
      <div class="ico">≣</div>
      <div style="flex:1"><h3>Biblioteca de progressões</h3>
      <p>${EN.PROGRESSOES_BIBLIOTECA.length} progressões nomeadas por estilo: ouve, tenta nomear os graus, revela e treina.</p></div>
      <span class="arrow">›</span></button>
    <button class="menu-item" id="train-musicas" style="margin-bottom:14px;--accent:#ff7a1a">
      <div class="ico">♪</div>
      <div style="flex:1"><h3>Biblioteca de músicas: fala os graus</h3>
      <p>${MU.MUSICAS.length} músicas reais por estilo e dificuldade. Ouve a progressão e responde grau por grau.</p></div>
      <span class="arrow">›</span></button>
    ${(() => {
      const GRUPOS_TREINO = [
        ['Graus e funções', 'O coração: sentir repouso, abertura e tensão',
          ['compare','function','recognition','anticipation','application','bass','cadence','menor']],
        ['Melodia, ritmo e leitura', 'Cantar, ditar e bater no tempo',
          ['interval','melodia','leitura','dictation','ditado-completo','sing','ritmo','ritmo-leitura','metrica','bpm']],
        ['Harmonia avançada', 'Inversões, tensões, secundárias e modulação',
          ['secundarias','inversoes','tensoes','modulacao','acordes','escalas']],
        ['Ouvido fino e ferramentas', 'Afinação, frequências, ouvido absoluto e o teu jeito',
          ['afinacao','eq','absoluto','custom','mic','ferramentas']],
      ];
      const item = (e, i) => `<button class="menu-item" data-ex="${e.type}" style="--accent:${['#ff7a00','#c9ccd1','#ffb020'][i % 3]}">
        <div class="ico">${e.ico}</div>
        <div><h3>${e.title}</h3><p>${e.desc}</p></div><span class="arrow">›</span></button>`;
      return GRUPOS_TREINO.map(([nome, desc, tipos], gi) => {
        const itens = tipos.map(t => EXERCISES.find(e => e.type === t)).filter(Boolean);
        const corpo = `<div class="grid">${itens.map((e, i) => item(e, i)).join('')}</div>`;
        return gi < 2
          ? `<div class="grupo-objetivo"><h2>${nome}</h2><p class="small" style="margin-bottom:12px">${desc}</p>${corpo}</div>`
          : `<details class="ver-tudo"><summary>${nome}</summary>
              <p class="small" style="margin:4px 0 12px">${desc}</p>${corpo}</details>`;
      }).join('');
    })()}
  </div>`;
  bindHeader();
  const cb = document.getElementById('confusion-btn');
  if (cb) cb.onclick = () => go('exercicio', { type:'confusion', a: conf.a, b: conf.b });
  document.getElementById('train-musicas').onclick = () => go('musicas');
  document.getElementById('train-ensaio').onclick = () => go('ensaio');
  document.getElementById('train-progressoes').onclick = () => go('progressoes');
  app.querySelectorAll('[data-ex]').forEach(b => b.onclick = () => {
    if (b.dataset.ex === 'custom') go('personalizado');
    else if (b.dataset.ex === 'sing') go('cantar');
    else if (b.dataset.ex === 'dictation') go('ditado');
    else if (b.dataset.ex === 'absoluto') go('absoluto');
    else if (b.dataset.ex === 'ritmo') go('ritmo');
    else if (b.dataset.ex === 'leitura') go('leitura');
    else if (['mic','ditado-completo','ritmo-leitura','ferramentas'].includes(b.dataset.ex)) go(b.dataset.ex);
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
      voiceLead: opts.inversions ? false : undefined,
    });
    return currentSeq.promise;
  };
}
const SOLFEGE = { 1:'dó', 2:'ré', 3:'mi', 4:'fá', 5:'sol', 6:'lá', 7:'si' };
const degreeAnswers = pool => pool.map(d => ({
  value: d, label: T.degreeInfo(d).roman, sub: `${SOLFEGE[d]} · ${T.degreeInfo(d).name}`,
}));
// Âncora funcional (Benbassat): cadência I–IV–V–I estabelece a casa antes do alvo
function anchoredPlayer(targetDegrees, key, opts = {}) {
  return () => {
    A.ensureCtx(); stopAudio();
    const s = settings();
    const anchor = [1,4,5,1].map(d => T.chordFor(key, d));
    const targets = targetDegrees.map(d => T.chordFor(key, d, { seventh: opts.seventh ?? s.seventh }));
    const bpm = opts.bpm || s.bpm;
    const a = A.playSequence(anchor, { bpm: Math.max(bpm, 84), beatsPerChord: 2,
      instrument: opts.instrument || s.instrument, bass: s.bass });
    return a.promise.then(done => {
      if (!done) return false;
      currentSeq = A.playSequence(targets, { bpm, beatsPerChord: opts.beats || 3,
        instrument: opts.instrument || s.instrument, bass: opts.bass ?? s.bass });
      return currentSeq.promise;
    });
  };
}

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
  acordes: genChordQuality, escalas: genScale, menor: genMinorRecognition,
  inversoes: genInversion, tensoes: genTension, modulacao: genModulation,
  melodia: genMelodyOverHarmony, afinacao: genTuning, bpm: genBpm, eq: genEq,
  metrica: genMeter, secundarias: genSecondary,
};
const EXERCISE_TITLES = Object.fromEntries(EXERCISES.map(e => [e.type, e.title]));
EXERCISE_TITLES['degree-focus'] = 'Reconhecer o grau';
EXERCISE_TITLES['confusion'] = 'Treino focado';
EXERCISE_TITLES['path'] = 'Caminho de ouvido';

// ---------- MOTOR DE SESSÃO ----------
function viewExercise() {
  const type = route.params.type || 'compare';
  const total = 8;
  let idx = 0, score = 0, q = null, answered = false, qStart = 0, multiPos = 0, multiHits = 0, errosSeguidos = 0;
  sessionStart = Date.now();
  const gen = () => {
    if (type === 'degree-focus') return genDegreeFocus(grauValido(route.params.degree));
    if (type === 'confusion') return genConfusion(grauValido(route.params.a), grauValido(route.params.b));
    if (type === 'path') return genPathRecognition(pathById(route.params.pathId) || PATHS[0]);
    return (GENERATORS[type] || genCompare)();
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
    if (correct) { score++; errosSeguidos = 0; } else errosSeguidos++;
    const ms = Date.now() - qStart;
    if (q.record && q.record.degree) {
      ST.recordAnswer({ degree: q.record.degree,
        answered: q.record.answeredFrom ? q.record.answeredFrom(chosenValue)
          : (typeof chosenValue === 'number' ? chosenValue : null),
        correct, ms, keyId: settings().keyId, type });
    } else {
      ST.recordAnswer({ correct, ms, type });
    }
    const grauCerto = q.record && q.record.degree;
    const grauEscolhido = typeof chosenValue === 'number' ? chosenValue : null;
    const extraConfusao = (!correct && grauCerto && grauEscolhido && grauEscolhido !== grauCerto
        && grauEscolhido >= 1 && grauEscolhido <= 7)
      ? `<p style="margin-top:8px">Tu respondeu ${T.degreeInfo(grauEscolhido).roman} e era
         ${T.degreeInfo(grauCerto).roman}. Eles se confundem porque
         ${T.degreeInfo(grauCerto).fn === T.degreeInfo(grauEscolhido).fn
           ? 'têm a mesma função (' + T.FUNCTIONS[T.degreeInfo(grauCerto).fn].name.toLowerCase() + ')'
           : 'vivem colados nas progressões'}.
         Pra diferenciar: ${esc(T.degreeInfo(grauCerto).feel)}
         Já o ${T.degreeInfo(grauEscolhido).roman}: ${esc(T.degreeInfo(grauEscolhido).feel)}</p>` : '';
    const alt = (!correct && grauCerto && grauEscolhido)
      ? PR.explicacaoAlternativa(grauCerto, grauEscolhido, errosSeguidos) : null;
    $('ex-feedback').innerHTML = `<div class="feedback ${correct ? 'good' : 'bad'}" aria-live="polite">
      <strong>${correct ? '✓ Reconheceu — e o porquê é esse:' : '✗ Ainda não. O que aconteceu foi:'}</strong>
      <p style="margin-top:6px">${esc(q.explain(chosenValue))}</p>
      ${extraConfusao}
      ${alt ? `<div style="margin-top:12px;border-top:1px solid rgba(255,255,255,.14);padding-top:12px">
        <strong>${esc(alt.titulo)}</strong>
        <p style="margin-top:6px">${esc(alt.texto)}</p>
        <p class="small" style="margin-top:6px">${esc(alt.dica)}</p>
        <button class="btn ghost small-btn" id="ex-comparar-ab" style="margin-top:10px">Ouvir os dois lado a lado</button>
      </div>` : ''}
      <div class="row" style="margin-top:12px">
        <button class="btn ghost small-btn" id="ex-ouvir-de-novo">↻ Ouvir de novo</button>
        ${grauCerto ? `<button class="btn ghost small-btn" id="ex-revisar-aula">Revisar a aula do ${T.degreeInfo(grauCerto).roman}</button>` : ''}
      </div></div>`;
    const cab = document.getElementById('ex-comparar-ab');
    if (cab && grauCerto && grauEscolhido) cab.onclick = () =>
      seqPlayer([1, grauEscolhido, grauCerto, grauEscolhido, grauCerto], randomKey(), { beats: 3 })();
    const odn = document.getElementById('ex-ouvir-de-novo');
    if (odn) odn.onclick = () => playQ();
    const ra = document.getElementById('ex-revisar-aula');
    if (ra && grauCerto) ra.onclick = () =>
      go('aula', { cursoId: 'graus', aulaId: 'grau-' + grauCerto });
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
        <h2 style="margin-top:6px">${pct >= 85 ? 'Sessão forte. Mantém a revisão espaçada pra fixar.' : pct >= 60 ? 'Tá pegando o sentimento.' : 'É assim que o ouvido aprende — repetindo.'}</h2>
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
      // pelo scheduler de áudio (relógio do AudioContext), não sleep impreciso
      const chords = degrees.map(d => ({ notes:[T.degreeRoot(key, d) - 12], bass:T.degreeRoot(key, d) - 12 }));
      currentSeq = A.playSequence(chords, { bpm: cfg.bpm, beatsPerChord: 2,
        instrument:'bass', bass:false, voiceLead:false });
      await currentSeq.promise;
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
  A.setPlaybackState('none'); A.setNowPlaying(null);
  VOZ.pararVoz();
  const overlay = document.getElementById('rest-overlay');
  if (overlay) overlay.remove();
  if (rerender && route.name === 'imersao') render();
  updateImmChip();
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
  A.setNowPlaying({ title: cfg.rest ? 'HARMONIC · Modo Descanso' : 'HARMONIC · Imersão harmônica',
    artist: 'Percepção harmônica', album: 'HARMONIC' });
  A.setPlaybackState('playing');
  A.setMediaHandlers({
    pause: () => { if (immersion && !immersion.paused) {
      immersion.paused = true; immersion.pausedAt = Date.now(); }
      A.setPlaybackState('paused'); },
    play: () => { if (immersion && immersion.paused) {
        immersion.paused = false;
        if (immersion.pausedAt) { const d = Date.now() - immersion.pausedAt;
          immersion.endsAt += d; immersion.startedAt += d; immersion.pausedAt = null; } }
      A.setPlaybackState('playing'); },
    stop: () => stopImmersion() });
  immersionLoop(cfg);
  updateImmChip();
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
    <h1>Imersão</h1>
    <p style="margin:8px 0 18px">Escuta contínua enquanto tu faz outra coisa: progressões repetidas
    pra acostumar o ouvido com o mapa harmônico. Ela prepara o terreno — quem fixa é a aula e o exercício.</p>
    <div class="row" style="margin-bottom:18px">
      <button class="btn primary" id="imm-quick-10">▶ 10 min · familiarização</button>
      <button class="btn ghost" id="imm-quick-30">▶ 30 min · funções</button>
    </div>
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
      <h3>☾ Modo Descanso</h3>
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
      <button class="btn teal block" id="rest-start" style="margin-top:18px">☾ Iniciar descanso</button>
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
  const quick = (prof, mins) => () => {
    startImmersion({ profile: prof, minutes: mins, rest: false,
      instrument: settings().instrument, rotateInstrument: false, rotateKey: true,
      bass: settings().bass, narration: false, gapSec: 2, bpm: settings().bpm });
    render();
  };
  document.getElementById('imm-quick-10').onclick = quick('familiar', 10);
  document.getElementById('imm-quick-30').onclick = quick('funcoes', 30);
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
      <span class="chip">▤ ${path.instruments.map(i => A.INSTRUMENTS.find(x=>x.id===i).name).join(' · ')}</span>
      <span class="chip">⏱ ${path.bpm} bpm</span>
      <span class="chip">Graus de foco: ${path.focus.map(d => T.degreeInfo(d).roman).join(' ')}</span>
      ${path.seventh ? '<span class="chip teal-on">acordes com sétima</span>' : ''}
      ${path.inversions ? '<span class="chip teal-on">com inversões</span>' : ''}
    </div>
    <button class="btn primary block" id="path-train" style="margin-top:20px">
      ◉ Treinar reconhecimento ${path.name.replace('Ouvido ','do ').replace('do Conservatório','de conservatório')}</button>
    <button class="btn teal block" id="path-immersion" style="margin-top:12px">
      ☾ Imersão de 30 min nesse estilo</button>
    ${path.method ? `<div class="card" style="margin-top:20px;border-color:color-mix(in srgb,var(--accent,#ff7a1a) 45%,transparent)">
      <h3>◐ Método deste caminho</h3>
      <p class="small" style="margin:8px 0"><strong style="color:var(--text)">Base:</strong> ${esc(path.method.basis)}</p>
      <div class="grid" style="gap:8px">
        ${path.method.protocol.map((step, i) => `<p class="small">
          <strong class="orange">${i+1}.</strong> ${esc(step)}</p>`).join('')}
      </div>
      <div class="row" style="margin-top:14px">
        <button class="btn ghost small-btn" id="path-sing">♪ Canta a fundamental</button>
        <button class="btn ghost small-btn" id="path-dictation">✎ Ditado melódico</button>
        <button class="btn ghost small-btn" id="path-course">♫ Curso dos graus</button>
      </div>
    </div>` : ''}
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
  const ps = document.getElementById('path-sing');
  if (ps) ps.onclick = () => go('cantar');
  const pd = document.getElementById('path-dictation');
  if (pd) pd.onclick = () => go('ditado');
  const pc = document.getElementById('path-course');
  if (pc) pc.onclick = () => go('curso');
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
    if (looping) { looping = false; stopAudio();
      $('custom-play').textContent = '▶ Ouvir em loop'; return; }
    if (!degrees.length) return toast('Adiciona pelo menos um acorde.');
    looping = true;
    $('custom-play').textContent = '⏸ Parar o loop';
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
    looping = false;
    const bp = $('custom-play'); if (bp) bp.textContent = '▶ Ouvir em loop';
    app.querySelectorAll('#custom-seq .slot').forEach(el => el.classList.remove('playing'));
  };
  $('custom-stop').onclick = () => { looping = false; stopAudio();
    $('custom-play').textContent = '▶ Ouvir em loop'; };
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
      <p class="tiny" style="margin-top:8px">“Piano real” e “Violão real” usam amostras locais
      geradas por síntese física (modelo de corda e tampo renderizado em arquivo, ~348 KB no total) —
      não são gravações de instrumento nem amostras de terceiros. Carregam sob demanda, funcionam
      offline e, se faltarem, o app toca o timbre sintetizado na hora, sem travar.</p>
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
      <button class="btn primary block" id="set-voz" style="margin-top:10px">Testar voz do Tom</button>
      <p class="tiny" id="set-voz-aviso" style="margin-top:8px" role="status"></p>
    </div>
    <div class="card" style="margin-top:16px">
      <h3>Teus dados e sincronização</h3>
      <p class="small" style="margin:8px 0">Progresso, estatísticas, jornal e videoaulas ficam
      só neste aparelho. <strong>Não há nuvem nem conta</strong>: pra levar pra outro aparelho,
      exporta o código ou o arquivo aqui e importa lá (pode mandar por WhatsApp/e-mail pra ti mesmo).</p>
      <label class="field">Teu código de progresso</label>
      <textarea id="set-codigo" rows="3" readonly aria-label="Código de progresso pra copiar"
        style="width:100%;padding:12px;border-radius:10px;border:1px solid var(--line);background:#0c0c0d;color:var(--muted);font:inherit;font-size:.8rem;word-break:break-all"></textarea>
      <div class="row" style="margin-top:10px">
        <button class="btn primary small-btn" id="set-copiar">Copiar código</button>
        <button class="btn ghost small-btn" id="set-export">Baixar arquivo</button>
        <button class="btn ghost small-btn" id="set-compartilhar">Compartilhar</button>
      </div>
      <label class="field">Importar de outro aparelho</label>
      <textarea id="set-codigo-import" rows="3" placeholder="Cola aqui o código HARMONIC1.… do outro aparelho"
        aria-label="Colar código de progresso pra importar"
        style="width:100%;padding:12px;border-radius:10px;border:1px solid var(--line);background:#0c0c0d;color:var(--text);font:inherit;font-size:.85rem"></textarea>
      <div class="row" style="margin-top:10px">
        <button class="btn teal small-btn" id="set-import-codigo">Importar código</button>
        <button class="btn ghost small-btn" id="set-import">Importar arquivo</button>
        <input type="file" id="set-import-file" accept="application/json,.json,.txt" hidden>
      </div>
      <p class="tiny" id="set-sync-aviso" style="margin-top:10px" role="status"></p>
      <button class="btn ghost" id="set-reset" style="color:var(--bad);margin-top:12px">Apagar meu progresso</button>
    </div>
    <p class="tiny center" style="margin-top:20px">HARMONIC · percepção harmônica pelo sentimento ·
    feito por Fernando Fernandes Santos</p>
  </div>`;
  bindHeader();
  const $ = id => document.getElementById(id);
  $('set-instrument').onchange = e => {
    ST.setSetting('instrument', e.target.value);
    if (e.target.value.endsWith('-real')) A.precarregarSamples();
  };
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
  $('set-voz').onclick = async () => {
    const aviso = $('set-voz-aviso');
    aviso.textContent = 'Procurando a voz do aparelho…';
    const diag = await VOZ.diagnosticoVoz();
    const r = await VOZ.falarTom('Olá, eu sou o Tom, o maestro do Harmonic. Se tu está ouvindo isso, minha voz está funcionando. Vamos ouvir, entender e evoluir.');
    const caminho = r.caminho === 'nativo' ? 'voz nativa do Android'
      : r.caminho === 'web' ? 'voz da WebView' : 'sem voz';
    aviso.textContent = r.falou
      ? `Voz funcionando pelo caminho: ${caminho} — ${r.voz || 'voz padrão do aparelho'}.`
      : `A voz não saiu (caminho: ${caminho}; ${r.motivo}). ${diag.motivo} A legenda das aulas continua funcionando.`;
  };
  const pacoteAtual = () => SN.montarPacote(Object.fromEntries(
    SN.CHAVES_PROGRESSO.map(k => [k, localStorage.getItem(k)])));
  $('set-codigo').value = SN.pacoteParaCodigo(pacoteAtual());
  $('set-copiar').onclick = async () => {
    const codigo = $('set-codigo').value;
    try { await navigator.clipboard.writeText(codigo); toast('Código copiado. Cola no outro aparelho.'); }
    catch (_) { $('set-codigo').select(); toast('Seleciona e copia o código manualmente.'); }
  };
  $('set-export').onclick = () => {
    const blob = new Blob([JSON.stringify(pacoteAtual(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `harmonic-progresso-${new Date().toISOString().slice(0,10)}.json`;
    a.click(); URL.revokeObjectURL(a.href);
    toast('Arquivo baixado. Guarda ou manda pra ti mesmo.');
  };
  $('set-compartilhar').onclick = async () => {
    const codigo = $('set-codigo').value;
    if (navigator.share) {
      try { await navigator.share({ title: 'Meu progresso no HARMONIC', text: codigo }); }
      catch (_) {}
    } else toast('Este aparelho não tem compartilhamento direto — copia o código.');
  };
  const aplicarPacote = pacote => {
    if (!pacote) { $('set-sync-aviso').textContent = 'Código/arquivo inválido ou adulterado — nada foi importado.'; return; }
    const r = SN.resumoPacote(pacote);
    const quando = r.exportadoEm ? new Date(r.exportadoEm).toLocaleString('pt-BR') : 'data desconhecida';
    if (!confirm(`Importar progresso exportado em ${quando}? (${r.aulasConcluidas} aulas concluídas, ${r.sessoes} sessões) Ele substitui o progresso atual deste aparelho.`)) return;
    for (const [k, v] of Object.entries(pacote.dados)) localStorage.setItem(k, v);
    location.reload();
  };
  $('set-import-codigo').onclick = () =>
    aplicarPacote(SN.codigoParaPacote($('set-codigo-import').value));
  $('set-import').onclick = () => $('set-import-file').click();
  $('set-import-file').onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    f.text().then(txt => aplicarPacote(SN.codigoParaPacote(txt)))
      .catch(() => { $('set-sync-aviso').textContent = 'Não consegui ler esse arquivo.'; });
  };
  $('set-reset').onclick = () => {
    if (confirm('Apagar todo o progresso, estatísticas e progressões salvas?')) {
      localStorage.removeItem('harmonic-v1'); location.reload();
    }
  };
}

// ---------- início ----------
A.setVolume(settings().volume);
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
  const degree = grauValido(route.params.degree);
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
          <div class="ico">${done ? '✓' : st.n === 0 ? '♫' : st.n}</div>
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
  const degree = grauValido(route.params.degree);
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
  const degree = grauValido(route.params.degree);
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
        play: anchoredPlayer([target], key) };
    }
    if (stage === 2) {
      const key = randomKey();
      const pool = [...new Set([1, degree, confuse])];
      const target = Math.random() < 0.5 ? degree : T.rand(pool.filter(d=>d!==degree));
      return { key, target, pool,
        prompt:`Qual grau é esse? (${pool.map(d=>T.degreeInfo(d).roman).join(' · ')})`,
        sub:`Cadência estabelece a casa, depois o acorde em ${key.name}.`,
        play: anchoredPlayer([target], key) };
    }
    if (stage === 3) {
      const key = randomKey();
      const target = Math.random() < 0.45 ? degree : T.rand(learnedPool);
      return { key, target, pool: learnedPool,
        prompt:'Qual grau é esse?',
        sub:`Entre os graus já estudados, em ${key.name}. Cadência de referência primeiro.`,
        play: anchoredPlayer([target], key) };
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
    buzz(correct);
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
    c.lastTrained = new Date().toISOString();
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
        <h2 style="margin-top:6px">${masteredNow ? `Grau ${info.roman} dominado! ★`
          : passed ? `Fase ${stage} vencida. ✓`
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

// ---------- TESTE DE NÍVEL + PERFIL DO OUVIDO ----------
const SKILL_NAMES = {
  graus: 'Reconhecimento de graus', funcoes: 'Funções (repouso/tensão)',
  progressoes: 'Progressões completas', intervalos: 'Intervalos',
  baixo: 'Ouvido de baixo', cadencias: 'Cadências', antecipacao: 'Antecipação',
};
const LEVELS = [
  { min: 85, name: 'Ouvido Completo', desc: 'Reconhece função em qualquer contexto. O trabalho agora é refinamento: inversões, sétimas e velocidade.' },
  { min: 68, name: 'Avançado', desc: 'O mapa harmônico tá na cabeça. Falta consistência nos graus de cor e em tonalidades menos familiares.' },
  { min: 50, name: 'Intermediário', desc: 'Sente repouso e tensão e já nomeia os graus principais. O próximo salto é separar os graus que se confundem.' },
  { min: 32, name: 'Em desenvolvimento', desc: 'O sentimento já aparece — falta transformar sensação em reconhecimento confiável, grau a grau.' },
  { min: 0,  name: 'Iniciante', desc: 'Ponto de partida perfeito pro curso: primeiro casa e tensão (I e V), depois o resto, um contraste de cada vez.' },
];
const levelFor = pct => LEVELS.find(l => pct >= l.min);

function diagnosticPlan() {
  // 18 perguntas: habilidade + gerador, do fácil ao difícil
  const basicDegree = focus => () => {
    const key = Math.random() < 0.5 ? curKey() : randomKey();
    const target = Math.random() < 0.65 ? focus : 1;
    return { prompt:`É o ${T.degreeInfo(focus).roman} ou é a casa?`,
      sub:`Casa de referência primeiro, depois o acorde em ${key.name}.`,
      play: anchoredPlayer([target], key),
      answers: degreeAnswers([1, focus]), correct:[target],
      explain: () => `Era o ${T.degreeInfo(target).roman}. ${T.degreeInfo(target).feel}`,
      record:{ degree: target } };
  };
  return [
    { skill:'graus', gen: basicDegree(5) },
    { skill:'graus', gen: basicDegree(4) },
    { skill:'graus', gen: basicDegree(6) },
    { skill:'funcoes', gen: genFunction },
    { skill:'funcoes', gen: genFunction },
    { skill:'funcoes', gen: genCompare },
    { skill:'progressoes', gen: () => genRecognition() },
    { skill:'progressoes', gen: () => genRecognition('louvor') },
    { skill:'intervalos', gen: genInterval },
    { skill:'intervalos', gen: genInterval },
    { skill:'intervalos', gen: genInterval },
    { skill:'baixo', gen: genBass },
    { skill:'baixo', gen: genBass },
    { skill:'cadencias', gen: genCadence },
    { skill:'cadencias', gen: genCadence },
    { skill:'antecipacao', gen: genAnticipation },
    { skill:'antecipacao', gen: genAnticipation },
    { skill:'graus', gen: () => genDegreeFocus(T.rand([2,3,7])) },
  ];
}

function viewDiagnostic() {
  // passo 1: objetivo
  if (!route.params.goal) {
    const goals = [
      { id:'gospel', ico:'♬', name:'Tocar na igreja — assembleiano raiz', desc:'Harpa, hino e corinho: reconhecer I–IV–V e acompanhar sem cifra.' },
      { id:'forro', ico:'♩', name:'Forró e música popular', desc:'Troca rápida de acorde, ouvido de roda.' },
      { id:'conservatorio', ico:'♫', name:'Formação / conservatório', desc:'Ditado harmônico, cadências e rigor.' },
      { id:'completo', ico:'◎', name:'Ouvido completo', desc:'Tudo: qualquer estilo, qualquer tonalidade.' },
    ];
    app.innerHTML = `<div class="view">${header('teste de nível')}
      <section class="hero">
        <h1>Teste de Nível<br><span class="orange">do Ouvido</span></h1>
        <p>18 perguntas, uns 4 minutos, de fone se puder. No fim tu recebe teu
        perfil do ouvido: nível, pontos fortes, onde confunde e exatamente por onde começar.</p>
        <div class="wave" aria-hidden="true">${waveBars()}</div>
      </section>
      <h2>Qual é teu objetivo?</h2>
      <div class="grid">
        ${goals.map(g => `<button class="menu-item" data-goal="${g.id}"
            style="--accent:${PATH_ACCENTS[g.id] || '#ff7a1a'}">
          <div class="ico">${g.ico}</div>
          <div><h3>${g.name}</h3><p>${g.desc}</p></div><span class="arrow">›</span></button>`).join('')}
      </div>
      <p class="tiny center" style="margin-top:16px">Não sabe responder alguma? Chuta pelo sentimento —
      o teste mede justamente isso. Sem nota de corte: o resultado só calibra teu treino.</p>
    </div>`;
    bindHeader();
    app.querySelectorAll('[data-goal]').forEach(b =>
      b.onclick = () => go('diagnostico', { goal: b.dataset.goal }));
    return;
  }
  // passo 2: as 18 perguntas
  const goal = route.params.goal;
  const plan = diagnosticPlan();
  const total = plan.length;
  let idx = 0, q = null, answered = false, qStart = 0, multiPos = 0, multiHits = 0;
  const results = []; // {skill, score 0..1, degree, answered, correct}
  const startedAt = Date.now();
  app.innerHTML = `<div class="view">${header('teste de nível')}
    <div class="row" style="justify-content:space-between">
      <h1 style="font-size:1.3rem">Teste de Nível do Ouvido</h1>
      <span class="chip" id="dg-count"></span>
    </div>
    <div class="progress" style="margin:14px 0 6px"><div id="dg-bar" style="width:0%"></div></div>
    <p class="tiny" id="dg-skill"></p>
    <div class="card" style="margin-top:14px">
      <h2 id="dg-prompt" style="margin-top:0"></h2>
      <p class="small" id="dg-sub"></p>
      <div class="seq" id="dg-slots" style="display:none"></div>
      <div class="center" style="margin-top:8px">
        <button class="play-orb" id="dg-play" aria-label="Ouvir">▶</button>
        <p class="tiny">toca pra ouvir · pode repetir</p>
      </div>
      <div class="answers" id="dg-answers"></div>
      <div id="dg-feedback"></div>
      <button class="btn primary block" id="dg-next" style="margin-top:18px;display:none">Próxima →</button>
    </div>
    <button class="btn ghost block" id="dg-quit" style="margin-top:14px">Cancelar teste</button>
  </div>`;
  bindHeader();
  const $ = id => document.getElementById(id);

  function renderQ() {
    q = plan[idx].gen(); answered = false; multiPos = 0; multiHits = 0; qStart = Date.now();
    $('dg-count').textContent = `${idx+1} de ${total}`;
    $('dg-bar').style.width = `${Math.round(100*idx/total)}%`;
    $('dg-skill').textContent = 'Medindo: ' + SKILL_NAMES[plan[idx].skill];
    $('dg-prompt').textContent = q.prompt;
    $('dg-sub').textContent = q.sub || '';
    $('dg-feedback').innerHTML = '';
    $('dg-next').style.display = 'none';
    const slots = $('dg-slots');
    if (q.multi) {
      slots.style.display = 'flex';
      slots.innerHTML = q.multi.map((_, i) =>
        `<div class="slot" data-slot="${i}">?<small>acorde ${i+1}</small></div>`).join('');
    } else slots.style.display = 'none';
    $('dg-answers').innerHTML = q.answers.map((a, i) =>
      `<button class="answer" data-i="${i}"><span class="big">${esc(a.label)}</span>
       ${a.sub ? `<span class="sub">${esc(a.sub)}</span>` : ''}</button>`).join('');
    $('dg-answers').querySelectorAll('.answer').forEach(b =>
      b.onclick = () => answer(q.answers[Number(b.dataset.i)], b));
    playQ();
  }
  function playQ() {
    const orb = $('dg-play');
    orb.classList.add('playing'); orb.textContent = '♫';
    Promise.resolve(q.play()).then(() => { orb.classList.remove('playing'); orb.textContent = '↻'; });
  }
  $('dg-play').onclick = playQ;

  function showFeedback(correct, chosenValue, partial) {
    answered = true;
    $('dg-feedback').innerHTML = `<div class="feedback ${correct ? 'good' : 'bad'}">
      <strong>${correct ? '✓ Isso.' : partial ? 'Quase lá.' : '✗ Não foi.'}</strong>
      <p style="margin-top:6px">${esc(q.explain(chosenValue))}</p></div>`;
    $('dg-next').style.display = 'block';
    $('dg-next').textContent = idx + 1 >= total ? 'Ver meu perfil →' : 'Próxima →';
  }
  function answer(a, btn) {
    if (answered) return;
    if (q.multi) {
      const expected = q.multi[multiPos];
      const hit = a.value === expected;
      if (hit) multiHits++;
      const slot = app.querySelector(`[data-slot="${multiPos}"]`);
      slot.innerHTML = `${T.degreeInfo(expected).roman}<small>${hit ? '✓' : 'era esse'}</small>`;
      slot.classList.add('filled');
      slot.style.borderColor = hit ? 'var(--good)' : 'var(--bad)';
      results.push({ skill: plan[idx].skill, score: hit ? 1 : 0,
        degree: expected, answered: a.value, correct: hit, partial: true });
      ST.recordAnswer({ degree: expected, answered: a.value, correct: hit, type:'diagnostico' });
      multiPos++;
      if (multiPos >= q.multi.length) {
        $('dg-answers').querySelectorAll('.answer').forEach(b => b.disabled = true);
        showFeedback(multiHits === q.multi.length, a.value, multiHits > 0);
      }
      return;
    }
    const correct = q.correct.includes(a.value);
    $('dg-answers').querySelectorAll('.answer').forEach(b => {
      b.disabled = true;
      const v = q.answers[Number(b.dataset.i)].value;
      if (q.correct.includes(v)) b.classList.add(b === btn ? 'correct' : 'reveal');
      else if (b === btn) b.classList.add('wrong');
    });
    results.push({ skill: plan[idx].skill, score: correct ? 1 : 0,
      degree: q.record?.degree || null,
      answered: typeof a.value === 'number' ? a.value : null, correct });
    if (q.record?.degree) ST.recordAnswer({ degree: q.record.degree,
      answered: typeof a.value === 'number' ? a.value : null, correct,
      ms: Date.now() - qStart, type:'diagnostico' });
    showFeedback(correct, a.value, false);
  }
  $('dg-next').onclick = () => { idx++; idx >= total ? finish() : renderQ(); };
  $('dg-quit').onclick = () => go('inicio');

  function finish() {
    stopAudio();
    const seconds = Math.round((Date.now() - startedAt) / 1000);
    // nota por habilidade (progressões contam por acorde)
    const skills = {};
    for (const r of results) {
      const sk = skills[r.skill] ||= { sum: 0, n: 0 };
      sk.sum += r.score; sk.n++;
    }
    for (const k of Object.keys(skills))
      skills[k] = Math.round(100 * skills[k].sum / skills[k].n);
    const overall = Math.round(100 * results.reduce((s,r)=>s+r.score,0) / results.length);
    // graus: acertos/erros e confusão principal do teste
    const degrees = {}, confusions = {};
    for (const r of results) {
      if (!r.degree) continue;
      const d = degrees[r.degree] ||= { seen:0, correct:0 };
      d.seen++; if (r.correct) d.correct++;
      if (!r.correct && r.answered && r.answered !== r.degree) {
        const k = `${r.degree}>${r.answered}`;
        confusions[k] = (confusions[k] || 0) + 1;
      }
    }
    let topConf = null;
    for (const [k, count] of Object.entries(confusions))
      if (!topConf || count > topConf.count) {
        const [a,b] = k.split('>').map(Number); topConf = { a, b, count };
      }
    const prev = ST.S().profile;
    const profile = { date: new Date().toISOString(), goal, overall,
      level: levelFor(overall).name, skills, degrees, topConf,
      prevOverall: prev ? prev.overall : null, prevDate: prev ? prev.date : null };
    ST.S().profile = profile; ST.save();
    ST.recordSession({ type:'Teste de nível', seconds,
      correct: results.filter(r=>r.correct).length, total: results.length });
    go('perfil');
  }
  renderQ();
}

function profileRecommendation(p) {
  // onde começar: grau mais fraco do curso na ordem pedagógica, ou caminho do objetivo
  const weakDegree = COURSE_ORDER.find(d => {
    const s = p.degrees[d];
    return s && s.seen >= 1 && s.correct / s.seen < 0.6;
  });
  if (p.overall < 50) return {
    text: `Começa pelo Curso de Percepção, grau ${T.degreeInfo(weakDegree || 1).roman}, fase da aula guiada. ` +
      'Base primeiro: casa e tensão bem sentidos destravam todo o resto.',
    action: () => go('modulo', { degree: weakDegree || 1 }), label: 'Começar o curso →' };
  if (weakDegree) return {
    text: `Teu ponto de atenção é o grau ${T.degreeInfo(weakDegree).roman}. ` +
      'Faz o módulo dele no curso e depois aplica no teu caminho.',
    action: () => go('modulo', { degree: weakDegree }),
    label: `Treinar o grau ${T.degreeInfo(weakDegree).roman} →` };
  const path = pathById(p.goal) || PATHS[0];
  return {
    text: `Base sólida. Agora aplica no ${path.name}: reconhecimento nas progressões reais do estilo.`,
    action: () => go('caminho', { pathId: path.id }), label: `Ir pro ${path.name} →` };
}

function viewProfile() {
  const p = ST.S().profile;
  if (!p) { go('diagnostico'); return; }
  const lvl = levelFor(p.overall);
  const rec = profileRecommendation(p);
  const skillRows = Object.entries(SKILL_NAMES)
    .filter(([k]) => p.skills[k] != null)
    .map(([k, name]) => ({ name, pct: p.skills[k] }))
    .sort((a,b) => b.pct - a.pct);
  const strong = skillRows[0], weak = skillRows[skillRows.length - 1];
  const delta = p.prevOverall != null ? p.overall - p.prevOverall : null;
  app.innerHTML = `<div class="view">${header('perfil do ouvido')}
    <section class="path-hero" style="--accent:#ff7a1a">
      <div class="path-ico">◎</div>
      <h1>${esc(p.level)}</h1>
      <p class="tagline2">${p.overall}% no teste de nível · ${new Date(p.date).toLocaleDateString('pt-BR')}
        ${delta != null ? ` · ${delta >= 0 ? '+' : ''}${delta} pts desde o teste anterior` : ''}</p>
      <div class="progress" style="max-width:420px;margin:18px auto 4px">
        <div style="width:${p.overall}%"></div></div>
      <p class="small" style="max-width:560px;margin:12px auto 0">${esc(lvl.desc)}</p>
    </section>

    <h2>Análise por habilidade</h2>
    <div class="card"><div class="bars">
      ${skillRows.map(r => `<div class="bar-row" style="grid-template-columns:1fr 120px 48px">
        <span>${r.name}</span>
        <div class="bar-track"><div class="bar-fill ${r.pct<55?'low':''}" style="width:${r.pct}%"></div></div>
        <span class="small">${r.pct}%</span></div>`).join('')}
    </div>
    <p class="small" style="margin-top:14px">
      <strong class="teal">Ponto forte:</strong> ${strong.name.toLowerCase()} (${strong.pct}%).
      <strong class="orange">Pra desenvolver:</strong> ${weak.name.toLowerCase()} (${weak.pct}%).
      ${p.topConf ? `No teste, tu confundiu o <strong style="color:var(--text)">${T.degreeInfo(p.topConf.a).roman}</strong>
        com o <strong style="color:var(--text)">${T.degreeInfo(p.topConf.b).roman}</strong> —
        o treino adaptativo já pesa esses dois.` : ''}
    </p></div>

    <h2>Graus no teste</h2>
    <div class="answers" style="grid-template-columns:repeat(auto-fit,minmax(92px,1fr));margin-top:0">
      ${[1,2,3,4,5,6,7].map(d => {
        const s = p.degrees[d];
        const pct = s && s.seen ? Math.round(100*s.correct/s.seen) : null;
        return `<button class="answer" data-profile-degree="${d}">
          <span class="big">${T.degreeInfo(d).roman}</span>
          <span class="sub">${pct == null ? 'não medido' : pct + '% · ' + s.correct + '/' + s.seen}</span>
        </button>`;
      }).join('')}
    </div>
    <p class="tiny" style="margin-top:9px">Toca num grau pra abrir o módulo dele no curso.</p>

    <div class="card" style="margin-top:20px;border-color:rgba(255,122,26,.45)">
      <h3 class="orange">Teu plano a partir daqui</h3>
      <p style="margin:8px 0 16px">${esc(rec.text)}</p>
      <button class="btn primary block" id="profile-rec">${rec.label}</button>
      <div class="row" style="margin-top:12px">
        <button class="btn ghost" id="profile-course" style="flex:1">Curso de Percepção</button>
        <button class="btn ghost" id="profile-path" style="flex:1">${(pathById(p.goal)||PATHS[0]).ico} ${(pathById(p.goal)||PATHS[0]).name}</button>
      </div>
    </div>
    <button class="btn ghost block" id="profile-retake" style="margin-top:16px">
      ↻ Refazer o teste (compara com ${p.overall}%)</button>
  </div>`;
  bindHeader();
  document.getElementById('profile-rec').onclick = rec.action;
  document.getElementById('profile-course').onclick = () => go('curso');
  document.getElementById('profile-path').onclick = () =>
    go('caminho', { pathId: (pathById(p.goal) || PATHS[0]).id });
  document.getElementById('profile-retake').onclick = () => go('diagnostico');
  app.querySelectorAll('[data-profile-degree]').forEach(b =>
    b.onclick = () => go('modulo', { degree: Number(b.dataset.profileDegree) }));
}

// ---------- CANTA A FUNDAMENTAL (sensório-motor + método funcional) ----------
function detectPitch(buf, sampleRate) {
  // autocorrelação clássica; retorna Hz ou -1
  let rms = 0;
  for (let i = 0; i < buf.length; i++) rms += buf[i] * buf[i];
  rms = Math.sqrt(rms / buf.length);
  if (rms < 0.012) return -1;
  let r1 = 0, r2 = buf.length - 1;
  const th = 0.2;
  for (let i = 0; i < buf.length / 2; i++) if (Math.abs(buf[i]) < th) { r1 = i; break; }
  for (let i = 1; i < buf.length / 2; i++) if (Math.abs(buf[buf.length - i]) < th) { r2 = buf.length - i; break; }
  const b = buf.slice(r1, r2);
  const c = new Array(b.length).fill(0);
  for (let lag = 0; lag < b.length; lag++)
    for (let i = 0; i < b.length - lag; i++) c[lag] += b[i] * b[i + lag];
  let d = 0; while (d < c.length - 1 && c[d] > c[d + 1]) d++;
  let maxVal = -1, maxPos = -1;
  for (let i = d; i < c.length; i++) if (c[i] > maxVal) { maxVal = c[i]; maxPos = i; }
  if (maxPos <= 0) return -1;
  // interpolação parabólica
  const x1 = c[maxPos - 1] || c[maxPos], x2 = c[maxPos], x3 = c[maxPos + 1] || c[maxPos];
  const a = (x1 + x3 - 2 * x2) / 2, bb = (x3 - x1) / 2;
  const shift = a ? -bb / (2 * a) : 0;
  return sampleRate / (maxPos + shift);
}

function viewSing() {
  const meuSeq = viewSeq, vivo = () => meuSeq === viewSeq;
  let stream = null, analyser = null, raf = null, round = 0, hits = 0, pool = [1, 5, 4];
  let key = null, degree = null, listening = false;
  app.innerHTML = `<div class="view">${header('canta a fundamental')}
    <section class="hero">
      <h1>Canta a <span class="orange">fundamental</span></h1>
      <p>Método funcional + voz: a cadência estabelece a casa, toca uma nota do campo,
      e tu canta ela de volta. Produzir a nota calibra o ouvido que reconhece ela —
      é o acoplamento sensório-motor que a pesquisa mostra.</p>
      <div class="wave" aria-hidden="true">${waveBars()}</div>
    </section>
    <div class="card center" style="margin-top:16px;padding:30px 22px">
      <div class="stat-label" id="sing-status">Pronto quando tu tiver</div>
      <div class="timer-big" id="sing-note" style="min-height:1.2em">♪</div>
      <p class="small" id="sing-hint">Usa fone pra o microfone ouvir só tua voz.
      Canta "lááá" firme, na altura que tocar (ou uma oitava acima/abaixo, vale igual).</p>
      <div id="sing-feedback"></div>
      <button class="btn primary block" id="sing-start" style="margin-top:20px">
        ▶ Ouvir a cadência e cantar</button>
      <button class="btn ghost block" id="sing-nomic" style="margin-top:12px">
        Sem microfone: cantar e conferir sozinho</button>
    </div>
    <p class="tiny center" style="margin-top:14px" id="sing-score"></p>
  </div>`;
  bindHeader();
  const $ = id => document.getElementById(id);
  const cleanup = () => {
    listening = false;
    if (raf) cancelAnimationFrame(raf);
    if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
  };
  const scaleNote = (k, d) => k.tonic + [0,2,4,5,7,9,11][d - 1];

  async function ensureMic() {
    if (stream) return true;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: {
        echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const ctx = A.ensureCtx();
      const src = ctx.createMediaStreamSource(stream);
      analyser = ctx.createAnalyser(); analyser.fftSize = 2048;
      src.connect(analyser);
      return true;
    } catch (_) { return false; }
  }

  async function newRound(useMic) {
    cleanup(); stopAudio();
    round++;
    key = randomKey();
    degree = T.rand(pool);
    $('sing-feedback').innerHTML = '';
    $('sing-note').textContent = '?';
    $('sing-status').textContent = `Rodada ${round} · ${key.name} — ouvindo a casa…`;
    $('sing-start').disabled = true;
    // cadência âncora I–IV–V–I (Benbassat)
    const anchor = [1,4,5,1].map(d => T.chordFor(key, d));
    currentSeq = A.playSequence(anchor, { bpm: 96, beatsPerChord: 2,
      instrument: 'piano', bass: true });
    await currentSeq.promise;
    if (!vivo()) return; // saiu da tela no meio da cadência
    const target = scaleNote(key, degree);
    A.playNote(target, { instrument: 'piano', dur: 1.8, gain: 1.15 });
    $('sing-status').textContent = 'Essa nota — canta ela de volta ♪';
    $('sing-hint').textContent = 'Canta firme por uns 2 segundos. Pensa antes: ela repousa ou pede pra resolver?';
    await sleep(1900);
    if (!vivo()) return;
    if (!useMic) {
      $('sing-feedback').innerHTML = `<div class="feedback">
        <strong>Era o grau ${T.degreeInfo(degree).roman} (${SOLFEGE[degree]})</strong>
        <p style="margin-top:6px">${esc(T.degreeInfo(degree).feel)}
        Canta de novo junto com a resolução até a casa:</p>
        <button class="btn ghost small-btn" id="sing-resolve" style="margin-top:10px">▶ Resolução ${SOLFEGE[degree]} → dó</button></div>`;
      $('sing-note').textContent = T.degreeInfo(degree).roman;
      document.getElementById('sing-resolve').onclick = playResolution;
      $('sing-start').disabled = false;
      $('sing-start').textContent = '▶ Próxima nota';
      return;
    }
    listen(target);
  }
  function playResolution() {
    // caminho melódico do grau até a tônica (cimenta a relação)
    const steps = degree <= 4
      ? Array.from({length: degree}, (_, i) => degree - i)
      : [...Array.from({length: 8 - degree}, (_, i) => degree + i), 8];
    steps.forEach((d, i) => {
      const midi = d === 8 ? key.tonic + 12 : scaleNote(key, d);
      A.playNote(midi, { instrument:'piano', when: A.now() + 0.05 + i * 0.42, dur: 1.1 });
    });
  }
  function listen(target) {
    listening = true;
    const samples = [];
    const buf = new Float32Array(analyser.fftSize);
    const t0 = Date.now();
    const tick = () => {
      if (!listening) return;
      analyser.getFloatTimeDomainData(buf);
      const hz = detectPitch(buf, A.ensureCtx().sampleRate);
      if (hz > 70 && hz < 1200) {
        const midi = 69 + 12 * Math.log2(hz / 440);
        samples.push(midi);
        if (vivo()) $('sing-note').textContent = T.midiName(Math.round(midi));
      }
      if (Date.now() - t0 < 3400) { raf = requestAnimationFrame(tick); return; }
      finishListen(samples, target);
    };
    tick();
  }
  function finishListen(samples, target) {
    listening = false;
    if (!vivo()) return;
    $('sing-start').disabled = false;
    $('sing-start').textContent = '▶ Próxima nota';
    if (samples.length < 12) {
      $('sing-status').textContent = 'Não ouvi tua voz direito';
      $('sing-feedback').innerHTML = `<div class="feedback bad"><strong>Sem sinal suficiente.</strong>
        <p style="margin-top:6px">Chega mais perto do microfone, canta "lááá" firme e tenta de novo.
        Era o grau ${T.degreeInfo(degree).roman} (${SOLFEGE[degree]}).</p></div>`;
      playResolution();
      return;
    }
    // moda da classe de altura: ignora transições e escorregadas da voz
    const byClass = {};
    for (const m of samples) {
      const c = ((Math.round(m) % 12) + 12) % 12;
      (byClass[c] ||= []).push(m);
    }
    const bestClass = Object.entries(byClass)
      .sort((a,b) => b[1].length - a[1].length)[0][1].sort((a,b) => a-b);
    const median = bestClass[Math.floor(bestClass.length/2)];
    const targetClass = ((target % 12) + 12) % 12;
    const sungClass = ((Math.round(median) % 12) + 12) % 12;
    let cents = Math.round(100 * (median - Math.round(median)));
    const hit = sungClass === targetClass;
    if (hit) hits++;
    if (hits >= 3 && pool.length < 7) {
      const next = [6,2,3,7].find(d => !pool.includes(d));
      if (next) { pool.push(next); toast(`Novo grau no jogo: ${T.degreeInfo(next).roman}`); }
      hits = 0;
    }
    ST.recordAnswer({ degree, answered: hit ? degree : null, correct: hit, type:'cantar' });
    $('sing-note').textContent = T.degreeInfo(degree).roman;
    $('sing-status').textContent = hit ? 'Afinou com o grau ✓' : 'Quase — ouve a diferença';
    $('sing-feedback').innerHTML = `<div class="feedback ${hit ? 'good' : 'bad'}">
      <strong>${hit ? `✓ Era o ${T.degreeInfo(degree).roman} (${SOLFEGE[degree]}) e tu cantou ele`
        : `Era o ${T.degreeInfo(degree).roman} (${SOLFEGE[degree]}); tu cantou perto de ${T.midiName(Math.round(median))}`}</strong>
      <p style="margin-top:6px">${hit
        ? `Desvio de ${Math.abs(cents)} cents — ${Math.abs(cents) <= 25 ? 'afinação de músico.' : 'dentro do grau, agora refina o centro da nota.'} ${esc(T.degreeInfo(degree).feel)}`
        : `Antes de cantar, sente a gravidade: ${esc(T.degreeInfo(degree).feel)} Ouve a resolução até a casa e canta junto.`}</p>
      <button class="btn ghost small-btn" id="sing-resolve" style="margin-top:10px">
        ▶ Resolução ${SOLFEGE[degree]} → dó</button></div>`;
    document.getElementById('sing-resolve').onclick = playResolution;
    playResolution();
    $('sing-score').textContent =
      `Graus no jogo: ${pool.map(d=>T.degreeInfo(d).roman).join(' · ')} — acerta 3 pra entrar grau novo.`;
  }
  $('sing-start').onclick = async () => {
    A.ensureCtx();
    const ok = await ensureMic();
    if (!ok) {
      toast('Microfone não liberado — modo conferir sozinho.');
      newRound(false); return;
    }
    newRound(true);
  };
  $('sing-nomic').onclick = () => { A.ensureCtx(); newRound(false); };
  // limpa microfone ao sair da tela
  const obs = new MutationObserver(() => {
    if (route.name !== 'cantar') { cleanup(); obs.disconnect(); }
  });
  obs.observe(app, { childList: true });
}

// ---------- DITADO MELÓDICO CANTADO ----------
function genMelody(len, pool) {
  const steps = [-2,-1,-1,1,1,2,3,-3];
  let d = T.rand([1,3,5].filter(x => pool.includes(x)));
  const mel = [d];
  for (let i = 1; i < len; i++) {
    let next = d + T.rand(steps);
    next = Math.max(1, Math.min(7, next));
    if (!pool.includes(next)) next = T.rand(pool);
    if (i === len - 1 && Math.random() < 0.65) next = 1; // frase pousa em casa
    mel.push(next); d = next;
  }
  return mel;
}

function viewDictation() {
  const meuSeq = viewSeq, vivo = () => meuSeq === viewSeq;
  let stream = null, analyser = null, raf = null, listening = false;
  let key = null, melody = [], pos = 0, hits = 0, round = 0, streak = 0;
  let len = 3, pool = [1,2,3,5,6], mode = null; // 'mic' | 'tap'
  app.innerHTML = `<div class="view">${header('ditado melódico cantado')}
    <section class="hero">
      <h1>Ditado melódico<br><span class="orange">cantado</span></h1>
      <p>A cadência estabelece a casa, toca uma frase curta e tu canta de volta,
      nota por nota. É o exercício central da formação auditiva clássica:
      ouvir, guardar na cabeça e produzir — percepção e voz juntas.</p>
      <div class="wave" aria-hidden="true">${waveBars()}</div>
    </section>
    <div class="card center" style="margin-top:16px;padding:28px 20px">
      <div class="stat-label" id="dic-status">Pronto quando tu tiver</div>
      <div class="seq" id="dic-slots" style="min-height:74px"></div>
      <p class="small" id="dic-hint">Usa fone. Depois da frase, canta cada nota com "lááá"
      firme — o app avança sozinho a cada nota.</p>
      <div id="dic-feedback"></div>
      <div class="answers" id="dic-tap" style="display:none"></div>
      <button class="btn primary block" id="dic-start" style="margin-top:20px">
        ▶ Ouvir a frase e cantar</button>
      <div class="row" style="margin-top:12px">
        <button class="btn ghost" id="dic-replay" style="flex:1" disabled>↻ Ouvir a frase de novo</button>
        <button class="btn ghost" id="dic-nomic" style="flex:1">Responder tocando</button>
      </div>
    </div>
    <p class="tiny center" style="margin-top:14px" id="dic-score"></p>
  </div>`;
  bindHeader();
  const $ = id => document.getElementById(id);
  const scaleNote = (k, d) => k.tonic + [0,2,4,5,7,9,11][d - 1];
  const cleanup = () => {
    listening = false;
    if (raf) cancelAnimationFrame(raf);
    if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
  };
  async function ensureMic() {
    if (stream) return true;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: {
        echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const ctx = A.ensureCtx();
      const src = ctx.createMediaStreamSource(stream);
      analyser = ctx.createAnalyser(); analyser.fftSize = 2048;
      src.connect(analyser);
      return true;
    } catch (_) { return false; }
  }
  function renderSlots(revealUpTo = -1, results = []) {
    $('dic-slots').innerHTML = melody.map((d, i) => {
      const done = i < results.length;
      const current = i === pos && !done;
      return `<div class="slot ${done || i <= revealUpTo ? 'filled' : ''}"
        style="${current ? 'border-style:solid;border-color:var(--orange);color:var(--orange2)' : ''}
               ${done ? `border-color:${results[i] ? 'var(--good)' : 'var(--bad)'}` : ''}">
        ${done || i <= revealUpTo ? T.degreeInfo(d).roman : '?'}
        <small>${done ? (results[i] ? '✓ ' + SOLFEGE[d] : 'era ' + SOLFEGE[d])
          : current ? 'canta essa' : 'nota ' + (i+1)}</small></div>`;
    }).join('');
  }
  async function playMelody(withAnchor) {
    stopAudio();
    if (withAnchor) {
      const anchor = [1,4,5,1].map(d => T.chordFor(key, d));
      currentSeq = A.playSequence(anchor, { bpm: 96, beatsPerChord: 2,
        instrument: 'piano', bass: true });
      await currentSeq.promise;
      await sleep(350);
    }
    melody.forEach((d, i) =>
      A.playNote(scaleNote(key, d), { instrument:'piano',
        when: A.now() + 0.05 + i * 0.62, dur: 1.0, gain: 1.1 }));
    await sleep(melody.length * 620 + 500);
  }
  let results = [];
  async function newRound(useMic) {
    cleanup(); mode = useMic ? 'mic' : 'tap';
    round++; pos = 0; hits = 0; results = [];
    key = randomKey();
    melody = genMelody(len, pool);
    $('dic-feedback').innerHTML = '';
    $('dic-tap').style.display = 'none';
    $('dic-start').disabled = true;
    $('dic-replay').disabled = true;
    $('dic-status').textContent = `Frase ${round} · ${len} notas · ${key.name} — ouvindo a casa…`;
    renderSlots();
    await playMelody(true);
    if (!vivo()) return;
    $('dic-replay').disabled = false;
    askNote();
  }
  function askNote() {
    if (pos >= melody.length) return finishPhrase();
    renderSlots(-1, results);
    $('dic-status').textContent = mode === 'mic'
      ? `Canta a nota ${pos+1} de ${melody.length} ♪`
      : `Qual é a nota ${pos+1} de ${melody.length}?`;
    $('dic-hint').textContent = mode === 'mic'
      ? 'Pensa no grau antes de abrir a boca: repousa ou pede resolução? Canta firme por 2 segundos.'
      : 'Toca no grau que tu ouviu — canta junto na cabeça antes de responder.';
    if (mode === 'tap') {
      const tap = $('dic-tap');
      tap.style.display = 'grid';
      tap.innerHTML = [1,2,3,4,5,6,7].map(d =>
        `<button class="answer" data-d="${d}"><span class="big">${T.degreeInfo(d).roman}</span>
         <span class="sub">${SOLFEGE[d]}</span></button>`).join('');
      tap.querySelectorAll('.answer').forEach(b =>
        b.onclick = () => registerAnswer(Number(b.dataset.d)));
    } else listenNote();
  }
  function listenNote() {
    listening = true;
    const samples = [];
    const buf = new Float32Array(analyser.fftSize);
    const t0 = Date.now();
    const tick = () => {
      if (!listening) return;
      analyser.getFloatTimeDomainData(buf);
      const hz = detectPitch(buf, A.ensureCtx().sampleRate);
      if (hz > 70 && hz < 1200) samples.push(69 + 12 * Math.log2(hz / 440));
      if (Date.now() - t0 < 2700) { raf = requestAnimationFrame(tick); return; }
      listening = false;
      if (samples.length < 10) {
        if (!vivo()) return;
        $('dic-status').textContent = 'Não ouvi direito — canta mais perto do microfone';
        setTimeout(() => { if (vivo()) listenNote(); }, 900);
        return;
      }
      const byClass = {};
      for (const m of samples) {
        const c = ((Math.round(m) % 12) + 12) % 12;
        (byClass[c] ||= []).push(m);
      }
      const best = Object.entries(byClass).sort((a,b) => b[1].length - a[1].length)[0];
      const sungClass = Number(best[0]);
      const tonicClass = ((key.tonic % 12) + 12) % 12;
      const semis = ((sungClass - tonicClass) % 12 + 12) % 12;
      const sungDegree = [0,2,4,5,7,9,11].indexOf(semis) + 1; // 0 se fora do campo
      registerAnswer(sungDegree || -1);
    };
    tick();
  }
  function registerAnswer(sungDegree) {
    const expected = melody[pos];
    const hit = sungDegree === expected;
    if (hit) hits++;
    results.push(hit);
    ST.recordAnswer({ degree: expected, answered: sungDegree > 0 ? sungDegree : null,
      correct: hit, type:'ditado' });
    // eco de confirmação: toca a nota certa curtinha
    A.playNote(scaleNote(key, expected), { instrument:'piano', dur: 0.7,
      gain: hit ? 0.9 : 1.1 });
    pos++;
    renderSlots(-1, results);
    setTimeout(() => { if (vivo()) askNote(); }, 750);
  }
  function finishPhrase() {
    cleanup();
    $('dic-tap').style.display = 'none';
    $('dic-start').disabled = false;
    $('dic-start').textContent = '▶ Próxima frase';
    const perfect = hits === melody.length;
    if (perfect) {
      streak++;
      if (streak >= 2 && len < 6) { len++; streak = 0;
        toast(`Frase perfeita! Subiu pra ${len} notas.`); }
      if (len >= 5 && pool.length < 7) { pool = [1,2,3,4,5,6,7];
        toast('Todos os graus entraram no ditado.'); }
    } else streak = 0;
    ST.recordSession({ type:'Ditado melódico', seconds: 45,
      correct: hits, total: melody.length });
    $('dic-status').textContent = perfect ? 'Frase perfeita! ★' : `${hits} de ${melody.length} notas`;
    $('dic-feedback').innerHTML = `<div class="feedback ${perfect ? 'good' : 'bad'}">
      <strong>A frase era: ${melody.map(d => SOLFEGE[d]).join(' – ')}
      (${melody.map(d => T.degreeInfo(d).roman).join(' – ')})</strong>
      <p style="margin-top:6px">${perfect
        ? 'Tu ouviu, guardou e produziu. É exatamente assim que o ouvido de conservatório se constrói.'
        : 'Ouve de novo cantando junto, grau por grau — a segunda escuta com a resposta na mão é onde fixa.'}</p>
      <button class="btn ghost small-btn" id="dic-singalong" style="margin-top:10px">
        ▶ Ouvir cantando junto</button></div>`;
    document.getElementById('dic-singalong').onclick = () => playMelody(false);
    $('dic-score').textContent =
      `Nível atual: frases de ${len} notas · graus ${pool.map(d=>T.degreeInfo(d).roman).join(' ')} · 2 frases perfeitas seguidas sobem o nível.`;
    renderSlots(melody.length - 1, results);
  }
  $('dic-start').onclick = async () => {
    A.ensureCtx();
    const ok = await ensureMic();
    if (!ok) { toast('Microfone não liberado — modo responder tocando.'); newRound(false); return; }
    newRound(true);
  };
  $('dic-nomic').onclick = () => { A.ensureCtx(); newRound(false); };
  $('dic-replay').onclick = async () => {
    const wasListening = listening; listening = false;
    if (raf) cancelAnimationFrame(raf);
    await playMelody(false);
    if (vivo() && pos < melody.length) askNote();
  };
  const obs = new MutationObserver(() => {
    if (route.name !== 'ditado') { cleanup(); obs.disconnect(); }
  });
  obs.observe(app, { childList: true });
}

// ---------- QUALIDADE DE ACORDES + ESCALAS (passando o Ouvido Perfeito) ----------
const CHORD_QUALITIES = [
  { id:'maj', name:'Maior', iv:[0,4,7], feel:'Brilho e repouso — a tríade da casa.' },
  { id:'min', name:'Menor', iv:[0,3,7], feel:'Sombra e emoção — terça menor muda tudo.' },
  { id:'dim', name:'Diminuto', iv:[0,3,6], feel:'Tensão instável, pede resolução urgente.' },
  { id:'aug', name:'Aumentado', iv:[0,4,8], feel:'Flutuando, sem chão — quinta aumentada.' },
  { id:'maj7', name:'7M (maior com sétima)', iv:[0,4,7,11], feel:'Sofisticação suave, cor de bossa e louvor moderno.' },
  { id:'dom7', name:'7 (dominante)', iv:[0,4,7,10], feel:'Tensão que puxa pra resolver — o V7.' },
  { id:'min7', name:'m7 (menor com sétima)', iv:[0,3,7,10], feel:'Melancolia confortável, ii e vi com cor.' },
  { id:'m7b5', name:'m7♭5 (meio-diminuto)', iv:[0,3,6,10], feel:'Tensão elegante, o vii do campo maior com sétima.' },
];
function genChordQuality() {
  const root = 48 + Math.floor(Math.random() * 17);
  const q = T.rand(CHORD_QUALITIES);
  const others = T.shuffle(CHORD_QUALITIES.filter(x => x.id !== q.id)).slice(0, 3);
  const options = T.shuffle([q, ...others]);
  const instrument = T.rand(['piano','guitar','organ']);
  return {
    prompt: 'Que qualidade de acorde é essa?',
    sub: `Fundamental em ${T.midiName(root)}, sem tonalidade de referência — só a cor do acorde.`,
    play: () => { A.ensureCtx(); stopAudio();
      A.playChord({ notes: q.iv.map(i => root + i), bass: root - 12 },
        { instrument, dur: 2.2 }); },
    answers: options.map(o => ({ value: o.id, label: o.name })),
    correct: [q.id],
    explain: () => `Era ${q.name} de ${T.midiName(root)}. ${q.feel}`,
    record: {},
  };
}
const SCALES = [
  { id:'maior', name:'Maior', iv:[0,2,4,5,7,9,11,12], feel:'A escala da casa: brilho e ordem.' },
  { id:'menor-natural', name:'Menor natural', iv:[0,2,3,5,7,8,10,12], feel:'Tristeza pura, sem sensível puxando.' },
  { id:'menor-harmonica', name:'Menor harmônica', iv:[0,2,3,5,7,8,11,12], feel:'O salto exótico entre ♭6 e 7 — som de hino menor e música cigana.' },
  { id:'menor-melodica', name:'Menor melódica', iv:[0,2,3,5,7,9,11,12], feel:'Menor subindo com luz: 6 e 7 maiores.' },
  { id:'dorico', name:'Dórico', iv:[0,2,3,5,7,9,10,12], feel:'Menor com esperança — o modo do groove e do louvor moderno.' },
  { id:'mixolidio', name:'Mixolídio', iv:[0,2,4,5,7,9,10,12], feel:'Maior com ♭7: som de rock, forró e dominante eterno.' },
  { id:'penta-maior', name:'Pentatônica maior', iv:[0,2,4,7,9,12], feel:'Cinco notas que nunca erram — country, pop, louvor.' },
  { id:'penta-menor', name:'Pentatônica menor', iv:[0,3,5,7,10,12], feel:'A escala do blues e do solo de guitarra.' },
];
function genScale() {
  const root = 55 + Math.floor(Math.random() * 10);
  const sc = T.rand(SCALES);
  const others = T.shuffle(SCALES.filter(x => x.id !== sc.id)).slice(0, 3);
  const options = T.shuffle([sc, ...others]);
  return {
    prompt: 'Que escala/modo é esse?',
    sub: `Subindo e descendo a partir de ${T.midiName(root)}. Presta atenção nos graus 3, 6 e 7 — é lá que mora a diferença.`,
    play: () => { A.ensureCtx(); stopAudio();
      const seq = [...sc.iv, ...[...sc.iv].reverse().slice(1)];
      seq.forEach((iv, i) => A.playNote(root + iv,
        { instrument:'piano', when: A.now() + 0.05 + i * 0.34, dur: 0.8 }));
      return sleep(seq.length * 340 + 400); },
    answers: options.map(o => ({ value: o.id, label: o.name })),
    correct: [sc.id],
    explain: () => `Era ${sc.name} de ${T.midiName(root)}. ${sc.feel}`,
    record: {},
  };
}

// ---------- OUVIDO ABSOLUTO ARTIFICIAL ----------
const AP_LEVELS = [
  { pool:[0,6], name:'Dó × Fá#', desc:'O contraste máximo: trítono. Duas cores opostas pra memória ancorar.' },
  { pool:[0,6,7,5], name:'+ Sol e Fá', desc:'Quatro notas: as âncoras do violão e do teclado.' },
  { pool:[0,6,7,5,2,9], name:'+ Ré e Lá', desc:'Seis notas — metade do mapa cromático.' },
  { pool:[0,6,7,5,2,9,4,11], name:'+ Mi e Si', desc:'Todas as notas naturais. O esqueleto completo.' },
  { pool:[0,6,7,5,2,9,4,11,1,8], name:'+ Dó# e Sol#', desc:'Entram os sustenidos — confusão começa de verdade.' },
  { pool:[0,1,2,3,4,5,6,7,8,9,10,11], name:'As 12 notas', desc:'Mapa cromático inteiro, qualquer oitava, qualquer timbre.' },
];
function viewAbsolute() {
  const ap = ST.S().absolute;
  let level = Math.min(ap.level, AP_LEVELS.length);
  let idx = 0, score = 0, target = null, answered = false;
  const total = 12, startedAt = Date.now();
  const pool = () => AP_LEVELS[level - 1].pool;
  app.innerHTML = `<div class="view">${header('ouvido absoluto artificial')}
    <section class="hero">
      <h1>Ouvido Absoluto<br><span class="orange">Artificial</span></h1>
      <p>Memória de altura construída por treino: nota isolada, <strong style="color:var(--text)">sem referência</strong>,
      oitava e timbre mudando pra tu não colar em intervalo. Método da aprendizagem de
      categorias com feedback imediato — o protocolo que estudos com adultos (Van Hedger e
      colegas, 2019) mostraram funcionar. Honestidade: adulto raramente chega ao ouvido
      absoluto de nascença, mas memória de nota forte é totalmente treinável.</p>
      <div class="wave" aria-hidden="true">${waveBars()}</div>
    </section>
    <div class="grid" style="margin-top:16px">
      ${AP_LEVELS.map((l, i) => `<button class="menu-item" data-ap-level="${i+1}"
          style="--accent:${i+1 === level ? '#ff7a1a' : i+1 < ap.level ? '#34d399' : '#555'}">
        <div class="ico">${i+1 < ap.level ? '✓' : i+1}</div>
        <div style="flex:1"><h3>Nível ${i+1} · ${l.name}
          ${ap.best[i+1] != null ? `<span class="teal">· melhor ${ap.best[i+1]}/12</span>` : ''}</h3>
        <p>${l.desc}</p></div><span class="arrow">›</span></button>`).join('')}
    </div>
    <div class="card center" id="ap-stage" style="margin-top:16px;padding:28px 20px;display:none">
      <div class="stat-label" id="ap-status"></div>
      <div class="timer-big" id="ap-note" style="min-height:1.2em">?</div>
      <p class="small" id="ap-hint">Ouve a cor da nota, não a distância da anterior.
      Se precisar, canta ela baixinho e sente onde ela mora na tua voz.</p>
      <div class="center" style="margin-top:10px">
        <button class="play-orb" id="ap-play" aria-label="Ouvir nota">▶</button>
      </div>
      <div class="answers" id="ap-answers"></div>
      <div id="ap-feedback"></div>
      <button class="btn primary block" id="ap-next" style="margin-top:18px;display:none">Próxima nota →</button>
    </div>
    <div class="card" style="margin-top:16px">
      <h3>Teu mapa de notas</h3>
      <div class="answers" style="grid-template-columns:repeat(auto-fit,minmax(78px,1fr));margin-top:14px">
        ${T.NOTE_NAMES.map((n, pc) => {
          const s = ap.stats[pc];
          const pct = s && s.seen ? Math.round(100 * s.correct / s.seen) : null;
          return `<div class="answer" style="cursor:default">
            <span class="big" style="font-size:1.15rem">${n}</span>
            <span class="sub">${pct == null ? 'não treinada' : pct + '% · ' + s.correct + '/' + s.seen}</span></div>`;
        }).join('')}
      </div>
      <p class="tiny" style="margin-top:12px">Protocolo que funciona: sessões curtas todo dia,
      sem tentar adivinhar por intervalo, avançando de nível só com 10/12.
      Nota que tu sempre erra vira tua âncora pessoal — canta ela todo dia no mesmo lugar.</p>
    </div>
  </div>`;
  bindHeader();
  const $ = id => document.getElementById(id);
  let currentMidi = 60, currentInstrument = 'piano';
  function playTarget() {
    A.ensureCtx(); stopAudio();
    A.playNote(currentMidi, { instrument: currentInstrument, dur: 1.8, gain: 1.15 });
    const orb = $('ap-play');
    orb.classList.add('playing'); orb.textContent = '♫';
    setTimeout(() => { orb.classList.remove('playing'); orb.textContent = '↻'; }, 1500);
  }
  function renderQ() {
    answered = false;
    target = T.rand(pool());
    currentMidi = 48 + target + 12 * Math.floor(Math.random() * 3); // 3 oitavas
    if (currentMidi > 79) currentMidi -= 12;
    currentInstrument = T.rand(['piano','guitar','organ','strings']);
    $('ap-status').textContent =
      `Nível ${level} · nota ${idx+1} de ${total} · ${score} acertos · critério 10/12`;
    $('ap-note').textContent = '?';
    $('ap-feedback').innerHTML = '';
    $('ap-next').style.display = 'none';
    $('ap-answers').innerHTML = [...pool()].sort((a,b)=>a-b).map(pc =>
      `<button class="answer" data-pc="${pc}"><span class="big">${T.NOTE_NAMES[pc]}</span>
       <span class="sub">${T.NOTE_SHORT[pc]}</span></button>`).join('');
    $('ap-answers').querySelectorAll('.answer').forEach(b =>
      b.onclick = () => answer(Number(b.dataset.pc), b));
    playTarget();
  }
  function answer(pc, btn) {
    if (answered) return;
    answered = true;
    const correct = pc === target;
    if (correct) score++;
    const st = ap.stats[target] ||= { seen: 0, correct: 0 };
    st.seen++; if (correct) st.correct++;
    ST.save();
    $('ap-answers').querySelectorAll('.answer').forEach(b => {
      b.disabled = true;
      const v = Number(b.dataset.pc);
      if (v === target) b.classList.add(b === btn ? 'correct' : 'reveal');
      else if (b === btn) b.classList.add('wrong');
    });
    $('ap-note').textContent = T.NOTE_NAMES[target];
    const dist = Math.min(Math.abs(pc - target), 12 - Math.abs(pc - target));
    $('ap-feedback').innerHTML = `<div class="feedback ${correct ? 'good' : 'bad'}">
      <strong>${correct ? `✓ ${T.NOTE_NAMES[target]}. Essa cor já é tua.`
        : `Era ${T.NOTE_NAMES[target]}, tu disse ${T.NOTE_NAMES[pc]}${dist === 1 ? ' — meio tom de distância, quase.' : '.'}`}</strong>
      <p style="margin-top:6px">${correct
        ? 'Guarda a sensação física dessa nota: onde ela vibra na garganta quando tu canta junto.'
        : `Canta o ${T.NOTE_NAMES[target]} junto com a repetição e associa com uma música tua que começa nessa nota — âncora pessoal vale mais que truque.`}</p>
      <button class="btn ghost small-btn" id="ap-replay" style="margin-top:10px">
        ▶ Ouvir o ${T.NOTE_NAMES[target]} de novo</button></div>`;
    document.getElementById('ap-replay').onclick = playTarget;
    $('ap-next').style.display = 'block';
    $('ap-next').textContent = idx + 1 >= total ? 'Ver resultado →' : 'Próxima nota →';
  }
  function finish() {
    ap.best[level] = Math.max(ap.best[level] || 0, score);
    const passed = score >= 10;
    if (passed && level === ap.level && ap.level < AP_LEVELS.length) ap.level++;
    ST.save();
    ST.recordSession({ type:`Ouvido Absoluto Artificial nível ${level}`,
      seconds: Math.round((Date.now() - startedAt) / 1000), correct: score, total });
    $('ap-status').textContent = 'Sessão encerrada';
    $('ap-note').textContent = `${score}/${total}`;
    $('ap-answers').innerHTML = '';
    $('ap-feedback').innerHTML = `<div class="feedback ${passed ? 'good' : 'bad'}">
      <strong>${passed
        ? (level < AP_LEVELS.length ? `Nível ${level} vencido! ✓ Próximo: ${AP_LEVELS[level].name}.`
           : 'As 12 notas dominadas nesta sessão. Isso é memória de altura de verdade. ★')
        : 'Ainda não — e é normal: categoria nova leva dias pra assentar.'}</strong>
      <p style="margin-top:6px">${passed
        ? 'Mantém sessões curtas diárias nos níveis anteriores pra não enferrujar as âncoras.'
        : 'Repete o nível amanhã, não em maratona hoje: o sono consolida categoria. 5 minutos por dia vencem 1 hora por semana.'}</p></div>`;
    $('ap-next').style.display = 'block';
    $('ap-next').textContent = passed && level < AP_LEVELS.length
      ? `Ir pro nível ${level + 1} →` : 'Treinar de novo';
    $('ap-next').onclick = () => go('absoluto');
  }
  $('ap-play').onclick = playTarget;
  $('ap-next').onclick = () => { idx++; idx >= total ? finish() : renderQ(); };
  app.querySelectorAll('[data-ap-level]').forEach(b => b.onclick = () => {
    level = Number(b.dataset.apLevel); idx = 0; score = 0;
    $('ap-stage').style.display = 'block';
    $('ap-stage').scrollIntoView({ behavior: 'smooth' });
    renderQ();
  });
}

// ---------- RITMO: ouve e toca de volta ----------
function viewRhythm() {
  const meuSeq = viewSeq, vivo = () => meuSeq === viewSeq;
  let pattern = [], taps = [], round = 0, hits = 0, level = 1, accepting = false;
  const slotMs = 420;
  app.innerHTML = `<div class="view">${header('treino de ritmo')}
    <section class="hero">
      <h1>Ritmo: ouve e<br><span class="orange">toca de volta</span></h1>
      <p>Um padrão de batidas toca; tu repete tocando no botão grande, no mesmo tempo.
      Começa com 3 batidas e cresce. Ouvido rítmico é metade de tocar junto sem atravessar.</p>
      <div class="wave" aria-hidden="true">${waveBars()}</div>
    </section>
    <div class="card center" style="margin-top:16px;padding:28px 20px">
      <div class="stat-label" id="rh-status">Pronto quando tu tiver</div>
      <div class="seq" id="rh-slots" style="min-height:60px"></div>
      <button class="play-orb" id="rh-pad" aria-label="Tocar batida"
        style="width:150px;height:150px;font-size:2.6rem">♩</button>
      <p class="small" id="rh-hint">Primeiro ouve o padrão inteiro. Depois o tambor libera e tu repete.</p>
      <div id="rh-feedback"></div>
      <button class="btn primary block" id="rh-start" style="margin-top:18px">▶ Ouvir o padrão</button>
    </div>
    <p class="tiny center" style="margin-top:14px" id="rh-score"></p>
  </div>`;
  bindHeader();
  const $ = id => document.getElementById(id);
  const click = (when = 0, high = false) =>
    A.playNote(high ? 96 : 84, { instrument:'piano', when: A.now() + when, dur: 0.18, gain: 1.2 });
  function renderSlots(showPattern = false) {
    $('rh-slots').innerHTML = Array.from({length: 8}, (_, i) =>
      `<div class="slot" style="min-width:38px;padding:12px 2px;font-size:1rem;
        ${showPattern && pattern.includes(i) ? 'border-style:solid;border-color:var(--orange);color:var(--orange2)' : ''}">
        ${showPattern ? (pattern.includes(i) ? '●' : '·') : (i % 2 === 0 ? '|' : '·')}
        <small>${i % 2 === 0 ? (i/2 + 1) : 'e'}</small></div>`).join('');
  }
  async function newRound() {
    round++; taps = []; accepting = false;
    const n = Math.min(3 + level - 1, 6);
    const slots = new Set([0]);
    while (slots.size < n) slots.add(Math.floor(Math.random() * 8));
    pattern = [...slots].sort((a,b) => a-b);
    $('rh-feedback').innerHTML = '';
    $('rh-start').disabled = true;
    $('rh-status').textContent = `Padrão ${round} · ${n} batidas · nível ${level} — ouvindo…`;
    renderSlots(false);
    A.ensureCtx(); stopAudio();
    click(0, true); // referência do tempo 1
    await sleep(650);
    if (!vivo()) return;
    pattern.forEach(s => click(s * slotMs / 1000, s === 0));
    await sleep(8 * slotMs + 500);
    if (!vivo()) return;
    accepting = true;
    $('rh-status').textContent = 'Tua vez: repete o padrão no tambor ♩';
    $('rh-hint').textContent = `Toca ${n} batidas nos lugares certos. Começa quando quiser — o primeiro toque marca teu tempo 1.`;
  }
  $('rh-pad').onclick = () => {
    A.ensureCtx(); click(0, taps.length === 0);
    if (!accepting) return;
    taps.push(Date.now());
    if (taps.length >= pattern.length) judge();
  };
  function judge() {
    accepting = false;
    $('rh-start').disabled = false;
    $('rh-start').textContent = '▶ Próximo padrão';
    const t0 = taps[0];
    const expected = pattern.map(s => (s - pattern[0]) * slotMs);
    const got = taps.map(t => t - t0);
    const errors = expected.map((e, i) => Math.abs(got[i] - e));
    const good = errors.filter(e => e < 190).length;
    const perfect = good === pattern.length;
    if (perfect) { hits++; if (hits >= 2 && level < 4) { level++; hits = 0;
      toast(`Nível ${level} de ritmo! Mais batidas no padrão.`); } }
    else hits = 0;
    ST.recordSession({ type:'Ritmo', seconds: 30, correct: good, total: pattern.length });
    renderSlots(true);
    $('rh-status').textContent = perfect ? 'Padrão perfeito! ♩' : `${good} de ${pattern.length} batidas no lugar`;
    $('rh-feedback').innerHTML = `<div class="feedback ${perfect ? 'good' : 'bad'}">
      <strong>${perfect ? 'Tempo firme, igual metrônomo humano.'
        : 'Olha o padrão aceso acima: onde tinha ● era batida.'}</strong>
      <p style="margin-top:6px">${perfect
        ? 'Sobe o nível: mais batidas, mesmo andamento. Ritmo se treina contando por dentro — 1 e 2 e 3 e 4 e.'
        : `Maior desvio: ${Math.round(Math.max(...errors))} ms. Conta "1 e 2 e 3 e 4 e" em voz alta enquanto ouve — a contagem ancora o padrão.`}</p></div>`;
    $('rh-score').textContent = `Nível ${level} · 2 padrões perfeitos seguidos sobem o nível.`;
  }
  $('rh-start').onclick = newRound;
  renderSlots(false);
}

// ---------- CAMPO MENOR (exercício) ----------
function genMinorRecognition() {
  const key = T.rand(T.MINOR_KEYS);
  const prog = T.rand(T.MINOR_PROGRESSIONS);
  const s = settings();
  const instrument = T.rand(['piano','organ','guitar','pad']);
  return {
    prompt: 'Progressão no campo menor: responde grau por grau',
    sub: `${key.name}, ${A.INSTRUMENTS.find(i=>i.id===instrument).name.toLowerCase()}. ` +
      'Lembra: o V é maior (sensível do harmônico), o III e o VI são a luz dentro do menor.',
    play: () => { A.ensureCtx(); stopAudio();
      currentSeq = A.playSequence(
        prog.degrees.map(d => T.minorChord(key, d, s.seventh)),
        { bpm: Math.max(s.bpm, 66), beatsPerChord: 3, instrument, bass: true });
      return currentSeq.promise; },
    answers: T.MINOR_DEGREES.map(d => ({ value: d.n, label: d.roman, sub: d.name })),
    multi: prog.degrees,
    explain: () => `Era ${prog.name} em ${key.name}. ${prog.ctx}`,
    record: {},
  };
}

// ---------- TREINO DO DIA ----------

// ---------- PREPARAÇÃO PRA ENSAIO / CULTO ----------
function viewEnsaio() {
  let keyId = route.params.keyId || (settings().keyId || 'G');
  const menor = /m$/.test(keyId) && !/maj/.test(keyId) && T.MINOR_KEYS.some(k => k.id === keyId);
  const roteiro = EN.roteiroEnsaio(keyId);
  const subida = EN.subidaMeioTom(keyId);
  const keyObj = menor ? T.MINOR_KEYS.find(k => k.id === keyId) : T.keyById(keyId);
  const tocarGraus = (graus, bpm) => {
    A.ensureCtx(); stopAudio();
    const chords = graus.map(g => menor ? T.minorChord(keyObj, g) : T.chordFor(keyObj, g));
    currentSeq = A.playSequence(chords, { bpm: bpm || 76, beatsPerChord: 4,
      instrument: settings().instrument, bass: settings().bass });
    A.setNowPlaying({ title: `Ensaio em ${keyObj.name}: ${graus.join('–')}`, artist: 'HARMONIC', album: 'Preparação pra ensaio' });
    A.setPlaybackState('playing');
    currentSeq.promise.then(() => A.setPlaybackState('paused'));
  };
  app.innerHTML = `<div class="view">${header('preparação pra ensaio')}
    <h1>Ensaio e culto</h1>
    <p style="margin:8px 0 16px">Escolhe a tonalidade que o vocalista canta. O roteiro treina
    as voltas que tu vai ouvir no culto — e a subida de meio tom que pega todo mundo desprevenido.</p>
    <div class="row" style="flex-wrap:wrap;gap:8px" role="group" aria-label="Tonalidade do culto">
      ${T.KEYS.map(k => `<button class="chip ${k.id === keyId ? 'on' : ''}" data-key="${k.id}" aria-pressed="${k.id === keyId}">${esc(k.name.replace(' maior',''))}</button>`).join('')}
      ${T.MINOR_KEYS.map(k => `<button class="chip ${k.id === keyId ? 'on' : ''}" data-key="${k.id}" aria-pressed="${k.id === keyId}">${esc(k.name)}</button>`).join('')}
    </div>
    <div class="card" style="margin-top:18px;border-color:rgba(255,176,32,.45)">
      <h3>Subida de meio tom: ${esc(subida.de.name)} → ${esc(subida.para.name)}</h3>
      <p class="small" style="margin-top:6px">${subida.oQueMuda.map(esc).join(' ')}</p>
      <p class="small" style="margin-top:8px">Antes: ${subida.acordesAntes.map(a => esc(a.acorde || a)).join(' · ')}<br>
      Depois: ${subida.acordesDepois.map(a => esc(a.acorde || a)).join(' · ')}</p>
      <div class="row" style="margin-top:12px">
        <button class="btn ghost small-btn" id="ensaio-subida-antes">Ouvir antes da subida</button>
        <button class="btn primary small-btn" id="ensaio-subida-depois">Ouvir já subido</button>
      </div>
    </div>
    <h2>Roteiro em ${esc(keyObj.name)}</h2>
    <div class="grid">
      ${roteiro.map((et, i) => `<div class="menu-item" style="--accent:#ffb020">
        <div class="ico">${i + 1}</div>
        <div style="flex:1"><h3>${esc(et.titulo)}</h3><p>${esc(et.desc)}</p>
        ${et.acordes ? `<p class="tiny" style="margin-top:5px">${et.acordes.map(a => esc(a.acorde || a)).join(' – ')}</p>` : ''}</div>
        ${et.graus ? `<button class="btn ghost small-btn" data-etapa="${i}" aria-label="Ouvir etapa ${i + 1}">▶ Ouvir</button>` : ''}
      </div>`).join('')}
    </div>
    <button class="btn primary block" id="ensaio-musicas" style="margin-top:18px">Treinar com músicas de louvor →</button>
  </div>`;
  bindHeader();
  app.querySelectorAll('[data-key]').forEach(b => b.onclick = () => go('ensaio', { keyId: b.dataset.key }));
  app.querySelectorAll('[data-etapa]').forEach(b => b.onclick = () => {
    const et = roteiro[Number(b.dataset.etapa)];
    if (et && et.graus) tocarGraus(et.graus, et.bpm);
  });
  document.getElementById('ensaio-subida-antes').onclick = () => tocarGraus([1,4,5,1], 76);
  document.getElementById('ensaio-subida-depois').onclick = () => {
    // mesma volta, meio tom acima: transpõe a tônica
    A.ensureCtx(); stopAudio();
    const base = menor ? T.minorChord(keyObj, 1) : T.chordFor(keyObj, 1);
    const graus = [1,4,5,1];
    const chords = graus.map(g => {
      const c = menor ? T.minorChord(keyObj, g) : T.chordFor(keyObj, g);
      return { ...c, root: (c.root || base.root) + 1, bass: c.bass + 1, notes: c.notes.map(n => n + 1) };
    });
    currentSeq = A.playSequence(chords, { bpm: 76, beatsPerChord: 4,
      instrument: settings().instrument, bass: settings().bass });
  };
  document.getElementById('ensaio-musicas').onclick = () => go('musicas');
}

// ---------- BIBLIOTECA DE PROGRESSÕES ----------
function viewProgressoes() {
  const estilos = [...new Set(EN.PROGRESSOES_BIBLIOTECA.map(p => p.estilo))];
  let estilo = route.params.estilo || 'todos';
  const lista = estilo === 'todos' ? EN.PROGRESSOES_BIBLIOTECA : EN.progressoesPorEstilo(estilo);
  const reveladas = new Set();
  const renderLista = () => {
    const el = document.getElementById('prog-lista');
    el.innerHTML = lista.length ? lista.map(p => `<div class="card" style="margin-bottom:12px">
      <div class="row" style="justify-content:space-between;align-items:flex-start">
        <div><h3>${esc(p.nome)}</h3>
        <p class="tiny">${esc(p.estilo)} · dificuldade ${p.dificuldade}${p.menor ? ' · campo menor' : ''}</p></div>
        <span class="chip">${reveladas.has(p.id) ? p.graus.map(g => p.menor ? T.MINOR_DEGREES[g-1].roman : T.degreeInfo(g).roman).join(' – ') : '? – ? – ?'}</span>
      </div>
      <p class="small" style="margin-top:8px">${reveladas.has(p.id) ? esc(p.ctx) : 'Ouve primeiro. Tenta falar os graus em voz alta antes de revelar.'}</p>
      ${reveladas.has(p.id) ? `<p class="small teal" style="margin-top:6px">Como ouvir: ${esc(p.comoOuvir)}</p>` : ''}
      <div class="row" style="margin-top:12px;flex-wrap:wrap">
        <button class="btn primary small-btn" data-ouvir="${p.id}">▶ Ouvir</button>
        <button class="btn ghost small-btn" data-revelar="${p.id}">${reveladas.has(p.id) ? 'Esconder graus' : 'Revelar graus'}</button>
        <button class="btn ghost small-btn" data-treinar="${p.id}">Treinar reconhecimento</button>
      </div></div>`).join('')
      : '<div class="empty-state"><h3>Nenhuma progressão aqui</h3><p>Troca o estilo pra ver outras.</p></div>';
    el.querySelectorAll('[data-ouvir]').forEach(b => b.onclick = () => {
      const p = EN.progressaoById(b.dataset.ouvir);
      A.ensureCtx(); stopAudio();
      const key = p.menor ? T.rand(T.MINOR_KEYS) : randomKey();
      const chords = p.graus.map(g => p.menor ? T.minorChord(key, g) : T.chordFor(key, g));
      currentSeq = A.playSequence(chords, { bpm: 76, beatsPerChord: 4,
        instrument: settings().instrument, bass: settings().bass });
      toast(`Em ${key.name} — graus escondidos`);
    });
    el.querySelectorAll('[data-revelar]').forEach(b => b.onclick = () => {
      reveladas.has(b.dataset.revelar) ? reveladas.delete(b.dataset.revelar) : reveladas.add(b.dataset.revelar);
      renderLista();
    });
    el.querySelectorAll('[data-treinar]').forEach(b => b.onclick = () =>
      go('exercicio', { type: 'recognition' }));
  };
  app.innerHTML = `<div class="view">${header('biblioteca de progressões')}
    <h1>Progressões</h1>
    <p style="margin:8px 0 16px">O caminho harmônico tem nome e sobrenome. Ouve sem olhar,
    fala os graus, depois revela e confere como ouvir da próxima vez.</p>
    <div class="row" style="flex-wrap:wrap;gap:8px;margin-bottom:16px" role="group" aria-label="Filtrar por estilo">
      <button class="chip ${estilo === 'todos' ? 'on' : ''}" data-estilo="todos" aria-pressed="${estilo === 'todos'}">Todos</button>
      ${estilos.map(e => `<button class="chip ${estilo === e ? 'on' : ''}" data-estilo="${esc(e)}" aria-pressed="${estilo === e}">${esc(e)}</button>`).join('')}
    </div>
    <div id="prog-lista"></div>
  </div>`;
  bindHeader();
  app.querySelectorAll('[data-estilo]').forEach(b => b.onclick = () =>
    go('progressoes', { estilo: b.dataset.estilo }));
  renderLista();
}

function viewDaily() {
  const s = ST.S();
  const nivel = PR.nivelDificuldade(s);
  const plano = PR.planoDoDia(s, { cursos: TODOS_CURSOS(), musicas: MU.MUSICAS });
  const totalMin = plano.reduce((a, b) => a + (b.minutos || 0), 0);
  const icones = { revisao:'↻', confusao:'◎', aula:'≡', musica:'♪', adaptativo:'◉', 'escuta-guiada':'♫' };
  const doneKey = 'harmonic-daily-' + new Date().toLocaleDateString('en-CA');
  let done = [];
  try { done = JSON.parse(sessionStorage.getItem(doneKey) || '[]'); } catch (_) {}
  app.innerHTML = `<div class="view">${header('plano de hoje')}
    <section class="hero">
      <h1>Plano de hoje<br><span class="orange">~${totalMin} minutos</span></h1>
      <p>Professor nível ${nivel.nivel}/5 — ${esc(nivel.justificativa)}
      A ordem importa: revisar antes de esquecer, separar a confusão, aprender o novo e aplicar em música.</p>
      <div class="wave" aria-hidden="true">${waveBars()}</div>
    </section>
    <div class="grid" style="margin-top:18px">
      ${plano.map((b, i) => `<div class="menu-item" style="--accent:${done.includes(i) ? '#34d399' : '#ff7a1a'}">
        <div class="ico">${done.includes(i) ? '✓' : (icones[b.tipo] || '♫')}</div>
        <div style="flex:1"><h3>${i+1}. ${esc(b.titulo)} <span class="tiny">· ~${b.minutos} min</span></h3>
        <p>${esc(b.desc)}</p></div>
        <button class="btn ${done.includes(i) ? 'ghost' : 'primary'} small-btn" data-daily="${i}">
          ${done.includes(i) ? 'Refazer' : 'Começar'}</button>
      </div>`).join('')}
    </div>
    ${done.length >= plano.length
      ? `<div class="card center" style="margin-top:16px;border-color:rgba(52,211,153,.5)">
          <h3>Dia fechado.</h3>
          <p class="small" style="margin-top:6px">A consolidação acontece no descanso.
          Amanhã o plano se remonta com teus dados novos.</p></div>`
      : `<p class="tiny center" style="margin-top:16px">Um bloco de cada vez. Voltar aqui marca o passo feito.</p>`}
    <button class="btn ghost block" id="daily-stats" style="margin-top:16px">↗ Ver minha evolução</button>
  </div>`;
  bindHeader();
  app.querySelectorAll('[data-daily]').forEach(b => b.onclick = () => {
    const i = Number(b.dataset.daily);
    if (!done.includes(i)) {
      done.push(i);
      try { sessionStorage.setItem(doneKey, JSON.stringify(done)); } catch (_) {}
    }
    go(plano[i].rota.name, plano[i].rota.params);
  });
  document.getElementById('daily-stats').onclick = () => go('progresso');
}

// ---------- ESTATÍSTICAS ----------
function viewStats() {
  const s = ST.S();
  const days = Array.from({length: 14}, (_, i) => {
    const d = new Date(Date.now() - (13 - i) * 864e5);
    const k = d.toISOString().slice(0,10);
    return { label: `${d.getDate()}/${d.getMonth()+1}`, min: Math.round((s.days[k] || 0) / 60) };
  });
  const maxMin = Math.max(1, ...days.map(d => d.min));
  const totalAnswers = [1,2,3,4,5,6,7].reduce((a,d) => a + s.degrees[d].seen, 0);
  const totalCorrect = [1,2,3,4,5,6,7].reduce((a,d) => a + s.degrees[d].correct, 0);
  const byType = Object.entries(s.byType || {})
    .map(([k,v]) => ({ k, pct: v.seen ? Math.round(100*v.correct/v.seen) : 0, seen: v.seen }))
    .filter(x => x.seen >= 3).sort((a,b) => b.pct - a.pct);
  const byKey = Object.entries(s.byKey || {})
    .map(([k,v]) => ({ name: T.keyById(k).name, pct: v.seen ? Math.round(100*v.correct/v.seen) : 0, seen: v.seen }))
    .filter(x => x.seen >= 3).sort((a,b) => a.pct - b.pct);
  const confs = Object.entries(s.confusions || {})
    .map(([k,n]) => { const [a,b] = k.split('>').map(Number); return { a, b, n }; })
    .sort((x,y) => y.n - x.n).slice(0, 5);
  const TYPE_NAMES = { compare:'Comparação', function:'Funções', recognition:'Reconhecimento',
    anticipation:'Antecipação', interval:'Intervalos', bass:'Baixo', cadence:'Cadências',
    curso:'Curso dos graus', diagnostico:'Teste de nível', cantar:'Canta a fundamental',
    ditado:'Ditado melódico', path:'Caminhos', application:'Louvor & pop' };
  app.innerHTML = `<div class="view">${header('estatísticas')}
    <h1>Teu ouvido em números</h1>
    <div class="grid cols3" style="margin-top:18px">
      <div class="card center"><div class="stat-num">${Math.round(s.totalSeconds/60)}</div>
        <div class="stat-label">minutos treinados</div></div>
      <div class="card center"><div class="stat-num">${totalAnswers}</div>
        <div class="stat-label">respostas dadas</div></div>
      <div class="card center"><div class="stat-num">${totalAnswers ? Math.round(100*totalCorrect/totalAnswers) : 0}%</div>
        <div class="stat-label">precisão geral</div></div>
    </div>
    <h2>Últimos 14 dias</h2>
    <div class="card">
      <div style="display:flex;align-items:flex-end;gap:5px;height:110px">
        ${days.map(d => `<div style="flex:1;text-align:center">
          <div style="height:${Math.max(3, Math.round(84*d.min/maxMin))}px;border-radius:6px 6px 2px 2px;
            background:linear-gradient(180deg,var(--orange2),var(--orange));
            ${d.min ? '' : 'opacity:.18'}"></div>
          <div class="tiny" style="margin-top:5px">${d.label}</div>
          <div class="tiny">${d.min ? d.min + 'm' : ''}</div></div>`).join('')}
      </div>
      <p class="tiny" style="margin-top:10px">Consistência vence intensidade: barra todo dia,
      mesmo pequena, é o padrão de quem desenvolve ouvido de verdade.</p>
    </div>
    ${byType.length ? `<h2>Precisão por tipo de treino</h2>
    <div class="card"><div class="bars">
      ${byType.map(t => `<div class="bar-row" style="grid-template-columns:1fr 120px 64px">
        <span>${TYPE_NAMES[t.k] || t.k}</span>
        <div class="bar-track"><div class="bar-fill ${t.pct<55?'low':''}" style="width:${t.pct}%"></div></div>
        <span class="small">${t.pct}% · ${t.seen}</span></div>`).join('')}
    </div></div>` : ''}
    ${confs.length ? `<h2>Confusões mais frequentes</h2>
    <div class="card"><div class="grid" style="gap:9px">
      ${confs.map(c => `<div class="row" style="justify-content:space-between">
        <span>Ouviu <strong>${T.degreeInfo(c.a).roman}</strong>, respondeu <strong>${T.degreeInfo(c.b).roman}</strong></span>
        <span class="chip">${c.n}×</span></div>`).join('')}
    </div>
    <button class="btn ghost block" id="stats-conf" style="margin-top:14px">
      ◎ Treinar a confusão principal: ${T.degreeInfo(confs[0].a).roman} × ${T.degreeInfo(confs[0].b).roman}</button>
    </div>` : ''}
    ${byKey.length ? `<h2>Tonalidades que mais te pegam</h2>
    <div class="card"><div class="bars">
      ${byKey.slice(0,6).map(k => `<div class="bar-row" style="grid-template-columns:1fr 120px 64px">
        <span>${k.name}</span>
        <div class="bar-track"><div class="bar-fill ${k.pct<55?'low':''}" style="width:${k.pct}%"></div></div>
        <span class="small">${k.pct}% · ${k.seen}</span></div>`).join('')}
    </div></div>` : ''}
    ${s.sessions.length ? `<h2>Últimas sessões</h2>
    <div class="card"><div class="grid" style="gap:9px">
      ${[...s.sessions].slice(-8).reverse().map(x => `<div class="row" style="justify-content:space-between">
        <span>${esc(x.type)} <span class="tiny">· ${new Date(x.date).toLocaleDateString('pt-BR')}</span></span>
        <span class="small">${x.total ? `${x.correct}/${x.total} · ` : ''}${fmtMin(x.seconds)}</span></div>`).join('')}
    </div></div>` : ''}
  </div>`;
  bindHeader();
  const sc = document.getElementById('stats-conf');
  if (sc) sc.onclick = () => go('exercicio', { type:'confusion', a: confs[0].a, b: confs[0].b });
}

// ---------- OUVIDO DE MÚSICO: inversões, tensões, modulação, melodia, afinação, BPM, EQ ----------
function genInversion() {
  const root = 53 + Math.floor(Math.random() * 12);
  const minor = Math.random() < 0.4;
  const triad = minor ? [0,3,7] : [0,4,7];
  const inv = Math.floor(Math.random() * 3);
  const notes = triad.map(i => root + i);
  const rotated = [...notes.slice(inv), ...notes.slice(0, inv).map(n => n + 12)];
  const bassNote = notes[inv] - 12;
  const names = ['Estado fundamental', '1ª inversão', '2ª inversão'];
  const bassNames = ['fundamental no baixo', 'terça no baixo', 'quinta no baixo'];
  return {
    prompt: 'Que inversão é essa?',
    sub: `Acorde de ${T.midiName(root)} ${minor ? 'menor' : 'maior'}. O segredo tá no baixo: quem tá embaixo manda na sensação.`,
    play: () => { A.ensureCtx(); stopAudio();
      A.playChord({ notes: rotated, bass: bassNote }, { instrument:'piano', dur: 2.4 }); },
    answers: names.map((n,i) => ({ value:i, label:n, sub:bassNames[i] })),
    correct: [inv],
    explain: () => `Era ${names[inv].toLowerCase()} — ${bassNames[inv]} (${T.midiName(notes[inv])}). ` +
      (inv === 0 ? 'Baixo e fundamental juntos: máximo repouso.'
        : inv === 1 ? 'Terça no baixo: o acorde anda, sensação de passagem — I/3–IV é clássico de hino.'
        : 'Quinta no baixo: instável, pede resolução — o I/5 antes do V no final do hino.'),
    record: {},
  };
}
const TENSIONS = [
  { id:'sus2', name:'sus2', iv:[0,2,7], feel:'Aberto e flutuante, sem terça pra dizer maior/menor.' },
  { id:'sus4', name:'sus4', iv:[0,5,7], feel:'Suspenso pedindo pra cair na terça — o acorde da espera no louvor.' },
  { id:'add9', name:'add9', iv:[0,4,7,14], feel:'Brilho moderno por cima da tríade, cor de adoração contemporânea.' },
  { id:'9', name:'9 (dominante com nona)', iv:[0,4,7,10,14], feel:'Tensão rica de jazz e bossa, V9 resolvendo.' },
  { id:'maj9', name:'7M(9)', iv:[0,4,7,11,14], feel:'Sofisticação total: bossa, neo-soul, louvor refinado.' },
  { id:'min9', name:'m9', iv:[0,3,7,10,14], feel:'Melancolia chique, ii9 de bossa.' },
  { id:'6', name:'6 (maior com sexta)', iv:[0,4,7,9], feel:'Doçura vintage, final de samba e bossa.' },
  { id:'min6', name:'m6', iv:[0,3,7,9], feel:'Menor com luz estranha, cor de tango e jazz manouche.' },
];
function genTension() {
  const root = 48 + Math.floor(Math.random() * 14);
  const q = T.rand(TENSIONS);
  const others = T.shuffle(TENSIONS.filter(x => x.id !== q.id)).slice(0, 3);
  return {
    prompt: 'Que tensão/extensão é essa?',
    sub: `Fundamental em ${T.midiName(root)}. Ouve a nota que sobra por cima da tríade — ela é a assinatura.`,
    play: () => { A.ensureCtx(); stopAudio();
      A.playChord({ notes: q.iv.map(i => root + i), bass: root - 12 },
        { instrument: T.rand(['piano','guitar']), dur: 2.4 }); },
    answers: T.shuffle([q, ...others]).map(o => ({ value:o.id, label:o.name })),
    correct: [q.id],
    explain: () => `Era ${T.midiName(root)}${q.name}. ${q.feel}`,
    record: {},
  };
}
function genModulation() {
  const key = randomKey();
  const shift = T.rand([0, 1, 1, 2, -2]);
  const prog = [1,4,5,1];
  const playProg = (tonic, when0) => {
    const k = { ...key, tonic };
    prog.forEach((d, i) => {
      const ch = T.chordFor(k, d);
      A.playChord(ch, { when: when0 + i * 1.15, dur: 1.2, instrument:'piano' });
    });
  };
  const labels = { '0':'Não mudou de tom', '1':'Subiu meio tom', '2':'Subiu um tom', '-2':'Desceu um tom' };
  return {
    prompt: 'O refrão repetiu… mudou de tom?',
    sub: `Primeira vez em ${key.name}. A segunda é a subida clássica do final — ou pegadinha.`,
    play: () => { A.ensureCtx(); stopAudio();
      const t = A.now() + 0.08;
      playProg(key.tonic, t);
      playProg(key.tonic + shift, t + prog.length * 1.15 + 0.7);
      return sleep((prog.length * 2 * 1.15 + 1.6) * 1000); },
    answers: Object.entries(labels).map(([v,l]) => ({ value:Number(v), label:l })),
    correct: [shift],
    explain: () => shift === 0
      ? 'Não mudou nada — mesma tonalidade. Cuidado com a expectativa: nem todo refrão final sobe.'
      : `${labels[String(shift)]}: de ${key.name} pra ${T.NOTE_NAMES[((key.tonic + shift) % 12 + 12) % 12]} maior. ` +
        'É o truque mais antigo do louvor e da sofrência pra levantar a energia sem mudar a música.',
    record: {},
  };
}
function genMelodyOverHarmony() {
  const key = randomKey();
  const chordDegree = T.rand([1,4,5,6,2]);
  const melodyDegree = 1 + Math.floor(Math.random() * 7);
  const s = settings();
  return {
    prompt: 'Qual grau é a nota da melodia?',
    sub: `Acorde ${T.degreeInfo(chordDegree).roman} segurando em ${key.name}, e uma nota cantando por cima. ` +
      'É assim que se tira melodia com harmonia junto.',
    play: () => { A.ensureCtx(); stopAudio();
      const ch = T.chordFor(key, chordDegree, { seventh: s.seventh });
      A.playChord(ch, { instrument:'pad', dur: 3.2 });
      const mel = key.tonic + 12 + [0,2,4,5,7,9,11][melodyDegree - 1];
      A.playNote(mel, { instrument:'piano', when: A.now() + 0.55, dur: 2.2, gain: 1.25 });
      A.playNote(mel, { instrument:'piano', when: A.now() + 2.0, dur: 1.6, gain: 1.1 });
      return sleep(3600); },
    answers: degreeAnswers([1,2,3,4,5,6,7]),
    correct: [melodyDegree],
    explain: () => `A melodia era o grau ${T.degreeInfo(melodyDegree).roman} (${SOLFEGE[melodyDegree]}) ` +
      `sobre o ${T.degreeInfo(chordDegree).roman}. ${T.degreeInfo(melodyDegree).feel}`,
    record: { degree: melodyDegree },
  };
}
function genTuning() {
  const midi = 55 + Math.floor(Math.random() * 17);
  const cents = T.rand([0, 0, 18, -18, 35, -35, 50, -50]);
  const verdict = cents === 0 ? 'afinada' : cents > 0 ? 'alta' : 'baixa';
  return {
    prompt: 'A segunda nota tá afinada, alta ou baixa?',
    sub: `Referência ${T.midiName(midi)}, depois a mesma nota pra conferir — ouvido de quem afina violão e voz.`,
    play: () => { A.ensureCtx(); stopAudio();
      A.playNote(midi, { instrument:'piano', dur: 1.5, gain: 1.15 });
      A.playNote(midi, { instrument:'piano', when: A.now() + 1.7, dur: 1.8, gain: 1.15, cents });
      return sleep(3700); },
    answers: [
      { value:'baixa', label:'Baixa (bemol)', sub:'abaixo do tom' },
      { value:'afinada', label:'Afinada', sub:'no centro' },
      { value:'alta', label:'Alta (sustenida)', sub:'acima do tom' },
    ],
    correct: [verdict],
    explain: () => cents === 0
      ? 'Afinada no centro. Quando não há batimento nem estranheza, é isso.'
      : `Tava ${Math.abs(cents)} cents ${cents > 0 ? 'alta' : 'baixa'} — ${Math.abs(cents) <= 20
          ? 'desvio fino, nível de afinação de estúdio.' : 'desvio claro, qualquer ouvido de músico pega.'} ` +
        'Cem cents = um semitom; cantor bom mora dentro de ±25.',
    record: {},
  };
}
function genBpm() {
  const bpm = T.rand([60,72,80,90,100,112,120,132,140]);
  const options = T.shuffle([bpm, bpm + T.rand([12,16,-14]), bpm + T.rand([24,-22,28]), bpm + T.rand([-30,36])])
    .map(v => Math.max(40, Math.min(180, v)));
  const uniq = [...new Set(options)];
  return {
    prompt: 'Quantos BPM tem esse clique?',
    sub: 'Oito batidas. Conta junto e sente o andamento no corpo — baterista e regente vivem disso.',
    play: () => { A.ensureCtx(); stopAudio();
      const beat = 60 / bpm;
      for (let i = 0; i < 8; i++)
        A.playNote(i % 4 === 0 ? 96 : 84, { instrument:'piano',
          when: A.now() + 0.08 + i * beat, dur: 0.16, gain: 1.2 });
      return sleep((8 * beat + 0.5) * 1000); },
    answers: uniq.sort((a,b)=>a-b).map(v => ({ value:v, label:`${v} bpm`,
      sub: v < 76 ? 'lento / adoração' : v < 108 ? 'moderado' : v < 128 ? 'animado' : 'rápido / baião' })),
    correct: [bpm],
    explain: () => `Era ${bpm} bpm. Referências: 60 = um por segundo, 72 = adoração, ` +
      '100 = pop moderado, 120 = dois por segundo, 132 = baião.',
    record: {},
  };
}
const EQ_BANDS = [
  { f:100, name:'100 Hz', desc:'grave / peso do bumbo' },
  { f:250, name:'250 Hz', desc:'corpo / lama' },
  { f:500, name:'500 Hz', desc:'médio grave / caixa' },
  { f:1000, name:'1 kHz', desc:'médio / presença da voz' },
  { f:2000, name:'2 kHz', desc:'ataque / inteligibilidade' },
  { f:4000, name:'4 kHz', desc:'brilho / aspereza' },
  { f:8000, name:'8 kHz', desc:'ar / chiado do prato' },
];
function genEq() {
  const band = T.rand(EQ_BANDS);
  const others = T.shuffle(EQ_BANDS.filter(b => b.f !== band.f)).slice(0, 3);
  return {
    prompt: 'Que faixa foi reforçada no ruído?',
    sub: 'Golden ears de estúdio: ruído rosa com um reforço escondido. Onde ele mora?',
    play: () => { A.ensureCtx(); stopAudio(); A.playNoiseBand(band.f); return sleep(2600); },
    answers: T.shuffle([band, ...others]).sort((a,b)=>a.f-b.f)
      .map(b => ({ value:b.f, label:b.name, sub:b.desc })),
    correct: [band.f],
    explain: () => `Era ${band.name} — ${band.desc}. Técnico de som e produtor reconhecem faixa ` +
      'assim, sem olhar o analisador. Treina com música depois: onde tá sobrando?',
    record: {},
  };
}

// ---------- LEITURA CANTADA (sight-singing) ----------
function viewSightSinging() {
  const meuSeq = viewSeq, vivo = () => meuSeq === viewSeq;
  let stream = null, analyser = null, raf = null, listening = false;
  let key = null, melody = [], pos = 0, hits = 0, results = [], round = 0;
  app.innerHTML = `<div class="view">${header('leitura cantada')}
    <section class="hero">
      <h1>Leitura <span class="orange">cantada</span></h1>
      <p>O inverso do ditado: tu <strong style="color:var(--text)">vê</strong> os graus e canta sem ouvir antes.
      A cadência dá a casa, o resto é audiation — ouvir por dentro antes de abrir a boca.
      É a prova clássica de conservatório.</p>
      <div class="wave" aria-hidden="true">${waveBars()}</div>
    </section>
    <div class="card center" style="margin-top:16px;padding:28px 20px">
      <div class="stat-label" id="ss-status">Pronto quando tu tiver</div>
      <div class="seq" id="ss-slots" style="min-height:84px"></div>
      <p class="small" id="ss-hint">Precisa do microfone liberado e, se der, fone.
      Canta grau por grau, o app avança sozinho. Antes de cada nota, ouve ela por dentro.</p>
      <div id="ss-feedback"></div>
      <button class="btn primary block" id="ss-start" style="margin-top:20px">
        ▶ Nova frase pra cantar</button>
      <button class="btn ghost block" id="ss-reveal" style="margin-top:12px" disabled>
        Não consegui: ouvir a frase</button>
    </div>
  </div>`;
  bindHeader();
  const $ = id => document.getElementById(id);
  const scaleNote = (k,d) => k.tonic + [0,2,4,5,7,9,11][d-1];
  const cleanup = () => { listening = false;
    if (raf) cancelAnimationFrame(raf);
    if (stream) { stream.getTracks().forEach(t=>t.stop()); stream = null; } };
  async function ensureMic() {
    if (stream) return true;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio:{
        echoCancellation:false, noiseSuppression:false, autoGainControl:false } });
      const ctx = A.ensureCtx();
      const src = ctx.createMediaStreamSource(stream);
      analyser = ctx.createAnalyser(); analyser.fftSize = 2048;
      src.connect(analyser); return true;
    } catch(_) { return false; }
  }
  function renderSlots() {
    $('ss-slots').innerHTML = melody.map((d,i) => {
      const done = i < results.length, current = i === pos && !done;
      return `<div class="slot ${done?'filled':''}"
        style="${current?'border-style:solid;border-color:var(--orange);color:var(--orange2);transform:translateY(-4px) scale(1.05)':''}
               ${done?`border-color:${results[i]?'var(--good)':'var(--bad)'}`:''}">
        ${T.degreeInfo(d).roman}<small>${SOLFEGE[d]}${done?(results[i]?' ✓':' ✗'):''}</small></div>`;
    }).join('');
  }
  async function newRound() {
    cleanup(); round++; pos = 0; hits = 0; results = [];
    key = randomKey();
    melody = genMelody(4 + (round > 3 ? 1 : 0), [1,2,3,4,5,6,7]);
    $('ss-feedback').innerHTML = '';
    $('ss-start').disabled = true; $('ss-reveal').disabled = true;
    $('ss-status').textContent = `Frase ${round} · ${key.name} — ouvindo a casa…`;
    renderSlots();
    A.ensureCtx(); stopAudio();
    const anchor = [1,4,5,1].map(d => T.chordFor(key,d));
    currentSeq = A.playSequence(anchor, { bpm:96, beatsPerChord:2, instrument:'piano', bass:true });
    await currentSeq.promise;
    if (!vivo()) return;
    $('ss-reveal').disabled = false;
    askNote();
  }
  function askNote() {
    if (pos >= melody.length) return finish();
    renderSlots();
    $('ss-status').textContent =
      `Canta o grau ${T.degreeInfo(melody[pos]).roman} (${SOLFEGE[melody[pos]]}) — nota ${pos+1} de ${melody.length} ♪`;
    listenNote();
  }
  function listenNote() {
    listening = true;
    const samples = [], buf = new Float32Array(analyser.fftSize), t0 = Date.now();
    const tick = () => {
      if (!listening) return;
      analyser.getFloatTimeDomainData(buf);
      const hz = detectPitch(buf, A.ensureCtx().sampleRate);
      if (hz > 70 && hz < 1200) samples.push(69 + 12*Math.log2(hz/440));
      if (Date.now() - t0 < 2700) { raf = requestAnimationFrame(tick); return; }
      listening = false;
      if (samples.length < 10) {
        $('ss-status').textContent = 'Não ouvi direito — chega perto do microfone e canta de novo';
        setTimeout(()=>{ if (vivo()) listenNote(); }, 900);
        return;
      }
      const byClass = {};
      for (const m of samples) { const c=((Math.round(m)%12)+12)%12; (byClass[c]||=[]).push(m); }
      const sungClass = Number(Object.entries(byClass).sort((a,b)=>b[1].length-a[1].length)[0][0]);
      const tonicClass = ((key.tonic%12)+12)%12;
      const semis = ((sungClass-tonicClass)%12+12)%12;
      const sungDegree = [0,2,4,5,7,9,11].indexOf(semis)+1;
      const expected = melody[pos], hit = sungDegree === expected;
      if (hit) hits++;
      results.push(hit); buzz(hit);
      ST.recordAnswer({ degree:expected, answered:sungDegree||null, correct:hit, type:'leitura' });
      A.playNote(scaleNote(key,expected), { instrument:'piano', dur:0.7, gain:hit?0.85:1.1 });
      pos++; renderSlots();
      setTimeout(()=>{ if (vivo()) askNote(); }, 800);
    };
    tick();
  }
  function finish() {
    cleanup();
    $('ss-start').disabled = false; $('ss-start').textContent = '▶ Nova frase';
    $('ss-reveal').disabled = true;
    const perfect = hits === melody.length;
    ST.recordSession({ type:'Leitura cantada', seconds:45, correct:hits, total:melody.length });
    $('ss-status').textContent = perfect ? 'Leitura perfeita! ♫' : `${hits} de ${melody.length} notas`;
    $('ss-feedback').innerHTML = `<div class="feedback ${perfect?'good':'bad'}">
      <strong>${perfect ? 'Tu ouviu por dentro antes de cantar. Isso é audiation.'
        : 'Onde errou, o grau não tava claro por dentro ainda.'}</strong>
      <p style="margin-top:6px">Frase: ${melody.map(d=>SOLFEGE[d]).join(' – ')} em ${key.name}.
      ${perfect ? 'Sobe o desafio: frases mais longas vêm aí.'
        : 'Canta a escala da tonalidade antes da próxima frase pra recarregar o mapa.'}</p>
      <button class="btn ghost small-btn" id="ss-play" style="margin-top:10px">▶ Ouvir a frase certa</button></div>`;
    document.getElementById('ss-play').onclick = playPhrase;
    renderSlots();
  }
  function playPhrase() {
    stopAudio();
    melody.forEach((d,i)=>A.playNote(scaleNote(key,d),
      { instrument:'piano', when:A.now()+0.05+i*0.62, dur:1.0, gain:1.1 }));
  }
  $('ss-start').onclick = async () => {
    A.ensureCtx();
    if (!await ensureMic()) { toast('Leitura cantada precisa do microfone liberado.'); return; }
    newRound();
  };
  $('ss-reveal').onclick = () => { listening = false; if (raf) cancelAnimationFrame(raf);
    playPhrase(); setTimeout(()=>{ if (vivo() && pos<melody.length) askNote(); },
      melody.length*620+700); };
  const obs = new MutationObserver(()=>{ if (route.name!=='leitura'){ cleanup(); obs.disconnect(); } });
  obs.observe(app,{childList:true});
}

// ---------- MÉTRICA + DOMINANTES SECUNDÁRIAS / EMPRÉSTIMO ----------
function genMeter() {
  const meters = [
    { id:'4/4', name:'4/4', beats:4, sub:2, desc:'O compasso do pop, do louvor e do forró: quatro tempos, forte no 1.' },
    { id:'3/4', name:'3/4 (valsa)', beats:3, sub:2, desc:'Um-dois-três, um-dois-três: valsa, hino antigo e modão.' },
    { id:'6/8', name:'6/8', beats:2, sub:3, desc:'Dois balanços de três: adoração lenta e balada que embala.' },
    { id:'2/4', name:'2/4', beats:2, sub:2, desc:'Marcha e baião acelerado: um-dois, um-dois, sem descanso.' },
  ];
  const m = T.rand(meters);
  const bpmBeat = m.id === '6/8' ? 132 : 96; // subdivisão constante
  const totalSubs = m.beats * m.sub * 2;
  return {
    prompt: 'Que compasso é esse?',
    sub: 'Conta os tempos fortes: onde o ciclo recomeça? O acento entrega a métrica.',
    play: () => { A.ensureCtx(); stopAudio();
      const sub = 60 / bpmBeat;
      for (let i = 0; i < totalSubs; i++) {
        const strong = i % m.sub === 0;
        const barStart = i % (m.beats * m.sub) === 0;
        A.playNote(barStart ? 96 : strong ? 88 : 79,
          { instrument:'piano', when: A.now() + 0.08 + i * sub, dur: 0.16,
            gain: barStart ? 1.3 : strong ? 1.0 : 0.55 });
        if (barStart) A.playNote(48, { instrument:'bass',
          when: A.now() + 0.08 + i * sub, dur: 0.5, gain: 0.9 });
      }
      return sleep((totalSubs * sub + 0.6) * 1000); },
    answers: meters.map(x => ({ value:x.id, label:x.name })),
    correct: [m.id],
    explain: () => `Era ${m.name}. ${m.desc}`,
    record: {},
  };
}
function genSecondary() {
  const key = randomKey();
  const cases = [
    { id:'V/V', name:'V/V (dominante da dominante)',
      chords: () => [T.chordFor(key,1), rawChord(key.tonic+2,[0,4,7,10]), T.chordFor(key,5), T.chordFor(key,1)],
      desc:'O acorde maior com sétima um tom acima da tônica que empurra pro V — tempero de hino e sertanejo.' },
    { id:'V/vi', name:'V/vi (dominante da relativa menor)',
      chords: () => [T.chordFor(key,1), rawChord(key.tonic+4,[0,4,7,10]), T.chordFor(key,6), T.chordFor(key,4)],
      desc:'Dominante emprestada pra cair no vi com força — a virada emotiva do refrão.' },
    { id:'bVII', name:'♭VII (empréstimo modal)',
      chords: () => [T.chordFor(key,1), rawChord(key.tonic+10,[0,4,7]), T.chordFor(key,4), T.chordFor(key,1)],
      desc:'Acorde maior meio tom abaixo da oitava, vindo do mixolídio: som de rock e louvor moderno.' },
    { id:'iv', name:'iv (subdominante menor emprestada)',
      chords: () => [T.chordFor(key,1), T.chordFor(key,4), rawChord(key.tonic+5,[0,3,7]), T.chordFor(key,1)],
      desc:'O IV que escurece virando iv antes de voltar pra casa — lágrima garantida em balada.' },
    { id:'normal', name:'Nada emprestado (campo puro)',
      chords: () => [T.chordFor(key,1), T.chordFor(key,4), T.chordFor(key,5), T.chordFor(key,1)],
      desc:'Pegadinha: I–IV–V–I limpo, sem nenhum acorde de fora. Nem tudo tem tempero.' },
  ];
  const c = T.rand(cases);
  const others = T.shuffle(cases.filter(x => x.id !== c.id)).slice(0, 3);
  return {
    prompt: 'Que acorde de fora entrou na progressão?',
    sub: `Base em ${key.name}. Um dos acordes não pertence ao campo maior — ou é pegadinha.`,
    play: () => { A.ensureCtx(); stopAudio();
      currentSeq = A.playSequence(c.chords(),
        { bpm: 72, beatsPerChord: 3, instrument:'piano', bass: true });
      return currentSeq.promise; },
    answers: T.shuffle([c, ...others]).map(o => ({ value:o.id, label:o.name })),
    correct: [c.id],
    explain: () => `Era ${c.name}. ${c.desc}`,
    record: {},
  };
}
function rawChord(root, iv) {
  return { notes: iv.map(i => root + i), bass: root - 12 };
}

render();

// ---------- ESCOLA COMPLETA: microfone, ditado, ritmo, ferramentas,
// trilha, jornal e videoaulas com mascote ----------

const lsGet = (k, padrao) => { try { return JSON.parse(localStorage.getItem(k)) ?? padrao; } catch (_) { return padrao; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };

// Microfone compartilhado (nota/acorde/afinador/toque o grau)
function abrirMic(aoAnalisar) {
  let stream = null, raf = null, vivo = true;
  const parar = () => { vivo = false; if (raf) cancelAnimationFrame(raf);
    if (stream) stream.getTracks().forEach(t => t.stop()); };
  (async () => {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: {
        echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    } catch (_) { aoAnalisar(null); return; }
    if (!vivo) { parar(); return; }
    const ctx = A.ensureCtx();
    const src = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser(); analyser.fftSize = 4096;
    analyser.smoothingTimeConstant = 0.55;
    src.connect(analyser);
    const tempo = new Float32Array(analyser.fftSize);
    const freqDb = new Float32Array(analyser.frequencyBinCount);
    const tick = () => {
      if (!vivo) return;
      analyser.getFloatTimeDomainData(tempo);
      analyser.getFloatFrequencyData(freqDb);
      const mags = new Float32Array(freqDb.length);
      for (let i = 0; i < freqDb.length; i++) mags[i] = Math.pow(10, freqDb[i] / 20);
      aoAnalisar({ buf: tempo, mags, sampleRate: ctx.sampleRate, fftSize: analyser.fftSize });
      raf = requestAnimationFrame(tick);
    };
    tick();
  })();
  const obs = new MutationObserver(() => {
    if (!['mic', 'ferramentas'].includes(route.name)) { parar(); obs.disconnect(); }
  });
  obs.observe(app, { childList: true });
  return parar;
}

function viewMic() {
  let modo = route.params.modo || 'nota'; // nota | acorde | grau | afinador
  let pararMic = null, alvo = null, keyAlvo = null, acertosGrau = 0, tentativasGrau = 0;
  let ultimaLeitura = 0;
  app.innerHTML = `<div class="view">${header('microfone')}
    <h1>Toca aí que eu digo</h1>
    <p style="margin:8px 0 16px">O microfone ouve teu instrumento ou tua voz e diz a nota,
    o acorde — ou confere se tu tocou o grau pedido. Ambiente silencioso e um instrumento
    de cada vez: com banda junto, ele se perde, e eu não vou fingir que não.</p>
    <div class="row" style="flex-wrap:wrap;gap:8px" role="group" aria-label="Modo do microfone">
      ${[['nota','Que nota é essa?'],['acorde','Que acorde é esse?'],['grau','Toque o grau'],['afinador','Afinador']]
        .map(([m, l]) => `<button class="chip ${modo === m ? 'on' : ''}" data-modo="${m}" aria-pressed="${modo === m}">${l}</button>`).join('')}
    </div>
    <div class="card center" style="margin-top:18px;padding:28px 20px">
      <div class="stat-label" id="mic-status">Microfone desligado</div>
      <div class="timer-big" id="mic-leitura" style="min-height:1.2em">—</div>
      <p class="small" id="mic-detalhe">Liga o microfone e toca uma nota firme, perto do aparelho.</p>
      <div class="afinador" id="mic-afinador" style="display:${modo === 'afinador' || modo === 'nota' ? 'block' : 'none'}">
        <div class="afinador-escala"><span class="afinador-centro"></span><span class="afinador-agulha"></span></div>
        <div class="afinador-leitura" id="mic-cents">— cents</div>
      </div>
      <div id="mic-feedback" aria-live="polite"></div>
      <button class="btn primary block" id="mic-ligar" style="margin-top:18px">Ligar o microfone</button>
      ${modo === 'grau' ? '<button class="btn ghost block" id="mic-novo-grau" style="margin-top:10px">Pedir outro grau</button>' : ''}
    </div>
    <p class="tiny center" style="margin-top:14px" id="mic-placar"></p>
  </div>`;
  bindHeader();
  const $ = id => document.getElementById(id);
  app.querySelectorAll('[data-modo]').forEach(b => b.onclick = () => go('mic', { modo: b.dataset.modo }));

  const novoAlvo = () => {
    keyAlvo = randomKey(); alvo = T.rand([1, 4, 5, 6, 2]);
    $('mic-status').textContent = `Em ${keyAlvo.name}: toca o grau ${T.degreeInfo(alvo).roman} (${T.chordName(keyAlvo, alvo)})`;
    $('mic-detalhe').textContent = 'Toca o acorde inteiro ou só a fundamental. Segura firme por um segundo.';
    $('mic-feedback').innerHTML = '';
  };
  if (modo === 'grau') {
    novoAlvo();
    $('mic-novo-grau').onclick = novoAlvo;
  }

  $('mic-ligar').onclick = () => {
    if (pararMic) { pararMic(); pararMic = null;
      $('mic-ligar').textContent = 'Ligar o microfone';
      $('mic-status').textContent = 'Microfone desligado'; return; }
    A.ensureCtx();
    $('mic-status').textContent = 'Pedindo permissão do microfone…';
    let estavel = null, estavelDesde = 0, julgado = false;
    pararMic = abrirMic(dados => {
      if (!dados) { $('mic-status').textContent = 'Microfone não liberado';
        $('mic-detalhe').textContent = 'Sem permissão não tem como ouvir. Libera o microfone nas configurações do navegador/app e tenta de novo.';
        pararMic = null; $('mic-ligar').textContent = 'Ligar o microfone'; return; }
      $('mic-ligar').textContent = 'Desligar o microfone';
      const agora = Date.now();
      if (agora - ultimaLeitura < 90) return; // ~11 leituras/s: estável e leve
      ultimaLeitura = agora;
      const hz = MIC.detectPitchMic(dados.buf, dados.sampleRate);
      const nota = hz > 0 ? MIC.freqToNote(hz) : null;
      if (modo === 'nota' || modo === 'afinador') {
        if (!nota) { $('mic-leitura').textContent = '—';
          $('mic-detalhe').textContent = 'Não ouvi altura clara. Nota firme, perto do microfone, sem ruído junto.';
          return; }
        $('mic-leitura').textContent = nota.nome + nota.oitava;
        $('mic-status').textContent = `${hz.toFixed(1)} Hz`;
        $('mic-cents').textContent = `${nota.cents > 0 ? '+' : ''}${nota.cents} cents ${Math.abs(nota.cents) <= 5 ? '· afinado' : nota.cents < 0 ? '· baixo' : '· alto'}`;
        const af = $('mic-afinador');
        af.style.setProperty('--afinador-pos', `${50 + nota.cents}%`);
        af.className = 'afinador ' + (Math.abs(nota.cents) <= 5 ? 'afinado' : nota.cents < 0 ? 'baixo' : 'alto');
        $('mic-detalhe').textContent = Math.abs(nota.cents) <= 5
          ? 'No centro. É assim que a nota tem que soar.'
          : `Aperta ou afrouxa até a agulha centrar: ${Math.abs(nota.cents)} cents ${nota.cents < 0 ? 'abaixo' : 'acima'} do ${nota.nome}.`;
        return;
      }
      // acorde / grau: espectro -> chroma -> acorde
      const chroma = MIC.chromaFromSpectrum(dados.mags, dados.sampleRate, dados.fftSize);
      const acorde = MIC.detectChord(chroma);
      if (!acorde) {
        if (modo === 'acorde') { $('mic-leitura').textContent = '—';
          $('mic-detalhe').textContent = 'Ainda não deu pra fechar um acorde. Toca as notas juntas, firme, sem abafar.'; }
        estavel = null; return;
      }
      if (modo === 'acorde') {
        $('mic-leitura').textContent = acorde.nome;
        $('mic-status').textContent = `Confiança ${Math.round(acorde.confianca * 100)}%`;
        $('mic-detalhe').textContent = acorde.alternativas.length > 1
          ? `Também poderia ser ${acorde.alternativas.slice(1).map(a => a.nome).join(' ou ')} — inversão e nota dobrada confundem qualquer ouvido de máquina.`
          : 'Leitura limpa.';
        return;
      }
      // grau: exige ~700ms estável antes de julgar
      const chave = acorde.root + ':' + acorde.qualidade;
      if (chave !== estavel) { estavel = chave; estavelDesde = agora; julgado = false; return; }
      if (julgado || agora - estavelDesde < 700) return;
      julgado = true; tentativasGrau++;
      const raizAlvo = ((T.degreeRoot(keyAlvo, alvo) % 12) + 12) % 12;
      const notaSolta = nota && ((nota.midi % 12) + 12) % 12 === raizAlvo;
      const hit = acorde.root === raizAlvo || notaSolta;
      if (hit) acertosGrau++;
      ST.recordAnswer({ degree: alvo, correct: hit, type: 'mic-grau' });
      buzz(hit);
      $('mic-leitura').textContent = acorde.nome;
      $('mic-feedback').innerHTML = `<div class="feedback ${hit ? 'good' : 'bad'}">
        <strong>${hit ? `Isso: ${T.degreeInfo(alvo).roman} em ${keyAlvo.name}.` : `Ouvi ${acorde.nome} — o pedido era ${T.degreeInfo(alvo).roman} (${T.chordName(keyAlvo, alvo)}) em ${keyAlvo.name}.`}</strong>
        <p style="margin-top:6px">${esc(T.degreeInfo(alvo).feel)}</p></div>`;
      $('mic-placar').textContent = `${acertosGrau} de ${tentativasGrau} graus certos pelo microfone.`;
      setTimeout(() => { if (route.name === 'mic' && modo === 'grau') novoAlvo(); }, 2600);
    });
  };
}

// Ditado melódico completo (montar nota por nota)
function viewDitadoCompleto() {
  const meuSeq = viewSeq, vivo = () => meuSeq === viewSeq;
  let nivel = route.params.nivel || 1, key = null, frase = null, resposta = [], corrigido = false;
  app.innerHTML = `<div class="view">${header('ditado melódico')}
    <h1>Ditado melódico completo</h1>
    <p style="margin:8px 0 16px">A casa toca primeiro, depois uma frase de verdade.
    Tu monta a frase nota por nota nos graus — pode ouvir de novo inteira ou por trecho.</p>
    <div class="row" style="flex-wrap:wrap;gap:8px" role="group" aria-label="Nível do ditado">
      ${[1,2,3,4,5].map(n => `<button class="chip ${nivel === n ? 'on' : ''}" data-nivel="${n}" aria-pressed="${nivel === n}">Nível ${n}</button>`).join('')}
    </div>
    <div class="card center" style="margin-top:18px;padding:26px 20px">
      <div class="stat-label" id="dc-status">Pronto quando tu tiver</div>
      <div class="seq" id="dc-slots" style="min-height:70px"></div>
      <div id="dc-pauta"></div>
      <div class="answers" id="dc-teclas" style="grid-template-columns:repeat(auto-fit,minmax(64px,1fr))"></div>
      <div class="row" style="margin-top:14px;flex-wrap:wrap">
        <button class="btn ghost small-btn" id="dc-apagar">Apagar última</button>
        <button class="btn ghost small-btn" id="dc-trecho1">Ouvir 1ª metade</button>
        <button class="btn ghost small-btn" id="dc-trecho2">Ouvir 2ª metade</button>
      </div>
      <div id="dc-feedback" aria-live="polite"></div>
      <button class="btn primary block" id="dc-start" style="margin-top:18px">Ouvir a frase</button>
      <button class="btn teal block" id="dc-corrigir" style="margin-top:10px" disabled>Corrigir meu ditado</button>
    </div>
  </div>`;
  bindHeader();
  const $ = id => document.getElementById(id);
  const notaDoGrau = g => key.tonic + [0,2,4,5,7,9,11][g - 1] + 12;
  app.querySelectorAll('[data-nivel]').forEach(b => b.onclick = () =>
    go('ditado-completo', { nivel: Number(b.dataset.nivel) }));
  function renderSlots(resultado) {
    if (!frase) { $('dc-slots').innerHTML = ''; return; }
    $('dc-slots').innerHTML = frase.graus.map((g, i) => {
      const r = resposta[i];
      const cor = resultado ? (resultado.porPosicao[i] ? 'var(--good)' : 'var(--bad)') : '';
      return `<div class="slot ${r ? 'filled' : ''}" ${cor ? `style="border-color:${cor}"` : ''}>
        ${resultado ? T.degreeInfo(g).roman : (r ? T.degreeInfo(r).roman : '?')}
        <small>${resultado ? (resultado.porPosicao[i] ? 'certo' : 'tu pôs ' + (r ? T.degreeInfo(r).roman : '—')) : 'nota ' + (i + 1)}</small></div>`;
    }).join('');
    $('dc-teclas').innerHTML = (frase.pool || [1,2,3,4,5,6,7]).map(g =>
      `<button class="answer" data-grau="${g}" ${corrigido ? 'disabled' : ''}>
        <span class="big" style="font-size:1.05rem">${T.degreeInfo(g).roman}</span>
        <span class="sub">${SOLFEGE[g]}</span></button>`).join('');
    $('dc-teclas').querySelectorAll('[data-grau]').forEach(b => b.onclick = () => {
      if (resposta.length >= frase.graus.length) return;
      const g = Number(b.dataset.grau);
      resposta.push(g);
      A.ensureCtx(); A.playNote(notaDoGrau(g), { instrument: 'piano', dur: 0.9 });
      $('dc-corrigir').disabled = resposta.length < frase.graus.length;
      renderSlots();
    });
  }
  async function tocarFrase(graus, comAncora) {
    A.ensureCtx(); stopAudio();
    if (comAncora) {
      currentSeq = A.playSequence([1,4,5,1].map(d => T.chordFor(key, d)),
        { bpm: 96, beatsPerChord: 2, instrument: 'piano', bass: true });
      await currentSeq.promise;
    }
    graus.forEach((g, i) => A.playNote(notaDoGrau(g),
      { instrument: 'piano', when: A.now() + 0.05 + i * (60 / frase.bpm), dur: 1.1 }));
    await sleep(graus.length * (60 / frase.bpm) * 1000 + 500);
  }
  $('dc-start').onclick = async () => {
    if (!frase || corrigido) {
      key = randomKey(); frase = ESC.gerarDitado({ nivel });
      resposta = []; corrigido = false;
      $('dc-feedback').innerHTML = ''; $('dc-pauta').innerHTML = '';
      $('dc-corrigir').disabled = true;
      $('dc-start').textContent = 'Ouvir a frase de novo';
    }
    $('dc-status').textContent = `Frase de ${frase.graus.length} notas em ${key.name} · nível ${nivel}`;
    renderSlots();
    await tocarFrase(frase.graus, true);
    if (!vivo()) return;
    $('dc-status').textContent = 'Agora monta a frase nos graus, na ordem.';
  };
  const trecho = (a, b) => () => frase
    ? tocarFrase(ESC.trecho(frase.graus, a(), b()), false)
    : toast('Primeiro ouve a frase inteira — depois os trechos liberam.');
  $('dc-trecho1').onclick = trecho(() => 0, () => Math.ceil(frase.graus.length / 2));
  $('dc-trecho2').onclick = trecho(() => Math.floor(frase.graus.length / 2), () => frase.graus.length);
  $('dc-apagar').onclick = () => { resposta.pop(); $('dc-corrigir').disabled = true; renderSlots(); };
  $('dc-corrigir').onclick = () => {
    const r = ESC.corrigirDitado(frase.graus, resposta);
    corrigido = true;
    ST.recordSession({ type: 'Ditado completo', seconds: 60, correct: r.acertos, total: r.total });
    buzz(r.pct >= 70);
    renderSlots(r);
    $('dc-pauta').innerHTML = `<div style="margin:14px 0">${ESC.pautaSVG(frase.graus.map(notaDoGrau), { clave: 'sol' })}</div>
      <p class="tiny">A frase na pauta: ${frase.graus.map(g => T.degreeInfo(g).roman).join(' – ')} em ${key.name}.</p>`;
    $('dc-feedback').innerHTML = `<div class="feedback ${r.pct >= 70 ? 'good' : 'bad'}">
      <strong>${r.acertos} de ${r.total} notas no lugar (${r.pct}%).</strong>
      <p style="margin-top:6px">${esc(r.feedback)}</p></div>`;
    $('dc-start').textContent = 'Nova frase';
    $('dc-corrigir').disabled = true;
  };
}

// Leitura rítmica: padrão com figuras, bater de volta com metrônomo
function viewRitmoLeitura() {
  const meuSeq = viewSeq, vivo = () => meuSeq === viewSeq;
  let nivel = route.params.nivel || 1, padrao = null, toques = [], aceitando = false, inicioMs = 0;
  app.innerHTML = `<div class="view">${header('leitura rítmica')}
    <h1>Leitura rítmica</h1>
    <p style="margin:8px 0 16px">O padrão aparece escrito e toca com contagem.
    Depois tu bate de volta no tambor, junto com o metrônomo — o app mede teu tempo batida a batida.</p>
    <div class="row" style="flex-wrap:wrap;gap:8px" role="group" aria-label="Nível de ritmo">
      ${[1,2,3,4,5].map(n => `<button class="chip ${nivel === n ? 'on' : ''}" data-nivel="${n}" aria-pressed="${nivel === n}">Nível ${n}</button>`).join('')}
    </div>
    <div class="card center" style="margin-top:18px;padding:26px 20px">
      <div class="stat-label" id="rl-status">Pronto quando tu tiver</div>
      <div class="seq" id="rl-slots" style="min-height:64px"></div>
      <p class="small" id="rl-figuras"></p>
      <div class="metronomo-pulso" id="rl-pulso" aria-hidden="true"><span class="pulso-ponto"></span></div>
      <button class="play-orb" id="rl-pad" aria-label="Bater" style="width:140px;height:140px;font-size:1.1rem">Bater</button>
      <div id="rl-feedback" aria-live="polite"></div>
      <button class="btn primary block" id="rl-start" style="margin-top:16px">Ouvir o padrão</button>
    </div>
  </div>`;
  bindHeader();
  const $ = id => document.getElementById(id);
  app.querySelectorAll('[data-nivel]').forEach(b => b.onclick = () =>
    go('ritmo-leitura', { nivel: Number(b.dataset.nivel) }));
  const clique = (quando, forte) => A.playNote(forte ? 96 : 84,
    { instrument: 'piano', when: A.now() + quando, dur: 0.16, gain: 1.15 });
  function renderPadrao() {
    const totalSlots = Math.round(padrao.duracaoBeats * padrao.subdivisao);
    $('rl-slots').innerHTML = Array.from({ length: totalSlots }, (_, i) => {
      const beat = i / padrao.subdivisao;
      const tem = padrao.tempos.some(t => Math.abs(t - beat) < 0.01);
      return `<div class="slot" style="min-width:36px;padding:12px 2px;font-size:1rem;
        ${tem ? 'border-style:solid;border-color:var(--orange);color:var(--orange2)' : ''}">
        ${tem ? '●' : '·'}<small>${Number.isInteger(beat) ? Math.floor(beat) + 1 : ''}</small></div>`;
    }).join('');
    $('rl-figuras').textContent = `${padrao.compasso} · ${padrao.bpm} bpm · figuras: ${ESC.figurasPadrao(padrao).join(', ')}`;
  }
  $('rl-start').onclick = async () => {
    A.ensureCtx(); stopAudio();
    padrao = ESC.gerarPadraoRitmo({ nivel }); toques = []; aceitando = false;
    $('rl-feedback').innerHTML = '';
    renderPadrao();
    const beatMs = 60000 / padrao.bpm;
    const beatsCompasso = ESC.BEATS_COMPASSO[padrao.compasso] || 4;
    $('rl-status').textContent = 'Contagem… ouve o padrão';
    $('rl-start').disabled = true;
    for (let i = 0; i < beatsCompasso; i++) clique(i * beatMs / 1000, i === 0);
    const t0 = beatsCompasso * beatMs / 1000;
    padrao.tempos.forEach(t => clique(t0 + t * beatMs / 1000, t === 0));
    await sleep((t0 + padrao.duracaoBeats * beatMs / 1000) * 1000 + 400);
    if (!vivo()) return; // saiu da tela durante o padrão
    // tua vez: contagem de novo e o relógio começa no tempo 1
    $('rl-status').textContent = 'Contagem… prepara pra bater';
    for (let i = 0; i < beatsCompasso; i++) {
      clique(i * beatMs / 1000, i === 0);
      setTimeout(() => { const p = $('rl-pulso'); if (!p || !vivo()) return;
        p.classList.add('batida'); if (i === 0) p.classList.add('acentuada');
        setTimeout(() => p.classList.remove('batida', 'acentuada'), 140); }, i * beatMs);
    }
    await sleep(beatsCompasso * beatMs);
    if (!vivo()) return;
    inicioMs = Date.now(); aceitando = true;
    $('rl-status').textContent = `Bate as ${padrao.tempos.length} batidas no lugar`;
    setTimeout(() => { if (aceitando && vivo()) julgar(); },
      padrao.duracaoBeats * beatMs + 900);
  };
  $('rl-pad').onclick = () => {
    A.ensureCtx(); clique(0, toques.length === 0);
    if (!aceitando) return;
    toques.push(Date.now() - inicioMs);
    if (toques.length >= padrao.tempos.length + 2) julgar();
  };
  function julgar() {
    if (!aceitando) return;
    aceitando = false;
    $('rl-start').disabled = false;
    $('rl-start').textContent = 'Próximo padrão';
    const r = ESC.corrigirRitmo(padrao.tempos, toques, padrao.bpm, 140, { offsetMs: 0 });
    ST.recordSession({ type: 'Leitura rítmica', seconds: 45, correct: r.acertos, total: r.total });
    buzz(r.pct >= 70);
    $('rl-status').textContent = `${r.acertos} de ${r.total} batidas no tempo`;
    $('rl-feedback').innerHTML = `<div class="feedback ${r.pct >= 70 ? 'good' : 'bad'}">
      <strong>${r.pct >= 70 ? 'Tempo firme.' : 'Ainda atravessando — normal no começo.'}</strong>
      <p style="margin-top:6px">${esc(r.feedback)}</p>
      <p class="tiny" style="margin-top:6px">Desvios: ${r.porBatida.map(b => b.erroMs == null ? 'faltou' : Math.round(b.erroMs) + 'ms').join(' · ')}</p></div>`;
  }
}

// Ferramentas do músico
function viewFerramentas() {
  const aba = ['metronomo','afinador','tom','transpositor','campo','piano']
    .includes(route.params.ferramenta) ? route.params.ferramenta : 'metronomo';
  app.innerHTML = `<div class="view">${header('ferramentas')}
    <h1>Ferramentas do músico</h1>
    <p style="margin:8px 0 16px">O que tu precisa no ensaio, sem sair do app.</p>
    <div class="ferramenta-grade" role="group" aria-label="Ferramentas">
      ${[['No ensaio', [['metronomo','Metrônomo','Andamento, compasso e subdivisão'],
         ['afinador','Afinador','Cromático, com cents'],
         ['tom','Tom de referência','Nota pra afinar de ouvido']]],
         ['Estudar e transpor', [['transpositor','Transpositor de cifra','Cola a cifra, muda o tom'],
         ['campo','Campo harmônico','Toca cada grau do tom'],
         ['piano','Piano','Teclado tocável']]]]
        .map(([grupo, itens]) => `<div style="grid-column:1/-1"><h2 style="margin:6px 0 2px">${grupo}</h2></div>` +
          itens.map(([id, nome, desc]) => `<button class="ferramenta-item ${aba === id ? 'on' : ''}" data-ferr="${id}" aria-pressed="${aba === id}">
          <strong>${nome}</strong><span>${desc}</span></button>`).join('')).join('')}
    </div>
    <div id="ferr-corpo" style="margin-top:20px"></div>
  </div>`;
  bindHeader();
  app.querySelectorAll('[data-ferr]').forEach(b => b.onclick = () =>
    go('ferramentas', { ferramenta: b.dataset.ferr }));
  const corpo = document.getElementById('ferr-corpo');
  if (aba === 'metronomo') ferrMetronomo(corpo);
  else if (aba === 'afinador') corpo.innerHTML = `<div class="card center" style="padding:28px 20px">
    <p>Abre o afinador cromático no microfone: nota, Hz e desvio em cents.</p>
    <button class="btn primary" id="ferr-afinador" style="margin-top:14px">Abrir afinador</button></div>`;
  else if (aba === 'tom') ferrTom(corpo);
  else if (aba === 'transpositor') ferrTranspositor(corpo);
  else if (aba === 'campo') ferrCampo(corpo);
  else if (aba === 'piano') ferrPiano(corpo);
  const af = document.getElementById('ferr-afinador');
  if (af) af.onclick = () => go('mic', { modo: 'afinador' });
}
function ferrMetronomo(corpo) {
  let bpm = 80, compasso = '4/4', subdiv = 1, tocando = false, timer = null, passo = 0;
  corpo.innerHTML = `<div class="card center" style="padding:26px 20px">
    <div class="metronomo-pulso" id="met-pulso" aria-hidden="true"><span class="pulso-ponto"></span></div>
    <div class="timer-big" id="met-bpm">80</div>
    <p class="small">bpm · <span id="met-nome">andante</span></p>
    <input type="range" id="met-slider" min="30" max="240" value="80" style="width:100%;margin:16px 0" aria-label="Andamento em bpm">
    <div class="row" style="justify-content:center;flex-wrap:wrap;gap:8px">
      ${['2/4','3/4','4/4','6/8'].map(c => `<button class="chip ${c === compasso ? 'on' : ''}" data-comp="${c}">${c}</button>`).join('')}
    </div>
    <div class="row" style="justify-content:center;flex-wrap:wrap;gap:8px;margin-top:10px">
      ${[[1,'sem subdivisão'],[2,'colcheias'],[3,'tercinas'],[4,'semicolcheias']]
        .map(([n, l]) => `<button class="chip ${n === subdiv ? 'on' : ''}" data-sub="${n}">${l}</button>`).join('')}
    </div>
    <button class="btn primary block" id="met-play" style="margin-top:18px">Ligar metrônomo</button>
    <button class="btn ghost block" id="met-tap" style="margin-top:10px">Tap tempo: bate aqui no andamento</button>
  </div>`;
  const $ = id => document.getElementById(id);
  const nomeBpm = b => b < 60 ? 'largo' : b < 76 ? 'adagio' : b < 108 ? 'andante' : b < 132 ? 'moderato' : b < 168 ? 'allegro' : 'presto';
  const atualiza = () => { $('met-bpm').textContent = bpm; $('met-nome').textContent = nomeBpm(bpm);
    $('met-slider').value = bpm; if (tocando) reinicia(); };
  $('met-slider').oninput = e => { bpm = ESC.bpmValido(Number(e.target.value)); atualiza(); };
  corpo.querySelectorAll('[data-comp]').forEach(b => b.onclick = () => {
    compasso = b.dataset.comp;
    corpo.querySelectorAll('[data-comp]').forEach(x => x.classList.toggle('on', x === b));
    if (tocando) reinicia();
  });
  corpo.querySelectorAll('[data-sub]').forEach(b => b.onclick = () => {
    subdiv = Number(b.dataset.sub);
    corpo.querySelectorAll('[data-sub]').forEach(x => x.classList.toggle('on', x === b));
    if (tocando) reinicia();
  });
  function reinicia() {
    clearInterval(timer); passo = 0;
    const beats = ESC.BEATS_COMPASSO[compasso] || 4;
    const totalPassos = beats * subdiv;
    const intervalo = 60000 / bpm / subdiv;
    const bater = () => {
      const tempo = Math.floor(passo / subdiv);
      const ehSub = passo % subdiv !== 0;
      A.playNote(tempo === 0 && !ehSub ? 96 : ehSub ? 76 : 84,
        { instrument: 'piano', dur: 0.14, gain: ehSub ? 0.55 : 1.1 });
      const p = $('met-pulso');
      if (p) { p.classList.toggle('batida', !ehSub);
        p.classList.toggle('acentuada', tempo === 0 && !ehSub); }
      passo = (passo + 1) % totalPassos;
    };
    bater();
    timer = setInterval(bater, intervalo);
  }
  $('met-play').onclick = () => {
    A.ensureCtx(); tocando = !tocando;
    $('met-play').textContent = tocando ? 'Desligar metrônomo' : 'Ligar metrônomo';
    if (tocando) reinicia(); else { clearInterval(timer);
      const p = $('met-pulso'); if (p) p.classList.remove('batida', 'acentuada'); }
  };
  let taps = [];
  $('met-tap').onclick = () => {
    const agora = Date.now();
    taps = taps.filter(t => agora - t < 2500); taps.push(agora);
    if (taps.length >= 3) {
      const intervalos = taps.slice(1).map((t, i) => t - taps[i]);
      bpm = ESC.bpmValido(Math.round(60000 / (intervalos.reduce((a, b) => a + b, 0) / intervalos.length)));
      atualiza();
      $('met-tap').textContent = `Tap tempo: ${bpm} bpm — continua batendo pra ajustar`;
    } else {
      $('met-tap').textContent = `Tap tempo: bate mais ${3 - taps.length}x no andamento…`;
    }
  };
  const obs = new MutationObserver(() => {
    // sai da rota OU troca de ferramenta (mesma rota, corpo novo): sem isso
    // o metrônomo continua clicando fantasma por cima da outra ferramenta
    if (route.name !== 'ferramentas' || !document.getElementById('met-pulso')) {
      clearInterval(timer); obs.disconnect();
    }
  });
  obs.observe(app, { childList: true });
}
function ferrTom(corpo) {
  corpo.innerHTML = `<div class="card" style="padding:24px 20px">
    <p class="small" style="margin-bottom:14px">Toca a nota de referência e afina teu instrumento contra ela, de ouvido.</p>
    <div class="answers" style="grid-template-columns:repeat(auto-fit,minmax(64px,1fr))">
      ${T.NOTE_SHORT.map((n, pc) => `<button class="answer" data-pc="${pc}">
        <span class="big" style="font-size:1rem">${n}</span><span class="sub">${T.NOTE_NAMES[pc]}</span></button>`).join('')}
    </div></div>`;
  corpo.querySelectorAll('[data-pc]').forEach(b => b.onclick = () => {
    A.ensureCtx(); stopAudio();
    A.playNote(60 + Number(b.dataset.pc), { instrument: 'organ', dur: 3.2, gain: 1.05 });
  });
}
function ferrTranspositor(corpo) {
  corpo.innerHTML = `<div class="card" style="padding:24px 20px">
    <label class="stat-label" for="trans-entrada">Cola a cifra aqui</label>
    <textarea id="trans-entrada" rows="6" style="width:100%;margin-top:10px;font-family:monospace"
      placeholder="C        G/B      Am&#10;Santo, santo, santo é o Senhor&#10;F        C/E      G"></textarea>
    <div class="row" style="margin-top:14px;flex-wrap:wrap;gap:8px;align-items:center">
      <span class="small">Transpor:</span>
      ${[-2,-1,1,2].map(n => `<button class="chip" data-semi="${n}">${n > 0 ? '+' : ''}${n} semitom${Math.abs(n) > 1 ? 's' : ''}</button>`).join('')}
      <label class="small"><input type="checkbox" id="trans-bemol"> preferir bemol</label>
    </div>
    <label class="stat-label" for="trans-saida" style="margin-top:16px;display:block">Resultado</label>
    <textarea id="trans-saida" rows="6" readonly style="width:100%;margin-top:10px;font-family:monospace"></textarea>
    <p class="tiny" style="margin-top:10px">Só token que é acorde válido transpõe; a letra fica intacta.
    Acorde solto "A" sempre transpõe (é Lá) — se era artigo da letra, confere no resultado.</p>
  </div>`;
  const entrada = document.getElementById('trans-entrada');
  const saida = document.getElementById('trans-saida');
  let semi = 0;
  const atualiza = () => { saida.value = ESC.transporCifra(entrada.value, semi,
    { preferirBemol: document.getElementById('trans-bemol').checked }); };
  entrada.oninput = atualiza;
  document.getElementById('trans-bemol').onchange = atualiza;
  corpo.querySelectorAll('[data-semi]').forEach(b => b.onclick = () => {
    semi += Number(b.dataset.semi); atualiza();
    toast(`Transposto ${semi > 0 ? '+' : ''}${semi} semitons no total`);
  });
}
function ferrCampo(corpo) {
  let tonica = 0, modo = 'maior';
  const render = () => {
    const campo = ESC.campoHarmonico(tonica, modo);
    corpo.innerHTML = `<div class="card" style="padding:24px 20px">
      <div class="row" style="flex-wrap:wrap;gap:8px">
        ${T.NOTE_SHORT.map((n, pc) => `<button class="chip ${pc === tonica ? 'on' : ''}" data-tonica="${pc}">${n}</button>`).join('')}
      </div>
      <div class="row" style="flex-wrap:wrap;gap:8px;margin-top:10px">
        <button class="chip ${modo === 'maior' ? 'on' : ''}" data-modo-campo="maior">Maior</button>
        <button class="chip ${modo === 'menor' ? 'on' : ''}" data-modo-campo="menor">Menor (V maior)</button>
      </div>
      <div class="answers" style="grid-template-columns:repeat(auto-fit,minmax(96px,1fr))">
        ${campo.map(g => `<button class="answer" data-grau-campo="${g.grau}">
          <span class="big" style="font-size:1rem">${esc(g.romano)}</span>
          <span class="sub">${esc(g.acorde)} · ${esc(g.funcao)}</span></button>`).join('')}
      </div>
      <button class="btn primary block" id="campo-volta" style="margin-top:16px">Ouvir a volta I–vi–IV–V neste tom</button>
    </div>`;
    corpo.querySelectorAll('[data-tonica]').forEach(b => b.onclick = () => { tonica = Number(b.dataset.tonica); render(); });
    corpo.querySelectorAll('[data-modo-campo]').forEach(b => b.onclick = () => { modo = b.dataset.modoCampo; render(); });
    const tocarGrau = grau => {
      const g = campo[grau - 1];
      const notas = g.notasPc.map((pc, i) => 60 + ((pc - tonica + 12) % 12) + (i > 0 && pc < g.notasPc[0] ? 0 : 0));
      A.ensureCtx(); stopAudio();
      A.playChord({ notes: notas.map(n => n + (tonica > 6 ? -12 : 0)), bass: 48 + tonica },
        { instrument: settings().instrument, dur: 2.4 });
    };
    corpo.querySelectorAll('[data-grau-campo]').forEach(b => b.onclick = () =>
      tocarGrau(Number(b.dataset.grauCampo)));
    document.getElementById('campo-volta').onclick = () => {
      A.ensureCtx(); stopAudio();
      const graus = modo === 'maior' ? [1, 6, 4, 5] : [1, 6, 3, 7];
      const chords = graus.map(gr => {
        const g = campo[gr - 1];
        return { notes: g.notasPc.map(pc => 60 + ((pc - tonica + 12) % 12)), bass: 48 + g.rootPc };
      });
      currentSeq = A.playSequence(chords, { bpm: 76, beatsPerChord: 4,
        instrument: settings().instrument, bass: true });
    };
  };
  render();
}
function ferrPiano(corpo) {
  const inicio = 60, fim = 84; // Dó4 a Dó6
  const ehPreta = m => [1,3,6,8,10].includes(m % 12);
  corpo.innerHTML = `<div class="card" style="padding:24px 16px">
    <p class="small" style="margin-bottom:14px">Duas oitavas pra tirar melodia e conferir acorde. Toca na tela.</p>
    <div class="piano" role="group" aria-label="Piano de duas oitavas">
      ${Array.from({ length: fim - inicio + 1 }, (_, i) => inicio + i).map(m =>
        `<button class="${ehPreta(m) ? 'tecla-preta' : 'tecla-branca'}" data-midi="${m}"
          aria-label="${T.midiName(m)}">${m % 12 === 0 ? `<span>${T.midiShort(m)}</span>` : ''}</button>`).join('')}
    </div></div>`;
  corpo.querySelectorAll('[data-midi]').forEach(b => b.onclick = () => {
    A.ensureCtx();
    A.playNote(Number(b.dataset.midi), { instrument: 'piano', dur: 1.6 });
    b.classList.add('ativa'); setTimeout(() => b.classList.remove('ativa'), 220);
  });
}

// Trilha Escola Completa
const AULA_TRILHA_MAPA = {
  'leitura-pauta': 'leitura-clave-sol', 'leitura-claves': 'leitura-clave-fa',
  'leitura-ritmo': 'leitura-figuras-pausas', 'harmonia-graus': 'fund-escala-graus',
  'harmonia-campo-maior': 'campo-maior-setimas', 'harmonia-campo-menor': 'campo-menor-completo',
  'harmonia-cadencias': 'func-tres', 'cifras-basico': 'cifras-ler-cifra',
  'cifras-transposicao': 'cifras-transpor-capotraste', 'cifras-campo': 'cifras-graus-culto',
};
function cursoDaAula(aulaId) {
  for (const c of TODOS_CURSOS())
    if (aulasDe(c).some(a => a.id === aulaId)) return c.id;
  return null;
}
function viewEscola() {
  const feitas = new Set(lsGet('harmonic-trilha', []));
  const totalEtapas = ESC.TRILHA_ESCOLA.reduce((n, nv) => n + nv.etapas.length, 0);
  app.innerHTML = `<div class="view">${header('escola completa')}
    <h1>Escola Completa</h1>
    <p style="margin:8px 0 6px">O caminho de quem quer ser músico de verdade: ouvido, teoria,
    ritmo e leitura andando juntos, nível por nível. Marca a etapa quando fizer — sem pressa,
    sem pular fundamento.</p>
    <p class="small" style="margin-bottom:18px">${feitas.size} de ${totalEtapas} etapas feitas.</p>
    ${ESC.TRILHA_ESCOLA.map(nv => `
      <h2>Nível ${nv.nivel} · ${esc(nv.titulo)}</h2>
      <p class="small" style="margin-bottom:10px">${esc(nv.desc)}</p>
      <div class="grid">
      ${nv.etapas.map((et, i) => {
        const id = `${nv.nivel}-${i}`;
        return `<div class="menu-item" style="--accent:#c9ccd1">
          <button class="chip ${feitas.has(id) ? 'on' : ''}" data-feita="${id}"
            aria-pressed="${feitas.has(id)}" aria-label="Marcar etapa feita">${feitas.has(id) ? 'feita' : 'marcar'}</button>
          <div style="flex:1"><h3>${esc(et.label)}</h3>
          <p>${et.tipo === 'aula' ? 'Aula' : et.tipo === 'ferramenta' ? 'Ferramenta' : 'Exercício'}</p></div>
          <button class="btn ghost small-btn" data-etapa="${nv.nivel}:${i}">Abrir</button>
        </div>`;
      }).join('')}
      </div>`).join('')}
  </div>`;
  bindHeader();
  app.querySelectorAll('[data-feita]').forEach(b => b.onclick = () => {
    const id = b.dataset.feita;
    feitas.has(id) ? feitas.delete(id) : feitas.add(id);
    lsSet('harmonic-trilha', [...feitas]); render();
  });
  app.querySelectorAll('[data-etapa]').forEach(b => b.onclick = () => {
    const [nivel, idx] = b.dataset.etapa.split(':').map(Number);
    const et = ESC.TRILHA_ESCOLA.find(n => n.nivel === nivel).etapas[idx];
    if (et.tipo === 'aula') {
      const aulaId = AULA_TRILHA_MAPA[et.ref] || et.ref;
      const cursoId = cursoDaAula(aulaId);
      if (cursoId) go('aula', { cursoId, aulaId });
      else go('cursos');
    } else if (et.tipo === 'ferramenta') go('ferramentas');
    else goExercise(et.ref);
  });
}

// Jornal
function jornalEstado() {
  return lsGet('harmonic-jornal', { favoritos: [], lidos: [] });
}
function capaCardArtigo(a, estado) {
  const temaLabel = (JR.TEMAS_JORNAL.find(t => t.id === a.tema) || {}).label || a.tema;
  const lido = estado.lidos.includes(a.id), fav = estado.favoritos.includes(a.id);
  return `<button class="capa-card" data-artigo="${a.id}" style="--tema:${CP.COR_TEMA_JORNAL[a.tema] || '#ff7a00'}"
      aria-label="Ler artigo: ${esc(a.titulo)}${lido ? ' (já lido)' : ''}${fav ? ' (favorito)' : ''}">
    <span class="capa capa-video">${CP.capaVideoJornalSVG(a)}<span class="play-selo" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg></span></span>
    <span class="corpo">
      <span class="rodape"><span class="selo selo-tema">${esc(temaLabel)}</span>
      ${fav ? '<span class="selo ambar">Favorito</span>' : ''}${lido ? '<span class="selo contorno">Lido</span>' : ''}</span>
      <h3>${esc(a.titulo)}</h3>
      <p class="resumo">${esc(a.resumo)}</p>
      <span class="rodape"><span class="tiny">${a.demoAB ? 'Com comparação A/B sonora' : a.demo ? 'Com demonstração sonora' : 'Leitura rápida'}</span></span>
    </span></button>`;
}
function viewJornal() {
  const termo = route.params.termo || '', tema = route.params.tema || 'todos';
  const estado = jornalEstado();
  const doDia = JR.artigoDoDia(new Date().toISOString().slice(0, 10));
  const lista = JR.buscarArtigos(termo, tema);
  const visiveis = tema === 'favoritos' ? lista.filter(a => estado.favoritos.includes(a.id)) : lista;
  const hoje = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const mostrarManchete = !termo && tema === 'todos';
  app.innerHTML = `<div class="view">${header('jornal')}
    <section class="jornal-topo">
      <p class="kicker">Revista de curiosidades da música</p>
      <h1 class="masthead" style="margin-top:8px">JORN<span>A</span>L</h1>
      <div class="faixa-eq" aria-hidden="true" style="margin-top:14px">${CP.faixaEqSVG()}</div>
      <p>Harmonia negativa, o V que puxa pra casa, o meio tom que emociona —
      cada matéria com capa própria e demonstração sonora pra ouvir na hora.</p>
      <div class="linha-data"><span>${esc(hoje)}</span><span>${JR.ARTIGOS.length} matérias</span>
      <span>${estado.lidos.length} lida${estado.lidos.length === 1 ? '' : 's'} por ti</span></div>
    </section>
    ${mostrarManchete ? `<button class="manchete" data-artigo="${doDia.id}"
        aria-label="Artigo do dia: ${esc(doDia.titulo)}">
      <span class="capa capa-video">${CP.capaVideoJornalSVG(doDia)}<span class="play-selo" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg></span></span>
      <span class="corpo">
        <span class="selo">Manchete do dia</span>
        <h2>${esc(doDia.titulo)}</h2>
        <p class="resumo">${esc(doDia.resumo)}</p>
        <span class="ler">Ler e ouvir a matéria ›</span>
      </span></button>` : ''}
    <h2 class="sec-teal" style="margin-top:34px">${tema === 'favoritos' ? 'Teus favoritos' : termo ? 'Resultado da busca' : 'Todas as matérias'}</h2>
    <input type="search" id="jornal-busca" value="${esc(termo)}" placeholder="Buscar no jornal…"
      aria-label="Buscar artigos" style="width:100%;margin:4px 0 12px">
    <div class="row" style="flex-wrap:wrap;gap:8px;margin-bottom:18px" role="group" aria-label="Filtrar por tema">
      ${JR.TEMAS_JORNAL.map(t => `<button class="chip ${tema === t.id ? 'on' : ''}" data-tema="${t.id}" aria-pressed="${tema === t.id}">${esc(t.label)}</button>`).join('')}
      <button class="chip ${tema === 'favoritos' ? 'on' : ''}" data-tema="favoritos" aria-pressed="${tema === 'favoritos'}">Favoritos</button>
    </div>
    <div class="revista-grade">
      ${visiveis.map(a => capaCardArtigo(a, estado)).join('')
        || (tema === 'favoritos' && !termo
          ? '<div class="empty-state"><h3>Nenhum favorito ainda</h3><p>Abre uma matéria e toca em “Favoritar” — ela fica guardada aqui.</p></div>'
          : '<div class="empty-state"><h3>Nada por aqui</h3><p>Troca a busca ou o tema.</p></div>')}
    </div>
  </div>`;
  bindHeader();
  app.querySelectorAll('[data-artigo]').forEach(b => b.onclick = () =>
    go('artigo', { id: b.dataset.artigo }));
  app.querySelectorAll('[data-tema]').forEach(b => b.onclick = () =>
    go('jornal', { tema: b.dataset.tema, termo }));
  let buscaTimer = null;
  document.getElementById('jornal-busca').oninput = e => {
    clearTimeout(buscaTimer);
    buscaTimer = setTimeout(() => go('jornal', { tema, termo: e.target.value }), 450);
  };
}
function viewArtigo() {
  const artigo = JR.ARTIGOS.find(a => a.id === route.params.id) || JR.ARTIGOS[0];
  const estado = jornalEstado();
  if (!estado.lidos.includes(artigo.id)) { estado.lidos.push(artigo.id); lsSet('harmonic-jornal', estado); }
  const fav = estado.favoritos.includes(artigo.id);
  const demoBtn = (rotulo, ex, id) => ex ? `<button class="btn teal small-btn" id="${id}">Ouvir: ${esc(rotulo)}</button>` : '';
  const relacionadas = JR.ARTIGOS.filter(a => a.tema === artigo.tema && a.id !== artigo.id).slice(0, 2);
  const cenas = JR.roteiroArtigo(artigo);
  let cena = 0, tocando = false, mudo = false, terminou = false, geracao = 0;
  const icoPlay = '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>';
  const icoPause = '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4.5" width="4.5" height="15" rx="1"/><rect x="13.5" y="4.5" width="4.5" height="15" rx="1"/></svg>';
  app.innerHTML = `<div class="view">${header('jornal')}
    <button class="btn ghost small-btn" id="artigo-voltar">‹ Jornal</button>
    <div class="artigo-capa" style="margin-top:18px"><div class="capa">${CP.capaArtigoSVG(artigo)}</div></div>
    <article class="jornal-artigo">
      <p class="jornal-meta"><span class="selo selo-tema" style="--tema:${CP.COR_TEMA_JORNAL[artigo.tema] || '#ff7a00'}">${esc((JR.TEMAS_JORNAL.find(t => t.id === artigo.tema) || {}).label || artigo.tema)}</span>
      <span class="selo">Vídeo do Tom</span>${artigo.demoAB ? ' <span class="selo teal">Comparação A/B</span>' : ''}</p>
      <h1>${esc(artigo.titulo)}</h1>
      <p class="jornal-lead">${esc(artigo.resumo)}</p>
    </article>
    <h2 style="margin-top:28px">Assiste com o Tom</h2>
    <p class="small">Ele apresenta a matéria, explica e toca a demonstração no teclado, com as teclas acendendo junto. O texto completo vem logo abaixo.</p>
    <div class="va-palco" id="av-palco">
      <span class="selo va-selo-cena" id="av-selo-cena">Cena 1</span>
      <div class="va-cena">
        <div class="va-tom" id="av-mascote" aria-hidden="true"></div>
        <div class="va-quadro">
          <p class="kicker" id="av-kicker">Jornal · vídeo</p>
          <p class="va-destaque" id="av-destaque" style="margin-top:8px"></p>
          <div class="va-graus" id="av-graus" aria-label="Graus da demonstração"></div>
          <div class="va-pauta" id="av-pauta" aria-hidden="true"></div>
        </div>
      </div>
      <div class="va-teclado" id="av-teclado" aria-hidden="true"></div>
      <p class="va-legenda-bar" id="av-legenda" aria-live="polite"></p>
      <button class="va-play-grande" id="av-play-grande" aria-label="Assistir ao vídeo do artigo">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>
      </button>
    </div>
    <div class="va-controles">
      <div class="va-progresso-trilha" role="group" aria-label="Progresso do vídeo">
        ${cenas.map((c, i) => `<button class="va-segmento" data-av-segmento="${i}"
          aria-label="Ir pra cena ${i + 1}: ${esc(c.destaque)}"><span class="preenchido"></span></button>`).join('')}
      </div>
      <div class="va-botoes">
        <button class="va-btn" id="av-anterior" aria-label="Cena anterior"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="5" y="5" width="2.6" height="14" rx="1"/><path d="M19 5.5v13L9.5 12z"/></svg></button>
        <button class="va-btn principal" id="av-play" aria-label="Assistir">${icoPlay}</button>
        <button class="va-btn" id="av-proxima" aria-label="Próxima cena"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="16.4" y="5" width="2.6" height="14" rx="1"/><path d="M5 5.5v13L14.5 12z"/></svg></button>
        <span class="va-tempo" id="av-tempo"></span>
        <span class="spacer"></span>
        <button class="va-btn" id="av-mudo" aria-label="Narração ligada — tocar pra desligar" aria-pressed="false"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z" fill="currentColor" stroke="none"/><path d="M15.5 9.5a3.6 3.6 0 0 1 0 5M18 7a7 7 0 0 1 0 10"/></svg></button>
        <button class="va-btn" id="av-tela-cheia" aria-label="Tela cheia"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>
      </div>
      <p class="tiny" id="av-tela-aviso" style="margin-top:9px" hidden></p>
    </div>
    <article class="jornal-artigo" style="margin-top:30px">
      <h2 style="display:block;text-transform:none;letter-spacing:-.01em;font-size:1.35rem">A matéria completa</h2>
      ${artigo.corpo.map(par => `<p>${esc(par)}</p>`).join('')}
    </article>
    ${artigo.demo || artigo.demoAB ? `<div class="card stat-card" style="margin-top:20px">
      <h3>Ouve a demonstração de novo</h3>
      ${artigo.demo ? `<p class="small" style="margin:6px 0 12px">${esc(artigo.demo.descricao || artigo.demo.titulo || '')}</p>
        ${demoBtn(artigo.demo.titulo || 'demonstração', artigo.demo, 'artigo-demo')}` : ''}
      ${artigo.demoAB ? `<p class="small" style="margin:6px 0 12px">Compara os dois lados:</p>
        <div class="row" style="flex-wrap:wrap;gap:10px">
          ${demoBtn(artigo.demoAB.rotuloA || 'A', artigo.demoAB.a, 'artigo-demo-a')}
          ${demoBtn(artigo.demoAB.rotuloB || 'B', artigo.demoAB.b, 'artigo-demo-b')}
        </div>` : ''}
    </div>` : ''}
    <div class="row" style="margin-top:18px;flex-wrap:wrap;gap:10px">
      <button class="btn ghost" id="artigo-fav" aria-pressed="${fav}">${fav ? 'Favoritado' : 'Favoritar'}</button>
      ${artigo.treinar ? `<button class="btn primary" id="artigo-treinar">Treinar isso: ${esc(artigo.treinar.label)}</button>` : ''}
    </div>
    ${relacionadas.length ? `<h2 class="sec-teal">Continua lendo</h2>
    <div class="revista-grade">${relacionadas.map(a => capaCardArtigo(a, estado)).join('')}</div>` : ''}
  </div>`;
  bindHeader();
  const $ = id => document.getElementById(id);
  function atualizarControles() {
    if (!$('av-play')) return; // tela já trocou (observer chamou parar)
    $('av-play').innerHTML = tocando ? icoPause : icoPlay;
    $('av-play').setAttribute('aria-label', tocando ? 'Pausar' : terminou ? 'Assistir de novo' : cena > 0 ? 'Continuar' : 'Assistir');
    $('av-play-grande').hidden = tocando;
    $('av-anterior').disabled = cena === 0;
    $('av-tempo').textContent = `Cena ${cena + 1} / ${cenas.length}`;
    app.querySelectorAll('[data-av-segmento]').forEach((b, i) => {
      b.querySelector('.preenchido').style.width = i < cena || terminou ? '100%' : i === cena ? '55%' : '0';
    });
  }
  function montarQuadro(c) {
    if (!$('av-teclado')) return;
    const acordes = c.som ? acordesDoExemplo(c.som) : [];
    const faixa = CV.faixaTeclado(acordes.flatMap(a => a.notes));
    $('av-teclado').innerHTML = CV.tecladoSVG({ inicio: faixa.inicio, ativas: [] });
    $('av-teclado').dataset.inicio = faixa.inicio;
    $('av-pauta').innerHTML = CV.pautaCenaSVG([]);
    $('av-graus').innerHTML = CV.rotulosDoExemplo(c.som).map((r, i) =>
      `<span class="va-grau" data-av-grau="${i}">${esc(r)}</span>`).join('');
    $('av-destaque').textContent = c.destaque;
    $('av-kicker').textContent = c.som ? 'Demonstração sincronizada' : 'O Tom apresenta';
  }
  function acender(i, acorde) {
    if (!$('av-teclado')) return;
    const inicio = Number($('av-teclado').dataset.inicio || 48);
    const notas = (acorde && acorde.notes) || [];
    $('av-teclado').innerHTML = CV.tecladoSVG({ inicio, ativas: notas,
      baixo: acorde && notas.includes(acorde.bass) ? acorde.bass : null });
    $('av-pauta').innerHTML = CV.pautaCenaSVG(notas);
    app.querySelectorAll('[data-av-grau]').forEach(el => {
      const idx = Number(el.dataset.avGrau);
      el.classList.toggle('tocando', idx === i);
      el.classList.toggle('tocado', idx < i);
    });
  }
  function parar() {
    tocando = false; geracao++;
    stopAudio();
    VOZ.pararVoz();
    if ($('av-teclado')) {
      const inicio = Number($('av-teclado').dataset.inicio || 48);
      $('av-teclado').innerHTML = CV.tecladoSVG({ inicio, ativas: [] });
    }
    atualizarControles();
  }
  function mostrarCena() {
    if (!$('av-mascote')) return;
    const c = cenas[cena];
    $('av-mascote').innerHTML = VA.mascoteSVG(c.mascote || 'neutro');
    $('av-legenda').textContent = c.legenda;
    $('av-selo-cena').textContent = `Vídeo · cena ${cena + 1} de ${cenas.length}`;
    montarQuadro(c);
    atualizarControles();
  }
  async function falar(texto, minha) {
    if (mudo) return sleep(Math.min(2600, Math.max(900, texto.length * 32)));
    const r = await VOZ.falarTom(texto, { cancelado: () => minha !== geracao || !tocando });
    if (!r.falou && minha === geracao && tocando)
      await sleep(Math.min(3200, Math.max(1100, texto.length * 40))); // sem voz: tempo de leitura da legenda
    return r;
  }
  async function tocarCena() {
    const minha = ++geracao;
    const c = cenas[cena];
    mostrarCena();
    $('av-mascote').innerHTML = VA.mascoteSVG(c.som ? 'apontando' : 'falando');
    await falar(c.fala, minha);
    if (!tocando || minha !== geracao) return;
    if (c.som) {
      $('av-mascote').innerHTML = VA.mascoteSVG('ritmo');
      await playExemploAula(c.som, { onChord: (i, acorde) => {
        if (minha === geracao && tocando) acender(i, acorde);
      } });
      if (!tocando || minha !== geracao || !$('av-teclado')) return;
      const inicio = Number($('av-teclado').dataset.inicio || 48);
      $('av-teclado').innerHTML = CV.tecladoSVG({ inicio, ativas: [] });
    }
    if (cena < cenas.length - 1) { cena++; tocarCena(); }
    else { terminou = true; parar(); mostrarCena(); }
  }
  const alternarPlay = () => {
    if (tocando) { parar(); mostrarCena(); return; }
    if (terminou) { terminou = false; cena = 0; }
    A.ensureCtx(); tocando = true;
    atualizarControles();
    tocarCena();
  };
  $('av-play').onclick = alternarPlay;
  $('av-play-grande').onclick = alternarPlay;
  $('av-anterior').onclick = () => { parar(); terminou = false; cena = Math.max(0, cena - 1); mostrarCena(); };
  $('av-proxima').onclick = () => { parar(); terminou = false; cena = Math.min(cena + 1, cenas.length - 1); mostrarCena(); };
  app.querySelectorAll('[data-av-segmento]').forEach(b => b.onclick = () => {
    parar(); terminou = false; cena = Number(b.dataset.avSegmento); mostrarCena();
  });
  $('av-mudo').onclick = () => {
    mudo = !mudo;
    $('av-mudo').setAttribute('aria-pressed', String(mudo));
    $('av-mudo').setAttribute('aria-label', mudo ? 'Narração desligada — tocar pra ligar' : 'Narração ligada — tocar pra desligar');
    if (mudo) VOZ.pararVoz();
  };
  $('av-tela-cheia').onclick = async () => {
    const aviso = $('av-tela-aviso');
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if ($('av-palco').requestFullscreen) await $('av-palco').requestFullscreen();
      else throw new Error('sem fullscreen');
      aviso.hidden = true;
    } catch (_) {
      aviso.hidden = false;
      aviso.textContent = 'Este aparelho/navegador não deixou abrir tela cheia aqui. O vídeo continua normal nesta tela.';
    }
  };
  mostrarCena();
  const obs = new MutationObserver(() => {
    if (route.name !== 'artigo') { parar(); obs.disconnect(); }
  });
  obs.observe(app, { childList: true });
  document.getElementById('artigo-voltar').onclick = () => { parar(); go('jornal'); };
  app.querySelectorAll('[data-artigo]').forEach(b => b.onclick = () => { parar();
    go('artigo', { id: b.dataset.artigo }); });
  document.getElementById('artigo-fav').onclick = e => {
    const e2 = jornalEstado();
    const agoraFav = !e2.favoritos.includes(artigo.id);
    e2.favoritos = agoraFav
      ? [...e2.favoritos, artigo.id] : e2.favoritos.filter(x => x !== artigo.id);
    lsSet('harmonic-jornal', e2);
    e.currentTarget.textContent = agoraFav ? 'Favoritado' : 'Favoritar';
    e.currentTarget.setAttribute('aria-pressed', String(agoraFav));
  };
  const treinar = document.getElementById('artigo-treinar');
  if (treinar) treinar.onclick = () => { parar(); goExercise(artigo.treinar.type); };
  const ligaDemo = (id, ex) => { const b = document.getElementById(id);
    if (b && ex) b.onclick = () => playExemploAula(ex); };
  ligaDemo('artigo-demo', artigo.demo);
  if (artigo.demoAB) { ligaDemo('artigo-demo-a', artigo.demoAB.a); ligaDemo('artigo-demo-b', artigo.demoAB.b); }
}

// Videoaulas com o Tom: curtas (videoaulas.js) + longas em capítulos
// (videoaulas-longas-a/b.js). Pra adicionar aula longa nova: cria o objeto
// no mesmo formato {id,titulo,desc,duracaoMin,capitulos:[{titulo,cenas}],
// verificacao} num dos arquivos de longas (ou novo arquivo + import aqui e
// namespace no bundle) — o player achata capítulos em cenas sozinho.
const TODAS_VIDEOAULAS = () => [...VA.VIDEOAULAS, ...VALA.VIDEOAULAS_LONGAS_A, ...VALB.VIDEOAULAS_LONGAS_B, ...VALC.VIDEOAULAS_LONGAS_C];
function cenasDaAula(aula) {
  if (aula.cenas) return aula.cenas.map(c => ({ ...c, capitulo: null }));
  return (aula.capitulos || []).flatMap((cap, ci) =>
    cap.cenas.map(c => ({ ...c, capitulo: cap.titulo, capituloIdx: ci })));
}
function viewVideoaulas() {
  const vistas = new Set(lsGet('harmonic-videoaulas', []));
  const progresso = lsGet('harmonic-videoaula-progresso', {});
  const item = a => {
    const total = cenasDaAula(a).length;
    const salvo = progresso[a.id];
    const assistida = vistas.has(a.id);
    const pct = assistida ? 100 : salvo ? Math.min(100, Math.round(((salvo + 1) / total) * 100)) : 0;
    const selo = assistida ? 'Assistida' : salvo ? 'Continuar · cena ' + (salvo + 1)
      : a.capitulos ? a.capitulos.length + ' capítulos' : 'Aula curta';
    return `<button class="va-video-card" data-videoaula="${a.id}"
        aria-label="Assistir videoaula: ${esc(a.titulo)}${salvo && !assistida ? ', continuar da cena ' + (salvo + 1) : ''}">
      <span class="thumb" aria-hidden="true">${CP.capaVideoSVG(a)}
        <span class="va-selo-capa">${selo}</span>
        <span class="play-selo"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg></span>
        <span class="dur">±${a.duracaoMin} min</span>
        ${pct ? `<span class="va-progresso-capa"><span style="width:${pct}%"></span></span>` : ''}
      </span>
      <span class="corpo">
        <h3>${esc(a.titulo)}</h3>
        <span class="va-meta">Tom no teclado · ${total} cenas${a.capitulos ? ' · ' + a.capitulos.length + ' capítulos' : ''}</span>
      </span></button>`;
  };
  app.innerHTML = `<div class="view">${header('videoaulas')}
    <div class="tom-faixa" style="margin-top:0">
      <div class="tom-arte" aria-hidden="true">${VA.mascoteSVG('falando')}</div>
      <div>
        <p class="kicker teal">Videoaulas com o Tom</p>
        <h1 style="font-size:clamp(1.7rem,5vw,2.4rem)">Aula em vídeo, com teclado na tela</h1>
        <p style="margin-top:8px">Ele explica, toca no teclado com as teclas acendendo e pergunta no fim. Legenda sempre.</p>
      </div>
    </div>
    <h2>Aulas longas</h2>
    <div class="va-grade">${[...VALA.VIDEOAULAS_LONGAS_A, ...VALB.VIDEOAULAS_LONGAS_B, ...VALC.VIDEOAULAS_LONGAS_C].map(item).join('')}</div>
    <h2 class="sec-teal">Aulas curtas</h2>
    <div class="va-grade">${VA.VIDEOAULAS.map(item).join('')}</div>
  </div>`;
  bindHeader();
  app.querySelectorAll('[data-videoaula]').forEach(b => b.onclick = () =>
    go('videoaula', { id: b.dataset.videoaula }));
}
function viewVideoaula() {
  const aula = TODAS_VIDEOAULAS().find(a => a.id === route.params.id) || VA.VIDEOAULAS[0];
  const cenas = cenasDaAula(aula);
  const progresso = lsGet('harmonic-videoaula-progresso', {});
  let cena = Math.min(progresso[aula.id] || 0, cenas.length - 1);
  let tocando = false, mudo = false, respondeu = false, geracao = 0;
  const icoPlay = '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>';
  const icoPause = '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4.5" width="4.5" height="15" rx="1"/><rect x="13.5" y="4.5" width="4.5" height="15" rx="1"/></svg>';
  const icoPrev = '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="5" y="5" width="2.6" height="14" rx="1"/><path d="M19 5.5v13L9.5 12z"/></svg>';
  const icoNext = '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="16.4" y="5" width="2.6" height="14" rx="1"/><path d="M5 5.5v13L14.5 12z"/></svg>';
  const icoSom = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z" fill="currentColor" stroke="none"/><path d="M15.5 9.5a3.6 3.6 0 0 1 0 5M18 7a7 7 0 0 1 0 10"/></svg>';
  const icoTela = '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
  // Segmentos da barra: um por capítulo (ou um só, nas aulas curtas).
  const segmentos = aula.capitulos
    ? aula.capitulos.map((cap, i) => ({
        titulo: cap.titulo,
        inicio: cenas.findIndex(c => c.capituloIdx === i),
        fim: cenas.reduce((acc, c, j) => c.capituloIdx === i ? j : acc, 0),
      }))
    : [{ titulo: aula.titulo, inicio: 0, fim: cenas.length - 1 }];
  app.innerHTML = `<div class="view">${header('videoaula')}
    <button class="btn ghost small-btn" id="va-voltar">‹ Videoaulas</button>
    <h1 style="margin-top:16px">${esc(aula.titulo)}</h1>
    <p class="small" id="va-progresso" style="margin:6px 0 0"></p>
    <div class="va-palco" id="va-palco">
      <span class="selo va-selo-cena" id="va-selo-cena">Cena 1</span>
      <div class="va-cena">
        <div class="va-tom" id="va-mascote" aria-hidden="true"></div>
        <div class="va-quadro">
          <p class="kicker teal" id="va-quadro-kicker">O Tom explica</p>
          <p class="va-destaque" id="va-destaque" style="margin-top:8px"></p>
          <div class="va-graus" id="va-graus" aria-label="Graus da progressão desta cena"></div>
          <div class="va-pauta" id="va-pauta" aria-hidden="true"></div>
        </div>
      </div>
      <div class="va-teclado" id="va-teclado" aria-hidden="true"></div>
      <p class="va-legenda-bar" id="va-legenda" aria-live="polite"></p>
      <button class="va-play-grande" id="va-play-grande" aria-label="Assistir à aula">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>
      </button>
    </div>
    <div class="va-controles">
      <div class="va-progresso-trilha" role="group" aria-label="Progresso e capítulos da aula">
        ${segmentos.map((seg, i) => `<button class="va-segmento" data-segmento="${i}"
          aria-label="Ir pro capítulo ${i + 1}: ${esc(seg.titulo)}"><span class="preenchido"></span></button>`).join('')}
      </div>
      <div class="va-botoes">
        <button class="va-btn" id="va-anterior" aria-label="Cena anterior">${icoPrev}</button>
        <button class="va-btn principal" id="va-play" aria-label="Assistir">${icoPlay}</button>
        <button class="va-btn" id="va-proxima" aria-label="Próxima cena">${icoNext}</button>
        <span class="va-tempo" id="va-tempo"></span>
        <span class="spacer"></span>
        <button class="va-btn" id="va-mudo" aria-label="Narração ligada — tocar pra desligar" aria-pressed="false">${icoSom}</button>
        <button class="va-btn" id="va-tela-cheia" aria-label="Tela cheia">${icoTela}</button>
      </div>
      <p class="tiny" id="va-tela-aviso" style="margin-top:9px" hidden></p>
    </div>
    <div id="va-pausa" style="margin-top:14px"></div>
    ${aula.capitulos ? `<h2 class="sec-teal">Capítulos</h2>
    <div class="va-capitulos">
      ${segmentos.map((seg, i) => `<button class="va-capitulo" data-capitulo="${i}">
        <span class="num">${i + 1}</span>
        <span style="flex:1"><strong>${esc(seg.titulo)}</strong>
        <small class="tiny" style="display:block">cenas ${seg.inicio + 1}–${seg.fim + 1} de ${cenas.length}</small></span>
        <span aria-hidden="true">›</span></button>`).join('')}
    </div>` : ''}
    <div id="va-verificacao" style="margin-top:18px"></div>
  </div>`;
  bindHeader();
  const $ = id => document.getElementById(id);
  $('va-voltar').onclick = () => { parar(); go('videoaulas'); };
  function salvarProgresso() {
    const p = lsGet('harmonic-videoaula-progresso', {});
    p[aula.id] = cena; lsSet('harmonic-videoaula-progresso', p);
  }
  function atualizarControles() {
    if (!$('va-play')) return;
    $('va-play').innerHTML = tocando ? icoPause : icoPlay;
    $('va-play').setAttribute('aria-label', tocando ? 'Pausar' : cena > 0 ? 'Continuar' : 'Assistir');
    $('va-play-grande').hidden = tocando;
    $('va-play-grande').setAttribute('aria-label', cena > 0 ? 'Continuar a aula' : 'Assistir à aula');
    $('va-anterior').disabled = cena === 0;
    $('va-tempo').textContent = `Cena ${cena + 1} / ${cenas.length}`;
    app.querySelectorAll('[data-segmento]').forEach((b, i) => {
      const seg = segmentos[i];
      const pct = cena > seg.fim ? 100
        : cena < seg.inicio ? 0
        : Math.round(100 * (cena - seg.inicio + 1) / (seg.fim - seg.inicio + 1));
      b.querySelector('.preenchido').style.width = pct + '%';
    });
    app.querySelectorAll('[data-capitulo]').forEach(b =>
      b.classList.toggle('atual', Number(b.dataset.capitulo) === cenas[cena].capituloIdx));
  }
  // Quadro da cena: teclado na faixa do exemplo, graus e pauta prontos.
  function montarQuadro(c) {
    const acordes = c.som ? acordesDoExemplo(c.som) : [];
    const notas = acordes.flatMap(a => a.notes);
    const faixa = CV.faixaTeclado(notas);
    $('va-teclado').innerHTML = CV.tecladoSVG({ inicio: faixa.inicio, ativas: [] });
    $('va-teclado').dataset.inicio = faixa.inicio;
    $('va-pauta').innerHTML = CV.pautaCenaSVG([]);
    const rotulos = CV.rotulosDoExemplo(c.som);
    $('va-graus').innerHTML = rotulos.map((r, i) =>
      `<span class="va-grau" data-grau-idx="${i}">${esc(r)}</span>`).join('');
    $('va-destaque').textContent = c.destaque || c.legenda || '';
    $('va-quadro-kicker').textContent = c.som
      ? (c.som.graus ? 'Progressão no teclado' : c.som.notas ? 'Melodia no teclado' : 'Acordes no teclado')
      : 'O Tom explica';
    return acordes;
  }
  // Acende tecla(s), pauta e grau do acorde que está soando agora.
  function acenderAcorde(i, acorde) {
    if (!document.getElementById('va-teclado')) return;
    const inicio = Number($('va-teclado').dataset.inicio || 48);
    const notas = (acorde && acorde.notes) || [];
    const baixo = acorde && notas.includes(acorde.bass) ? acorde.bass : null;
    $('va-teclado').innerHTML = CV.tecladoSVG({ inicio, ativas: notas, baixo });
    $('va-pauta').innerHTML = CV.pautaCenaSVG(notas);
    app.querySelectorAll('[data-grau-idx]').forEach(el => {
      const idx = Number(el.dataset.grauIdx);
      el.classList.toggle('tocando', idx === i);
      el.classList.toggle('tocado', idx < i);
    });
  }
  function apagarQuadro() {
    if (!$('va-teclado')) return; // saiu da tela com a cena tocando
    const inicio = Number($('va-teclado').dataset.inicio || 48);
    $('va-teclado').innerHTML = CV.tecladoSVG({ inicio, ativas: [] });
    app.querySelectorAll('[data-grau-idx]').forEach(el =>
      el.classList.remove('tocando', 'tocado'));
  }
  function parar() {
    tocando = false; geracao++;
    stopAudio();
    VOZ.pararVoz();
    atualizarControles();
  }
  function mostrarCena() {
    if (!document.getElementById('va-mascote')) return;
    const c = cenas[cena];
    $('va-mascote').innerHTML = VA.mascoteSVG(c.mascote || 'neutro');
    $('va-legenda').textContent = c.legenda || c.fala;
    $('va-selo-cena').textContent = c.capitulo
      ? `Capítulo ${c.capituloIdx + 1} · cena ${cena + 1}` : `Cena ${cena + 1}`;
    $('va-progresso').textContent =
      `${c.capitulo ? 'Capítulo ' + (c.capituloIdx + 1) + ': ' + c.capitulo + ' · ' : ''}Cena ${cena + 1} de ${cenas.length} · ±${aula.duracaoMin} min`;
    montarQuadro(c);
    $('va-pausa').innerHTML = c.pausa
      ? `<div class="feedback"><strong>Pausa do Tom:</strong>
         <p style="margin-top:6px">${esc(c.pausa)}</p>
         <p class="tiny" style="margin-top:6px">Responde em voz alta ou canta. Quando tiver, aperta Continuar.</p></div>` : '';
    atualizarControles();
    salvarProgresso();
  }
  async function tocarCena() {
    const minha = ++geracao;
    const c = cenas[cena];
    mostrarCena();
    $('va-mascote').innerHTML = VA.mascoteSVG(c.pausa ? 'apontando' : 'falando');
    let falaPromise = null;
    if (!mudo) {
      falaPromise = VOZ.falarTom(c.fala, { cancelado: () => minha !== geracao || !tocando })
        .then(r => { if (!r.falou && minha === geracao && tocando && !c.som)
          return sleep(Math.max(2800, c.fala.length * 55)); });
    }
    if (c.som) {
      await playExemploAula(c.som, { onChord: (i, acorde) => {
        if (minha === geracao && tocando) acenderAcorde(i, acorde);
      } });
      if (minha === geracao) apagarQuadro();
    }
    if (falaPromise) await falaPromise;
    else if (!c.som) await sleep(Math.max(3200, c.fala.length * 68));
    if (!tocando || minha !== geracao) return;
    if (c.pausa) { parar(); cena = Math.min(cena + 1, cenas.length - 1); salvarProgresso(); mostrarCena(); return; }
    if (cena < cenas.length - 1) { cena++; tocarCena(); }
    else { parar(); verificacao(); }
  }
  function verificacao() {
    if (!document.getElementById('va-verificacao')) return;
    const vistas = new Set(lsGet('harmonic-videoaulas', []));
    vistas.add(aula.id); lsSet('harmonic-videoaulas', [...vistas]);
    const p = lsGet('harmonic-videoaula-progresso', {});
    delete p[aula.id]; lsSet('harmonic-videoaula-progresso', p);
    const v = aula.verificacao;
    $('va-mascote').innerHTML = VA.mascoteSVG('apontando');
    $('va-legenda').textContent = v.pergunta;
    $('va-destaque').textContent = 'Verificação final';
    $('va-quadro-kicker').textContent = 'O Tom pergunta';
    $('va-graus').innerHTML = '';
    $('va-pauta').innerHTML = CV.pautaCenaSVG([]);
    apagarQuadro();
    $('va-progresso').textContent = 'Verificação final';
    $('va-pausa').innerHTML = '';
    atualizarControles();
    $('va-verificacao').innerHTML = `<div class="answers">
      ${v.opcoes.map(o => `<button class="answer" data-opcao="${esc(o.v)}">
        <span class="big" style="font-size:1rem">${esc(o.label)}</span></button>`).join('')}
      </div><div id="va-feedback" aria-live="polite"></div>`;
    $('va-verificacao').querySelectorAll('[data-opcao]').forEach(b => b.onclick = () => {
      if (respondeu) return; respondeu = true;
      const hit = b.dataset.opcao === v.certa;
      buzz(hit);
      $('va-mascote').innerHTML = VA.mascoteSVG(hit ? 'acerto' : 'erro');
      $('va-verificacao').querySelectorAll('[data-opcao]').forEach(x => {
        x.disabled = true;
        if (x.dataset.opcao === v.certa) x.classList.add(x === b ? 'correct' : 'reveal');
        else if (x === b) x.classList.add('wrong');
      });
      document.getElementById('va-feedback').innerHTML =
        `<div class="feedback ${hit ? 'good' : 'bad'}">
          <strong>${hit ? 'Isso aí.' : 'Quase — olha o porquê.'}</strong>
          <p style="margin-top:6px">${esc(v.explica)}</p>
          <button class="btn ghost small-btn" id="va-rever" style="margin-top:12px">Rever a aula</button>
        </div>`;
      document.getElementById('va-rever').onclick = () => {
        const p2 = lsGet('harmonic-videoaula-progresso', {});
        delete p2[aula.id]; lsSet('harmonic-videoaula-progresso', p2);
        go('videoaula', { id: aula.id });
      };
    });
  }
  const alternarPlay = () => {
    if (tocando) { parar(); mostrarCena(); return; }
    A.ensureCtx(); tocando = true;
    atualizarControles();
    tocarCena();
  };
  $('va-play').onclick = alternarPlay;
  $('va-play-grande').onclick = alternarPlay;
  $('va-anterior').onclick = () => { parar(); cena = Math.max(0, cena - 1); mostrarCena(); };
  $('va-proxima').onclick = () => {
    parar();
    if (cena < cenas.length - 1) { cena++; mostrarCena(); }
    else verificacao();
  };
  $('va-mudo').onclick = () => {
    mudo = !mudo;
    $('va-mudo').setAttribute('aria-pressed', String(mudo));
    $('va-mudo').setAttribute('aria-label', mudo ? 'Narração desligada — tocar pra ligar' : 'Narração ligada — tocar pra desligar');
    if (mudo) VOZ.pararVoz();
  };
  $('va-tela-cheia').onclick = async () => {
    const palco = $('va-palco'), aviso = $('va-tela-aviso');
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (palco.requestFullscreen) await palco.requestFullscreen();
      else throw new Error('sem fullscreen');
      aviso.hidden = true;
    } catch (_) {
      aviso.hidden = false;
      aviso.textContent = 'Este aparelho/navegador não deixou abrir tela cheia aqui. A aula continua normal nesta tela — gira o celular pra paisagem que o palco aproveita a largura.';
    }
  };
  const irPraCena = idx => { parar(); cena = Math.max(0, Math.min(idx, cenas.length - 1)); mostrarCena(); };
  app.querySelectorAll('[data-capitulo]').forEach(b => b.onclick = () =>
    irPraCena(segmentos[Number(b.dataset.capitulo)].inicio));
  app.querySelectorAll('[data-segmento]').forEach(b => b.onclick = () =>
    irPraCena(segmentos[Number(b.dataset.segmento)].inicio));
  mostrarCena();
  const obs = new MutationObserver(() => {
    if (route.name !== 'videoaula') { parar(); obs.disconnect(); }
  });
  obs.observe(app, { childList: true });
}
