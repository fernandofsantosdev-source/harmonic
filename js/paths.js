// HARMONIC — Caminhos de Ouvido: cada estilo configura progressões, timbre,
// andamento, tonalidades e graus de foco do jeito que ele realmente soa.
export const PATHS = [
  {
    id: 'completo', name: 'Ouvido Completo', ico: '👂', color: 'orange',
    tagline: 'O caminho principal: tudo junto, sem ficar refém de um estilo',
    desc: 'O treino completo do HARMONIC: os sete graus, as doze tonalidades, todos os ' +
      'timbres e progressões assembleianas, de forró, conservatório, bossa, pop e sertanejo ' +
      'misturadas. Quem reconhece função em qualquer contexto toca em qualquer lugar — ' +
      'é esse ouvido que os outros caminhos alimentam.',
    focus: [1, 2, 3, 4, 5, 6, 7],
    progressions: [
      { name: 'vi – IV – I – V', degrees: [6,4,1,5], ctx: 'Ciclo de corinho e pop.' },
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
    method: { basis: "Treinamento funcional por graus (Benbassat) + hierarquia tonal (Krumhansl) + prática deliberada espaçada e misturada.",
      protocol: [
      "Cadência I–IV–V–I estabelece a casa antes de cada alvo — o ouvido aprende função, não distância solta.",
      "Resolução até a tônica depois de cada resposta, pra cimentar a relação do grau.",
      "Cantar a fundamental (acoplamento sensório-motor) junto do reconhecimento.",
      "Graus misturados em ordem aleatória (interleaving) com feedback imediato e contraste no erro.",
      "Critério de domínio 8/10 e revisão espaçada: sessões curtas diárias vencem maratona.",
      ] },
  },
  {
    id: 'gospel', name: 'Ouvido Assembleiano', ico: '⛪', color: 'orange',
    tagline: 'Modo raiz: Harpa Cristã, hino e culto de domingo à noite',
    desc: 'O ouvido raiz da Assembleia: hino da Harpa, órgão segurando a congregação, ' +
      'tríade limpa e baixo marcando a fundamental. Aqui o jogo é I–IV–V bem sentido, ' +
      'o IV–I do "amém", o ii–V–I de final de frase e a subida de meio tom no refrão final ' +
      'que levanta a igreja inteira. Sem cifra, sem firula — só ouvido e coração.',
    focus: [1, 4, 5, 6, 2],
    progressions: [
      { name: 'I – IV – V – I', degrees: [1,4,5,1], ctx: 'A espinha dorsal do hino da Harpa: casa, elevação, tensão, casa.' },
      { name: 'IV – I (o amém)', degrees: [4,1], ctx: 'Cadência plagal: o "amém" no fim do hino, repouso solene.' },
      { name: 'I – vi – IV – V', degrees: [1,6,4,5], ctx: 'Hino emotivo, clima de apelo e consagração.' },
      { name: 'ii – V – I', degrees: [2,5,1], ctx: 'Final de frase bem resolvido, jeito de organista raiz.' },
      { name: 'I – IV – I – V', degrees: [1,4,1,5], ctx: 'Pergunta e resposta da estrofe, congregação cantando junto.' },
      { name: 'vi – IV – I – V', degrees: [6,4,1,5], ctx: 'Corinho e louvor congregacional: o ciclo que gira no culto.' },
      { name: 'I – V – vi – IV', degrees: [1,5,6,4], ctx: 'Refrão que a igreja pega na primeira vez.' },
      { name: 'IV – V – iii – vi', degrees: [4,5,3,6], ctx: 'Ponte de hino moderno, sobe e cai no vi.' },
    ],
    instruments: ['organ', 'piano', 'band'], bpm: 76, beats: 4, seventh: false,
    keys: ['C','G','D','F','Bb','Eb','A','E'],
    method: { basis: "Sistema de números de Nashville — pensar em grau e transpor sem reescrever, do jeito que músico de igreja trabalha quando o tom muda pro vocalista — sobre a base funcional, no repertório raiz assembleiano.",
      protocol: [
      "Hino da Harpa como escola: I–IV–V sentido no osso antes de qualquer acorde bonito.",
      "Cadência do amém (IV–I) e final de frase ii–V–I reconhecidos de olhos fechados.",
      "Órgão e piano com tríade limpa, baixo na fundamental — igual ao culto, sem sétima jazzística.",
      "Transposição constante: mesma progressão, tonalidade nova a cada rodada, porque hino muda de tom conforme quem canta.",
      "Antecipação da subida de meio tom no refrão final: sentir a modulação chegando é ouvido assembleiano raiz.",
      ] },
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
    method: { basis: "Aprendizagem por padrões de estilo com prática variada: mesmos graus, andamento e tonalidades reais do gênero.",
      protocol: [
      "I–V e I–IV–V em Ré, Sol, Lá e Mi — tonalidades da sanfona e do violão.",
      "Andamento rápido (132 bpm) e troca a cada 2 tempos: reconhecimento tem que virar reflexo.",
      "Baixo como pista principal, igual ao zabumba marcando a harmonia.",
      "Velocidade sobe só depois da precisão: primeiro acertar devagar, depois no tempo do baião.",
      ] },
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
    method: { basis: "Progressão clássica de formação auditiva (modelo ABRSM/Karpinski): eco melódico, cadências, ditado harmônico e solfejo com dó móvel.",
      protocol: [
      "Inferir a tônica primeiro — é o processo fundamental da escuta tonal (Karpinski).",
      "Cadências perfeita, plagal, enganosa e meia identificadas no fim da frase.",
      "Inversões e todas as tonalidades, inclusive bemóis: função acima de posição.",
      "Cantar de volta (eco melódico) antes de nomear — produção e percepção juntas.",
      ] },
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
    method: { basis: "Harmonia funcional de jazz/bossa: ii–V–I em cadeia, sétimas como cor padrão e condução de vozes.",
      protocol: [
      "ii–V–I reconhecido como um bloco só (chunking), não três acordes soltos.",
      "Sétimas diatônicas sempre presentes: a cor faz parte da identidade do grau.",
      "Baixo desenhando a progressão — seguir a fundamental é seguir a harmonia.",
      "Tonalidades de bemol entram cedo, como no repertório real.",
      ] },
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
    method: { basis: "Sistema de números de Nashville aplicado ao ciclo de quatro acordes, com prática misturada de rotações.",
      protocol: [
      "I–V–vi–IV e suas rotações: reconhecer em que ponto do ciclo a música entrou.",
      "Banda completa e andamento de rádio — o contexto real onde o ouvido vai trabalhar.",
      "Antecipação: o ciclo é previsível, e prever é metade de tocar de ouvido.",
      "Transposição constante entre tonalidades de violão e piano.",
      ] },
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
    method: { basis: "Sistema de números no violão: ciclos do modão ao universitário, com foco no vi da sofrência.",
      protocol: [
      "I–V–vi–IV e I–IV–V em Sol, Ré, Lá, Mi e Dó — tonalidades de roda de violão.",
      "O vi como sinal emocional: reconhecer a queda pra sofrência antes dela chegar.",
      "Antecipação do refrão: o V anuncia, o ouvido confirma.",
      "Reconhecimento rápido pra acompanhar sem cifra, igual em roda de amigos.",
      ] },
  },
];
export const pathById = id => PATHS.find(p => p.id === id);
