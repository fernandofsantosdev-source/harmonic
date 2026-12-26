// HARMONIC — PROFESSOR: plano do dia, explicação alternativa, nível e
// evolução. Módulo PURO: sem DOM, sem localStorage, sem Math.random.
// Recebe o estado (formato de js/store.js) como argumento e, quando
// precisa de catálogo, recebe via ctx: { cursos: CURSOS, musicas: MUSICAS,
// hoje?: 'YYYY-MM-DD'|Date, seed?: number|string }.
// Bundle Android: namespace PR (import * as PR from './professor.js').
import { FUNCTIONS, CONFUSABLE, NOTE_NAMES, degreeInfo } from './theory.js';

const GRAUS = [1, 2, 3, 4, 5, 6, 7];
const ESCALA = [0, 2, 4, 5, 7, 9, 11]; // semitons dos graus no maior
const INTERVALOS = { maj: [0, 4, 7], min: [0, 3, 7], dim: [0, 3, 6] };

const romano = n => (degreeInfo(n) ? degreeInfo(n).roman : String(n));
const taxaSuave = d => ((d.correct || 0) + 1) / ((d.seen || 0) + 2);
const grauState = (state, n) => (state && state.degrees && state.degrees[n]) || { seen: 0, correct: 0, msTotal: 0 };

function dataDe(v) {
  if (!v) return null;
  const d = v instanceof Date ? v : new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}
