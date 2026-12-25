// HARMONIC — Caminhos de Ouvido: cada estilo configura progressões, timbre,
// andamento, tonalidades e graus de foco do jeito que ele realmente soa.
export const PATHS = [
  {
    id: 'completo', name: 'Ouvido Completo', ico: '👂', color: 'orange',
    tagline: 'O caminho principal: tudo junto, sem ficar refém de um estilo',
    desc: 'O treino completo do HARMONIC: os sete graus, as doze tonalidades, todos os ' +
      'timbres e progressões de gospel, forró, conservatório, bossa, pop e sertanejo ' +
      'misturadas. Quem reconhece função em qualquer contexto toca em qualquer lugar — ' +
      'é esse ouvido que os outros caminhos alimentam.',
    focus: [1, 2, 3, 4, 5, 6, 7],
    progressions: [
      { name: 'vi – IV – I – V', degrees: [6,4,1,5], ctx: 'Ciclo gospel/pop.' },
      { name: 'I – IV – V – I', degrees: [1,4,5,1], ctx: 'Base clássica e do forró.' },
      { name: 'ii – V – I', degrees: [2,5,1], ctx: 'Cadência de conservatório e bossa.' },
      { name: 'I – V – vi – IV', degrees: [1,5,6,4], ctx: 'Ciclo pop/sertanejo.' },
      { name: 'I – vi – ii – V', degrees: [1,6,2,5], ctx: 'Turnaround completo.' },
      { name: 'IV – V – iii – vi', degrees: [4,5,3,6], ctx: 'Ponte de louvor.' },
      { name: 'I – iii – IV – V', degrees: [1,3,4,5], ctx: 'Subida por graus conjuntos.' },
      { name: 'V – vi – IV – I', degrees: [5,6,4,1], ctx: 'Resolução enganosa que se recupera.' },
    ],
    instruments: ['piano', 'guitar', 'organ', 'strings', 'pad', 'band'], bpm: 88, beats: 4,
    seventh: true, inversions: true,
    keys: ['C','G','D','A','E','B','F','Bb','Eb','Ab','Db','F#'],
  },
  {
    id: 'gospel', name: 'Ouvido Gospel', ico: '⛪', color: 'orange',
    tagline: 'Louvor congregacional: ciclos que giram e emocionam',
    desc: 'O ouvido de quem toca na igreja: reconhecer o ciclo vi–IV–I–V em qualquer tonalidade, ' +
      'sentir a ponte subindo e antecipar a volta do refrão sem olhar a cifra. Pad e piano, ' +
      'acordes com sétima e andamento de adoração.',
    focus: [6, 4, 1, 5, 2],
    progressions: [
      { name: 'vi – IV – I – V', degrees: [6,4,1,5], ctx: 'O ciclo-mãe do louvor contemporâneo.' },
      { name: 'I – V – vi – IV', degrees: [1,5,6,4], ctx: 'Refrão congregacional clássico.' },
      { name: 'I – IV – vi – V', degrees: [1,4,6,5], ctx: 'O vi segura a emoção antes do V relançar.' },
      { name: 'IV – V – iii – vi', degrees: [4,5,3,6], ctx: 'Ponte que sobe e cai no vi.' },
      { name: 'ii – V – I', degrees: [2,5,1], ctx: 'Final de frase e virada pra estrofe.' },
      { name: 'I – vi – IV – V', degrees: [1,6,4,5], ctx: 'Balada de adoração, clima de altar.' },
    ],
    instruments: ['pad', 'piano', 'band'], bpm: 72, beats: 4, seventh: true,
    keys: ['C','G','D','A','E','F','Bb','Eb'],
  },
  {
    id: 'forro', name: 'Ouvido do Forró', ico: '🪗', color: 'orange',
    tagline: 'Baião e xote: troca rápida entre I, IV e V',
    desc: 'O ouvido do sanfoneiro e do zabumbeiro: harmonia direta, andamento vivo e ' +
      'troca de acorde sem pensar. Quase tudo gira em I–V e I–IV–V nas tonalidades ' +
      'da sanfona e do violão — Ré, Sol, Lá e Mi. O treino aqui é velocidade de reconhecimento.',
    focus: [1, 5, 4, 6],
    progressions: [
      { name: 'I – V – I – V', degrees: [1,5,1,5], ctx: 'O vai-e-vem do baião: casa, tensão, casa.' },
      { name: 'I – IV – V – I', degrees: [1,4,5,1], ctx: 'A volta completa do xote.' },
      { name: 'I – IV – I – V', degrees: [1,4,1,5], ctx: 'Pergunta e resposta típica da melodia nordestina.' },
      { name: 'vi – V – I', degrees: [6,5,1], ctx: 'A queda emotiva pro refrão.' },
      { name: 'I – V – vi – IV', degrees: [1,5,6,4], ctx: 'Forró romântico moderno pega o ciclo do pop.' },
      { name: 'IV – V – I', degrees: [4,5,1], ctx: 'Fechamento direto, sem rodeio.' },
    ],
    instruments: ['guitar', 'band'], bpm: 132, beats: 2, seventh: false,
    keys: ['D','G','A','E','C'],
  },
  {
    id: 'conservatorio', name: 'Ouvido Conservatório', ico: '🎼', color: 'teal',
    tagline: 'Formação clássica: cadências, inversões e leitura harmônica',
    desc: 'O ouvido do músico de formação: identificar cadências, graus em qualquer ' +
      'tonalidade (inclusive as de bemol), inversões e condução de vozes. Piano solo, ' +
      'andamento moderado e rigor de ditado harmônico.',
    focus: [1, 2, 4, 5, 7, 3, 6],
    progressions: [
      { name: 'I – IV – V – I', degrees: [1,4,5,1], ctx: 'Cadência perfeita com preparação subdominante.' },
      { name: 'ii – V – I', degrees: [2,5,1], ctx: 'A progressão fundamental da harmonia tonal.' },
      { name: 'I – vi – ii – V – I', degrees: [1,6,2,5,1], ctx: 'Frase completa com turnaround.' },
      { name: 'IV – I', degrees: [4,1], ctx: 'Cadência plagal, o "amém" do coral.' },
      { name: 'V – vi', degrees: [5,6], ctx: 'Cadência enganosa: o desvio que todo aluno precisa ouvir.' },
      { name: 'I – iii – IV – V', degrees: [1,3,4,5], ctx: 'Subida por graus conjuntos até a dominante.' },
    ],
    instruments: ['piano', 'strings'], bpm: 76, beats: 4, seventh: false,
    keys: ['C','G','D','A','E','B','F','Bb','Eb','Ab','Db','F#'],
    inversions: true,
  },
  {
    id: 'bossa', name: 'Ouvido Bossa & MPB', ico: '🌊', color: 'teal',
    tagline: 'Harmonia rica: sétimas, ii–V–I e substituições',
    desc: 'O ouvido de quem acompanha MPB: acordes com sétima como padrão, ii–V–I em ' +
      'cadeia e o baixo desenhando a harmonia. Violão e piano suaves, andamento ' +
      'balançado e atenção total à cor dos acordes.',
    focus: [2, 5, 1, 6, 3],
    progressions: [
      { name: 'ii – V – I', degrees: [2,5,1], ctx: 'A célula-mãe da bossa, com sétimas.' },
      { name: 'I – vi – ii – V', degrees: [1,6,2,5], ctx: 'Turnaround de samba-canção.' },
      { name: 'iii – vi – ii – V', degrees: [3,6,2,5], ctx: 'Cadeia de dominantes implícitas descendo.' },
      { name: 'I – IV – iii – vi', degrees: [1,4,3,6], ctx: 'Descida suave de MPB anos 70.' },
      { name: 'vi – ii – V – I', degrees: [6,2,5,1], ctx: 'Começa na relativa menor e resolve.' },
    ],
    instruments: ['guitar', 'piano'], bpm: 84, beats: 4, seventh: true,
    keys: ['C','F','Bb','Eb','G','D','A'],
  },
  {
    id: 'pop', name: 'Ouvido Pop', ico: '🎤', color: 'orange',
    tagline: 'Quatro acordes que movem o rádio',
    desc: 'O ouvido de quem tira música de ouvido no streaming: o ciclo I–V–vi–IV e ' +
      'suas rotações em banda completa. Reconhecer em que ponto do ciclo a música ' +
      'entrou é a habilidade central.',
    focus: [1, 5, 6, 4],
    progressions: [
      { name: 'I – V – vi – IV', degrees: [1,5,6,4], ctx: 'O ciclo de quatro acordes mais gravado da história.' },
      { name: 'vi – IV – I – V', degrees: [6,4,1,5], ctx: 'O mesmo ciclo começando no vi: cara de balada.' },
      { name: 'IV – I – V – vi', degrees: [4,1,5,6], ctx: 'Rotação que começa aberta e termina emotiva.' },
      { name: 'I – vi – IV – V', degrees: [1,6,4,5], ctx: 'Doo-wop que virou pop moderno.' },
    ],
    instruments: ['band', 'piano'], bpm: 104, beats: 4, seventh: false,
    keys: ['C','G','D','A','E','F'],
  },
  {
    id: 'sertanejo', name: 'Ouvido Sertanejo', ico: '🤠', color: 'orange',
    tagline: 'Modão e universitário: violão, ciclo e sofrência',
    desc: 'Do modão ao universitário: ciclos simples no violão, o vi aparecendo na ' +
      'hora da sofrência e o V preparando o refrão que todo mundo canta. Tonalidades ' +
      'de violão e reconhecimento rápido pra acompanhar em roda.',
    focus: [1, 5, 6, 4, 2],
    progressions: [
      { name: 'I – V – vi – IV', degrees: [1,5,6,4], ctx: 'O ciclo do universitário.' },
      { name: 'I – IV – V – I', degrees: [1,4,5,1], ctx: 'A volta do modão.' },
      { name: 'vi – IV – I – V', degrees: [6,4,1,5], ctx: 'Começa na sofrência, resolve no refrão.' },
      { name: 'I – vi – ii – V', degrees: [1,6,2,5], ctx: 'Arranjo mais trabalhado, cara de DVD ao vivo.' },
      { name: 'IV – V – vi', degrees: [4,5,6], ctx: 'A subida que cai no vi: assinatura da sofrência.' },
    ],
    instruments: ['guitar', 'band'], bpm: 96, beats: 4, seventh: false,
    keys: ['G','D','A','E','C'],
  },
];
export const pathById = id => PATHS.find(p => p.id === id);