function diasEntre(a, b) { // b - a, em dias (frações truncadas p/ baixo)
  return Math.floor((b.getTime() - a.getTime()) / 86400000);
}
// Hash determinístico simples (seed opcional p/ desempates estáveis).
function hashSeed(str, seed = 0) {
  let h = 2166136261 ^ (typeof seed === 'number' ? seed : [...String(seed)].reduce((s, c) => s + c.charCodeAt(0), 0));
  for (const c of String(str)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function totais(state) {
  let seen = 0, correct = 0;
  for (const n of GRAUS) { const d = grauState(state, n); seen += d.seen || 0; correct += d.correct || 0; }
  return { seen, correct, taxa: seen ? correct / seen : null };
}

// ---------- nível de dificuldade ----------
/**
 * nivelDificuldade(state) -> { nivel:1..5, justificativa, amostras, acertos, taxa }
 * taxa é null sem amostras (nada inventado). Amostra pequena segura o nível:
 * não sobe só por 3 acertos seguidos no começo.
 */
export function nivelDificuldade(state = {}) {
  const { seen, correct, taxa } = totais(state);
  const pct = taxa === null ? null : Math.round(taxa * 100);
  let nivel, justificativa;
  if (seen < 10) {
    nivel = 1;
    justificativa = seen === 0
      ? 'Começando do zero: primeiro a casa (I, IV, V) sem pressa.'
      : `Só ${seen} respostas até aqui — amostra pequena, nível 1 pra firmar a base.`;
  } else if (seen < 40 || taxa < 0.55) {
    nivel = 2;
    justificativa = taxa < 0.55
      ? `${pct}% de acerto em ${seen} respostas: consolida os graus principais antes de enfeitar.`
      : `${pct}% em ${seen} respostas: base nascendo, entra o vi e o ii.`;
  } else if (seen < 120 || taxa < 0.72) {
    nivel = 3;
    justificativa = `${pct}% em ${seen} respostas: os sete graus já entram, com sétima de vez em quando.`;
  } else if (seen < 300 || taxa < 0.85) {
    nivel = 4;
    justificativa = `${pct}% em ${seen} respostas: inversões e tonalidades de bemol sem medo.`;
  } else {
    nivel = 5;
    justificativa = `${pct}% em ${seen} respostas: mundo real — qualquer tom, timbre, inversão e sétima.`;
  }
  // Quem acerta pouco não sobe de nível só por volume.
  if (taxa !== null && taxa < 0.45 && nivel > 2) {
    nivel = 2;
    justificativa = `${pct}% de acerto em ${seen} respostas: volta pra consolidar antes de subir.`;
  }
  return { nivel, justificativa, amostras: seen, acertos: correct, taxa };
}

/**
 * parametrosExercicio(nivel) — aceita número 1..5 ou o objeto de
 * nivelDificuldade. Progressão real: pool de graus cresce, sétima e
 * inversões entram, tonalidades abrem (inclusive bemóis) e o bpm sobe.
 */
export function parametrosExercicio(nivel) {
  const n = Math.min(5, Math.max(1, Math.round(typeof nivel === 'object' && nivel ? nivel.nivel : nivel) || 1));
  const tabela = {
    1: { grausPool: [1, 4, 5], setima: false, inversoes: false, tonalidades: ['C', 'G', 'F'], bpm: 66 },
    2: { grausPool: [1, 4, 5, 6, 2], setima: false, inversoes: false, tonalidades: ['C', 'G', 'D', 'F', 'Bb'], bpm: 76 },
    3: { grausPool: [1, 2, 3, 4, 5, 6, 7], setima: true, inversoes: false, tonalidades: ['C', 'G', 'D', 'A', 'F', 'Bb', 'Eb'], bpm: 84 },
    4: { grausPool: [1, 2, 3, 4, 5, 6, 7], setima: true, inversoes: true, tonalidades: ['C', 'G', 'D', 'A', 'E', 'F', 'Bb', 'Eb', 'Ab'], bpm: 96 },
    5: { grausPool: [1, 2, 3, 4, 5, 6, 7], setima: true, inversoes: true, tonalidades: ['C', 'G', 'D', 'A', 'E', 'B', 'F', 'Bb', 'Eb', 'Ab', 'Db', 'F#'], bpm: 108 },
  };
  return { nivel: n, ...tabela[n], grausPool: [...tabela[n].grausPool], tonalidades: [...tabela[n].tonalidades] };
}

// ---------- peças do plano ----------
function ultimaAtividade(state) {
  const datas = [];
  for (const s of state.sessions || []) { const d = dataDe(s && s.date); if (d) datas.push(d); }
  for (const dia of Object.keys(state.days || {})) { const d = dataDe(dia); if (d) datas.push(d); }
  return datas.length ? new Date(Math.max(...datas.map(d => d.getTime()))) : null;
}

// Graus p/ revisão espaçada: do course (não dominados) parados >2 dias
// quando há data por grau (course[n].lastSeen/updatedAt/date ou
// degrees[n].lastSeen); sem data por grau, usa a última atividade geral.
// Grau fraco (taxa suave < 0,65 com >=3 amostras) entra mesmo sem parada.
function grausRevisao(state, hoje) {
  const ultima = ultimaAtividade(state);
  const paradoGeral = ultima ? diasEntre(ultima, hoje) : null;
  const candidatos = [];
  for (const n of GRAUS) {
    const d = grauState(state, n);
    const curso = (state.course && state.course[n]) || null;
    const dataGrau = dataDe(curso && (curso.lastSeen || curso.updatedAt || curso.date))
      || dataDe(d.lastSeen || d.updatedAt || d.date);
    const diasParado = dataGrau ? diasEntre(dataGrau, hoje) : paradoGeral;
    const fraco = (d.seen || 0) >= 3 && taxaSuave(d) < 0.65;
    const noCurso = !!curso && !curso.mastered;
    const parado = diasParado !== null && diasParado > 2 && (noCurso || (d.seen || 0) > 0);
    if (fraco || parado) {
      candidatos.push({ n, fraco, diasParado, taxa: taxaSuave(d), seen: d.seen || 0 });
    }
  }
  // Mais parado primeiro; empate: mais fraco; depois menor grau (estável).
  candidatos.sort((a, b) =>
    (b.diasParado ?? -1) - (a.diasParado ?? -1) || a.taxa - b.taxa || a.n - b.n);
  return candidatos;
}

function confusaoPrincipal(state) {
  let best = null;
  for (const [k, count] of Object.entries(state.confusions || {})) {
    const [a, b] = k.split('>').map(Number);
    if (!GRAUS.includes(a) || !GRAUS.includes(b) || a === b) continue;
    if (!best || count > best.count || (count === best.count && (a < best.a || (a === best.a && b < best.b)))) {
      best = { a, b, count };
    }
  }
  return best && best.count >= 2 ? best : null;
}

function proximaAula(state, cursos) {
  if (!Array.isArray(cursos)) return null;
  for (const curso of cursos) {
    const aulas = (curso.modulos || []).flatMap(m => m.aulas || []);
    for (const aula of aulas) {
      const feito = state.aulas && state.aulas[aula.id] && state.aulas[aula.id].done;
      if (!feito) return { curso, aula };
    }
  }
  return null;
}

function musicaRecomendada(state, musicas, nivel, seed) {
  if (!Array.isArray(musicas) || !musicas.length) return null;
  const { taxa } = totais(state);
  const difAlvo = taxa === null || taxa < 0.6 ? 1 : taxa < 0.85 ? 2 : 3;
  const dif = Math.min(difAlvo, nivel <= 1 ? 1 : nivel === 2 ? 2 : 3);
  const pontua = m => {
    const reg = (state.musicas && state.musicas[m.id]) || null;
    const jogadas = reg ? reg.jogadas || 0 : 0;
    const dominada = reg && reg.total && reg.melhor >= reg.total;
    return {
      m,
      chave: [
        Math.abs((m.dificuldade || 1) - dif), // dificuldade perto do desempenho
        dominada ? 1 : 0,                      // não repetir o já dominado
        jogadas,                               // menos jogada primeiro
        hashSeed(m.id, seed),                  // desempate determinístico
      ],
    };
  };
  return musicas.map(pontua)
    .sort((x, y) => x.chave[0] - y.chave[0] || x.chave[1] - y.chave[1]
      || x.chave[2] - y.chave[2] || x.chave[3] - y.chave[3])[0].m;
}

/**
 * planoDoDia(state, ctx) -> [{ tipo, titulo, desc, minutos, rota:{name,params} }]
 * Tipos: 'revisao' | 'confusao' | 'aula' | 'musica' | 'adaptativo' |
 * 'escuta-guiada'. Determinístico dado (state, ctx) — ctx.hoje fixa o
 * "hoje" e ctx.seed só desempata a música recomendada.
 */
export function planoDoDia(state = {}, ctx = {}) {
  const hoje = dataDe(ctx.hoje || ctx.now) || new Date();
  const { seen } = totais(state);
  const aulasFeitas = Object.values(state.aulas || {}).filter(a => a && a.done).length;
  const iniciante = seen === 0 && aulasFeitas === 0
    && !Object.keys(state.course || {}).length && !(state.sessions || []).length;
  const nivel = nivelDificuldade(state);
  const params = parametrosExercicio(nivel.nivel);
  const prox = proximaAula(state, ctx.cursos);
  const blocos = [];

  const blocoAula = minutos => prox ? {
    tipo: 'aula',
    titulo: `Aula: ${prox.aula.titulo}`,
    desc: `${prox.curso.titulo} — lê, ouve os exemplos e canta junto. Sem pressa de acertar exercício ainda.`,
    minutos,
    rota: { name: 'aula', params: { cursoId: prox.curso.id, aulaId: prox.aula.id } },
  } : null;
  const blocoMusica = minutos => {
    const m = musicaRecomendada(state, ctx.musicas, nivel.nivel, ctx.seed ?? 0);
    return m ? {
      tipo: 'musica',
      titulo: `Música do dia: ${m.titulo}`,
      desc: `${m.artista} · ${m.estilo} · dificuldade ${m.dificuldade}. Adivinha os graus do ciclo principal — é ouvido de verdade, não exercício.`,
      minutos,
      rota: { name: 'musica-jogo', params: { musicaId: m.id } },
    } : null;
  };
  const blocoAdaptativo = minutos => ({
    tipo: 'adaptativo',
    titulo: `Exercício adaptativo (nível ${nivel.nivel})`,
    desc: `${nivel.justificativa} Graus ${params.grausPool.map(romano).join(', ')}${params.setima ? ', com sétima' : ''}${params.inversoes ? ' e inversões' : ''}, a ${params.bpm} BPM.`,
    minutos,
    rota: { name: 'exercicio', params: { type: nivel.nivel >= 4 ? 'anticipation' : 'recognition', ...params } },
  });

  if (iniciante) {
    // Acolhedor: conceito primeiro (aula N1 = primeira aula do 1º curso),
    // escuta guiada sem cobrança, música fácil e um gostinho adaptativo.
    const aula = blocoAula(6);
    if (aula) blocos.push({ ...aula, desc: 'Primeiro dia, sem cobrança: entende a ideia de ouvir função e ouve os exemplos com calma. ' + aula.desc });
    blocos.push({
      tipo: 'escuta-guiada',
      titulo: 'Escuta guiada: casa ou tensão?',
      desc: 'Só sentir: esse acorde repousa ou pede pra voltar pra casa? Chutar aqui é parte do aprendizado.',
      minutos: 4,
      rota: { name: 'exercicio', params: { type: 'compare', ...parametrosExercicio(1) } },
    });
    const mus = blocoMusica(4);
    if (mus) blocos.push(mus);
    blocos.push(blocoAdaptativo(4));
    return blocos;
  }

  const revisao = grausRevisao(state, hoje);
  if (revisao.length) {
    const alvo = revisao[0];
    const motivos = [];
    if (alvo.diasParado !== null && alvo.diasParado > 2) motivos.push(`parado há ${alvo.diasParado} dias`);
    if (alvo.fraco) motivos.push(`acerto baixo (${Math.round(alvo.taxa * 100)}% suavizado em ${alvo.seen} amostras)`);
    blocos.push({
      tipo: 'revisao',
      titulo: `Revisão espaçada: grau ${romano(alvo.n)}`,
      desc: `O ${romano(alvo.n)} está ${motivos.join(' e ')}. Revisão curta agora vale mais que maratona depois — canta a fundamental junto.`,
      minutos: 4,
      rota: { name: 'exercicio', params: { type: 'degree-focus', degree: alvo.n, ...params } },
    });
  }

  const conf = confusaoPrincipal(state);
  if (conf) {
    blocos.push({
      tipo: 'confusao',
      titulo: `Separar ${romano(conf.a)} de ${romano(conf.b)}`,
      desc: `Tu já respondeu ${romano(conf.b)} quando era ${romano(conf.a)} ${conf.count} vezes — é tua confusão principal. Contraste direto dos dois, em tonalidades variadas.`,
      minutos: 5,
      rota: { name: 'exercicio', params: { type: 'confusion', a: conf.a, b: conf.b, ...params } },
    });
  }

  const aula = blocoAula(6);
  if (aula) blocos.push(aula);
  const mus = blocoMusica(5);
  if (mus) blocos.push(mus);
  blocos.push(blocoAdaptativo(5));
  return blocos;
}

// ---------- explicação alternativa ----------
const notasDoGrau = n => INTERVALOS[degreeInfo(n).quality].map(i => (ESCALA[n - 1] + i) % 12);
// Dicas específicas dos pares clássicos (chave "menor-maior" do par).
const DICAS_PAR = {
  '1-6': 'Os dois repousam e dividem duas notas — por isso enganam. Pergunta: "a música podia acabar aqui?" Se sim, é I (maior, definitivo). Se pede continuação com o coração apertado, é vi (menor, emotivo). A cor decide: I abre, vi fecha.',
  '1-3': 'I e iii dividem Mi e Sol (em Dó), então o iii herda o repouso — mas com sombra. Se o acorde é maior e fecha a frase, I. Se é menor e a frase segue andando como degrau, iii. Cor primeiro: maior = I, menor = iii.',
  '3-6': 'Os dois são menores de repouso. O vi é "casa emotiva": a frase descansa nele e o ciclo gira a partir dele. O iii é passagem sombreada: quase sempre está a caminho do vi ou do IV. Se parece destino, vi; se parece degrau, iii.',
  '4-5': 'Os dois são maiores no meio do caminho. O IV abre e respira, sem urgência (é o acorde do "amém"). O V aperta e pede casa — tem a sensível dentro. Se deu vontade de voltar pra tônica, era V; se deu vontade de levantar os olhos e respirar, IV.',
  '2-4': 'Mesma função (subdominante), cores diferentes: ii é menor e anda pra frente, empurrando pro V; IV é maior e abre parado. Ouve a cor: menor que caminha = ii, maior que respira = IV.',
  '5-7': 'Mesma função (dominante): o vii° é um V7 sem a fundamental. Se o baixo marca um chão firme e o acorde é maior, V. Se soa instável, escorregando, sem chão embaixo, vii°. Pergunta pelo baixo: tem fundamental forte? V. Não tem? vii°.',
  '2-5': 'Eles vivem colados no ii–V–I, mas são opostos: ii é menor e prepara (anda), V é maior e tensiona (aperta). Cor decide na hora: menor = ii, maior com urgência = V.',
};

/**
 * explicacaoAlternativa(degree, answered, errosSeguidos)
 * -> null se errosSeguidos < 2 (ainda é só um tropeço); senão
 * { titulo, texto, angulo, dica, comparacao:{a,b,descricao} }.
 * O ângulo muda com a sequência de erros: baixo -> nota comum ->
 * sensação -> comparação A/B. Específica do par quando é par clássico.
 */
export function explicacaoAlternativa(degree, answered, errosSeguidos = 2) {
  if (!GRAUS.includes(degree) || errosSeguidos < 2) return null;
  const certo = degreeInfo(degree);
  const respondido = GRAUS.includes(answered) && answered !== degree ? degreeInfo(answered) : null;
  const angulos = ['baixo', 'nota-comum', 'sensacao', 'comparacao-ab'];
  const angulo = angulos[Math.min(errosSeguidos - 2, angulos.length - 1)];

  const chavePar = respondido ? [Math.min(degree, answered), Math.max(degree, answered)].join('-') : null;
  const dicaPar = chavePar ? DICAS_PAR[chavePar] : null;
  const ehConfundivel = respondido && CONFUSABLE.some(([a, b]) =>
    (a === degree && b === answered) || (a === answered && b === degree));

  const comuns = respondido
    ? notasDoGrau(degree).filter(pc => notasDoGrau(answered).includes(pc)).map(pc => NOTE_NAMES[pc])
    : [];
  const distBaixo = respondido ? Math.abs(ESCALA[degree - 1] - ESCALA[answered - 1]) : null;

  let texto;
  if (respondido && dicaPar) {
    texto = `Era ${certo.roman}, tu respondeu ${respondido.roman} — esse é um dos pares que todo mundo confunde, não é falta de ouvido. ${dicaPar}`;
  } else if (respondido) {
    texto = `Era ${certo.roman} (${certo.name.toLowerCase()}, função ${FUNCTIONS[certo.fn].name.toLowerCase()}), tu respondeu ${respondido.roman} (${respondido.name.toLowerCase()}, função ${FUNCTIONS[respondido.fn].name.toLowerCase()}). `
      + (certo.fn === respondido.fn
        ? 'Os dois têm a mesma função, então a sensação engana mesmo — separa pela cor do acorde e pelo baixo. '
        : 'Primeiro decide a função: repousa, prepara ou tensiona? Só depois o grau. ')
      + certo.feel;
  } else {
    texto = `Era o grau ${certo.roman} (${certo.name.toLowerCase()}). ${certo.feel} ${certo.behavior}`;
  }

  const porAngulo = {
    'baixo': respondido
      ? `Ângulo novo — o baixo: canta só a nota mais grave. O baixo do ${certo.roman} fica ${distBaixo === 0 ? 'na mesma altura' : `${distBaixo} semitom(ns) ${ESCALA[degree - 1] > ESCALA[answered - 1] ? 'acima' : 'abaixo'}`} do baixo do ${respondido.roman} em relação à tônica. Quem anuncia o grau é o baixo.`
      : `Ângulo novo — o baixo: canta a nota mais grave junto; a fundamental do ${certo.roman} é quem anuncia o grau.`,
    'nota-comum': comuns.length
      ? `Ângulo novo — nota comum: ${certo.roman} e ${respondido.roman} dividem ${comuns.join(' e ')} (em Dó maior). É por isso que soam parentes. O que sobra de diferente é o que decide: ouve a nota que NÃO é comum.`
      : `Ângulo novo — nota comum: ${certo.roman}${respondido ? ` e ${respondido.roman} não dividem nota nenhuma` : ''} — se soaram parecidos, foi a função, não as notas. Volta pra pergunta: repousa, prepara ou tensiona?`,
    'sensacao': `Ângulo novo — sensação: ${certo.feel}${respondido ? ` Já o ${respondido.roman}: ${respondido.feel}` : ''} Nomeia a sensação em voz alta antes de responder o grau.`,
    'comparacao-ab': respondido
      ? `Ângulo novo — comparação A/B: ouve ${certo.roman} e ${respondido.roman} alternando, devagar, cantando a fundamental de cada um. Depois mistura a ordem. Contraste repetido é o que separa par confundível.`
      : `Ângulo novo — comparação A/B: ouve o ${certo.roman} alternando com a casa (I) e canta a fundamental dos dois.`,
  };
  texto += ' ' + porAngulo[angulo];

  return {
    titulo: respondido ? `${certo.roman} não é ${respondido.roman} — outro ângulo` : `Grau ${certo.roman} por outro ângulo`,
    texto,
    angulo,
    dica: dicaPar || certo.relation,
    parClassico: !!ehConfundivel,
    comparacao: {
      a: degree,
      b: respondido ? answered : 1,
      descricao: respondido
        ? `Alternar ${certo.roman} × ${respondido.roman} na mesma tonalidade, cantando a fundamental de cada um.`
        : `Alternar I × ${certo.roman} na mesma tonalidade, cantando a fundamental de cada um.`,
    },
  };
}

// ---------- evolução por grau ----------
/**
 * evolucaoPorGrau(state) -> { fonte:'historico'|'atual', graus:{1..7:{...}} }
 * Se existir log de respostas com data (state.respostas | state.log |
 * state.history: [{date|data, degree|grau, correct|acertou}]), monta a
 * série acumulada por dia. Sem log, devolve só o retrato atual dos
 * contadores — histórico NÃO é inventado a partir de sessions (que não
 * têm grau). taxa é null quando seen=0.
 */
export function evolucaoPorGrau(state = {}) {
  const log = [state.respostas, state.log, state.history].find(Array.isArray) || null;
  const entradas = (log || [])
    .map(e => ({
      data: dataDe(e && (e.date || e.data || e.at)),
      grau: e && (e.degree ?? e.grau),
      acertou: !!(e && (e.correct ?? e.acertou)),
    }))
    .filter(e => e.data && GRAUS.includes(e.grau))
    .sort((a, b) => a.data - b.data);

  const atual = n => {
    const d = grauState(state, n);
    const seen = d.seen || 0, correct = d.correct || 0;
    return {
      seen, correct,
      taxa: seen ? correct / seen : null,
      taxaSuavizada: taxaSuave(d),
      tempoMedioMs: seen && d.msTotal ? Math.round(d.msTotal / seen) : null,
    };
  };

  if (!entradas.length) {
    const graus = {};
    for (const n of GRAUS) graus[n] = { ...atual(n), serie: [] };
    return { fonte: 'atual', graus };
  }

  const graus = {};
  for (const n of GRAUS) {
    const porDia = new Map();
    let seen = 0, correct = 0;
    for (const e of entradas.filter(x => x.grau === n)) {
      seen++; if (e.acertou) correct++;
      const dia = e.data.toISOString().slice(0, 10);
      porDia.set(dia, { data: dia, seen, correct, taxa: correct / seen });
    }
    graus[n] = { ...atual(n), serie: [...porDia.values()] };
  }
  return { fonte: 'historico', graus };
}
