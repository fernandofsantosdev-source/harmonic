// HARMONIC — Jornal: curiosidades da música (dados + funções puras, sem DOM/áudio)
// Artigo: { id, titulo, tema, resumo, corpo:[parágrafos],
//           demo?: exemplo sonoro | demoAB?: { a, b, rotuloA, rotuloB },
//           treinar?: { type, label } }
// Exemplo sonoro = mesmo formato de cursos.js:
//   { titulo, descricao, keyId?, graus?[], menor?, setima?, notas?[],
//     acordes?[[midi...]], bpm?, beats? }
// graus = progressão no campo maior (ou menor, se menor:true e keyId de
// MINOR_KEYS); notas = melodia nota a nota; acordes = acordes avulsos em MIDI.

export const TEMAS_JORNAL = [
  { id: 'todos',    label: 'Todos' },
  { id: 'harmonia', label: 'Harmonia' },
  { id: 'teoria',   label: 'Teoria' },
  { id: 'ouvido',   label: 'Ouvido' },
  { id: 'ritmo',    label: 'Ritmo' },
  { id: 'igreja',   label: 'Igreja e louvor' },
  { id: 'historia', label: 'História e curiosidades' },
];

const ARTIGO_J = (id, titulo, tema, resumo, corpo, extra = {}) =>
  ({ id, titulo, tema, resumo, corpo, ...extra });
const EX_JORNAL = (titulo, descricao, opts = {}) => ({ titulo, descricao, ...opts });

export const ARTIGOS = [
  ARTIGO_J('harmonia-negativa', 'Harmonia negativa: a progressão no espelho', 'harmonia',
    'Espelha cada nota em volta de um eixo e o I–V–vi–IV vira uma progressão menor estranha e bonita: Cm–Fm–E♭–Gm.',
    [
      'Harmonia negativa é um truque de espelho: em vez de tocar a progressão “pra cima” a partir da tônica, tu reflete cada nota pra baixo, em volta de um eixo imaginário. O eixo fica exatamente no meio do caminho entre a tônica e a dominante. Em Dó maior, tônica é Dó e dominante é Sol, então o eixo cai entre Mi♭ e Mi — bem no meio do acorde de Dó maior.',
      'A matemática é simples. Cada nota troca de lugar com a sua imagem no espelho: Dó ↔ Sol, Ré ↔ Fá, Mi ↔ Mi♭, Lá ↔ Si♭, Si ↔ Lá♭. Em número de semitom (Dó = 0), a fórmula é nota espelhada = (7 − nota) módulo 12. Se tu pensar em altura de verdade, com o eixo entre o Mi♭4 e o Mi4, cada nota MIDI m vira 127 − m. É só isso: nenhuma nota é inventada, todas são o reflexo exato de uma nota original.',
      'Aplica isso no ciclo mais famoso do pop e do louvor, I–V–vi–IV em Dó (C–G–Am–F), e olha o que sai: o C (Dó–Mi–Sol) espelha pra Sol–Mi♭–Dó, ou seja, Dó menor. O G (Sol–Si–Ré) vira Dó–Lá♭–Fá, Fá menor. O Am vira Mi♭ maior, e o F vira Sol menor. Resultado: Cm–Fm–E♭–Gm. A progressão “alegre” virou uma progressão menor, melancólica, mas com a mesma lógica interna — só que de cabeça pra baixo.',
      'Repara no detalhe mais bonito: o V, que é o acorde da tensão que empurra pra casa, espelha pro iv menor, que é um acorde de afastamento suave. No mundo do espelho, a força que puxava pra cima vira uma força que puxa pra baixo. Por isso a versão espelhada soa como uma “resolução ao contrário”: ela não pede pra voltar, ela desce e pousa.',
      'Na prática, ninguém precisa calcular espelho no meio do culto. O valor da harmonia negativa é outro: ela mostra que maior e menor são dois lados da mesma moeda, e que dá pra rearmonizar uma música conhecida trocando cada acorde pelo seu reflexo. Ouve o A e o B algumas vezes seguidas: é a mesma história contada do outro lado do espelho.',
    ],
    {
      demoAB: {
        rotuloA: 'Original: I–V–vi–IV em Dó',
        rotuloB: 'Espelho: Cm–Fm–E♭–Gm',
        a: EX_JORNAL('I–V–vi–IV em Dó maior', 'C – G – Am – F, o ciclo de quatro acordes.',
          { acordes: [[60, 64, 67], [59, 62, 67], [60, 64, 69], [57, 60, 65]] }),
        b: EX_JORNAL('O mesmo ciclo espelhado', 'Cm – Fm – E♭ – Gm. Cada nota é o reflexo exato da original: m vira 127 − m.',
          { acordes: [[60, 63, 67], [60, 65, 68], [58, 63, 67], [62, 67, 70]] }),
      },
      treinar: { type: 'acordes', label: 'Treinar a cor dos acordes: maior ou menor?' },
    }),

  ARTIGO_J('serie-harmonica', 'A série harmônica: uma nota só já é um acorde escondido', 'teoria',
    'Toda nota que tu ouve carrega uma escadinha de notas por cima dela — e é dessa escadinha que nascem a oitava, a quinta e a terça.',
    [
      'Quando tu toca um Dó grave no piano, não sai só um Dó. Sai o Dó fundamental e, junto, uma série de notas cada vez mais agudas e mais fracas: o Dó uma oitava acima, o Sol acima dele, outro Dó, um Mi, outro Sol, um Si♭ meio “torto”, outro Dó... Essa escadinha é a série harmônica, e ela existe em praticamente todo som musical, da corda do violão à tua voz.',
      'As notas da série seguem proporções simples: o dobro da frequência é a oitava, o triplo é a quinta acima da oitava, o quádruplo é duas oitavas, cinco vezes é a terça maior. Repara a ordem em que as notas novas aparecem: primeiro a oitava, depois a quinta, depois a terça. Não é coincidência que esses sejam justamente os intervalos mais “estáveis” da música — eles já vêm dentro do som.',
      'É por isso que o acorde maior soa tão natural: Dó–Mi–Sol são notas que a própria física coloca dentro de um Dó grave. E é também por isso que o baixo manda tanto na harmonia: a nota grave já carrega, escondidas, as notas que combinam com ela.',
      'Um detalhe curioso: o sétimo harmônico, aquele Si♭ “torto”, é bem mais baixo que o Si♭ do piano — uns 31 cents abaixo, quase um terço de semitom. O piano temperado arredonda essa nota; a natureza, não. Ouve a escadinha no exemplo, nota por nota, e tenta cantar junto as primeiras.',
    ],
    {
      demo: EX_JORNAL('A escadinha dentro de um Dó grave',
        'Dó, Dó, Sol, Dó, Mi, Sol, Si♭, Dó: os harmônicos 1 a 8 de um Dó grave (o Si♭ de verdade seria um pouco mais baixo que o do piano).',
        { notas: [36, 48, 55, 60, 64, 67, 70, 72], beats: 2 }),
      treinar: { type: 'afinacao', label: 'Treinar afinação e intervalos puros' },
    }),

  ARTIGO_J('por-que-o-v-resolve', 'Por que o V resolve? A nota que puxa pra casa', 'harmonia',
    'O acorde dominante cria uma expectativa quase física de voltar pra tônica. O culpado principal é uma notinha meio tom abaixo da casa.',
    [
      'Toca I–V e para. Fica um incômodo no ar, né? O V (Sol maior, em Dó) não é um lugar de descanso: ele pede continuação, e o ouvido sabe exatamente pra onde — de volta pro I. Essa força tem nome e endereço: a sensível, a nota Si, que fica só meio tom abaixo da tônica Dó.',
      'Meio tom é a menor distância do piano, e a sensível vive colada na tônica sem ser ela. Quando o Si aparece dentro do acorde de Sol, o ouvido trata ele como uma nota “quase em casa”, e a tendência de subir esse meio tomzinho é fortíssima. Some a isso o Ré e o Fá do V7, que também querem descer pra perto, e o acorde inteiro vira uma mola comprimida apontando pro I.',
      'Mas não é só física: é também costume. Tu ouviu V–I milhares de vezes, em hino, em pop, em trilha de filme. O cérebro aprendeu o roteiro e passa a esperar o final. É por isso que a resolução enganosa (V–vi) funciona: ela quebra um roteiro que tu nem sabia que tinha decorado.',
      'Entender isso muda o jeito de acompanhar: quem sente o V como tensão sabe segurar a frase, atrasar a resolução, criar expectativa no refrão. Ouve o exemplo e repara no alívio físico quando o último acorde chega.',
    ],
    {
      demo: EX_JORNAL('I–V7–I em Dó maior', 'Casa, tensão com sétima, casa. Sente a mola soltando no final.',
        { keyId: 'C', graus: [1, 5, 1], setima: true }),
      treinar: { type: 'cadence', label: 'Treinar cadências: como a frase pontua' },
    }),

  ARTIGO_J('tritono', 'O trítono: o intervalo que divide a oitava ao meio', 'teoria',
    'Seis semitons, nem quinta nem quarta: o trítono é o motor da tensão do V7 — e já foi chamado de “diabo na música”.',
    [
      'Entre o Si e o Fá, em Dó maior, moram seis semitons: três tons inteiros, daí o nome trítono. Ele é o único intervalo que divide a oitava exatamente ao meio, e por isso soa tão instável: o ouvido não sabe se ele quer abrir ou fechar.',
      'O trítono ganhou o apelido famoso de “diabolus in musica”, o diabo na música. A história de que ele era proibido é exagerada — o que acontecia é que, no contraponto antigo, ele era evitado porque era difícil de conduzir bem. Apelido pegou, lenda cresceu.',
      'Hoje o trítono é trabalhador essencial: ele mora dentro de todo acorde dominante com sétima. No G7 (Sol–Si–Ré–Fá), o par Si–Fá é o trítono, e é ele que faz o acorde querer resolver: o Si sobe meio tom pro Dó, o Fá desce meio tom pro Mi, e a tensão desmancha no acorde de casa.',
      'Truque de ouvido: se tu ouvir um acorde com aquela tensão “apertada” de dominante, procura o trítono dentro dele. Achou o par de notas a seis semitons, achou o motor da resolução — e achou também a porta pra substituição de dominante que o jazz tanto usa.',
    ],
    {
      demo: EX_JORNAL('G7 resolvendo em C', 'O Si sobe pro Dó e o Fá desce pro Mi: o trítono desmanchando.',
        { acordes: [[55, 59, 65], [60, 64, 67]] }),
      treinar: { type: 'tensoes', label: 'Treinar tensões e dominantes' },
    }),

  ARTIGO_J('temperamento-igual', 'Teu piano é “desafinado” de propósito', 'historia',
    'O temperamento igual reparte o erro entre todas as notas pra tu poder tocar em qualquer tom. A quinta fica quase perfeita; a terça, nem tanto.',
    [
      'Afinação perfeita em todos os tons ao mesmo tempo é matematicamente impossível. Se tu afinar doze quintas puras em sequência (Dó–Sol–Ré–Lá...), não volta pro Dó de onde saiu: passa um pouquinho, uns 23 cents — a famosa coma pitagórica. A natureza não fecha a conta, então alguém precisa ceder.',
      'O temperamento igual, que é o sistema do piano e do violão moderno, resolve repartindo o erro: cada semitom vale exatamente o mesmo, e todas as tonalidades ficam igualmente (im)perfeitas. A quinta temperada tem 700 cents contra 702 da quinta pura — só 2 cents estreita, praticamente perfeita. Já a terça maior temperada tem 400 cents contra 386 da terça pura: 14 cents larga, e é por isso que acorde maior no piano tem aquele brilho meio “aceso” comparado a um coral bem afinado.',
      'Antes desse compromisso virar padrão, cada tonalidade tinha um caráter próprio: alguns tons soavam doces, outros ásperos, e compositores escolhiam o tom pelo “sabor”. Com o temperamento igual, todos os tons ficaram utilizáveis e transpor virou trivial — em troca, perdemos os sabores e ganhamos praticidade.',
      'O exemplo abaixo toca no piano do app, que é temperado como qualquer piano: ouve a quinta e depois a terça. A diferença de cents não aparece aqui porque o instrumento já vem com o compromisso embutido — ela aparece quando um coral ou um quarteto de cordas “corrige” a terça de ouvido e o acorde de repente fica mais doce.',
    ],
    {
      demoAB: {
        rotuloA: 'A quinta (700 cents, quase pura)',
        rotuloB: 'A terça maior (400 cents, 14 larga)',
        a: EX_JORNAL('Dó–Sol', 'A quinta temperada: só 2 cents abaixo da quinta pura de 702.', { acordes: [[60, 67]] }),
        b: EX_JORNAL('Dó–Mi', 'A terça temperada: 14 cents acima da terça pura de 386. É o brilho do piano.', { acordes: [[60, 64]] }),
      },
      treinar: { type: 'afinacao', label: 'Treinar o ouvido pra afinação fina' },
    }),

  ARTIGO_J('circulo-de-quintas', 'O círculo de quintas: o mapa dos tons', 'teoria',
    'Subindo de quinta em quinta, tu visita os 12 tons e volta pra casa. Cada passo adiciona um sustenido — e mostra quem é vizinho de quem.',
    [
      'Pega o Dó e sobe uma quinta: Sol. Do Sol, outra quinta: Ré. Depois Lá, Mi, Si, Fá#... Seguindo assim, tu passa pelos 12 tons e volta pro Dó. Esse passeio é o círculo de quintas, e ele é o mapa mais útil da teoria musical.',
      'Cada passo no sentido das quintas adiciona um sustenido na armadura: Dó não tem nenhum, Sol tem um (Fá#), Ré tem dois, Lá tem três. No sentido contrário, descendo de quinta (ou subindo de quarta), entram os bemóis: Fá tem um, Si♭ tem dois, Mi♭ tem três. A ordem dos sustenidos e bemóis que tu decora na aula é só o círculo sendo lido em voz alta.',
      'O círculo também mostra vizinhança: tons próximos compartilham quase todas as notas, por isso modular pra um tom vizinho soa suave, e pra um tom do outro lado do círculo soa como viagem. E cada tom maior tem sua relativa menor colada nele no mapa — Dó maior e Lá menor dividem as mesmas notas.',
      'Na prática de igreja: se o vocalista pede “sobe meio tom”, tu andou um passo enorme no círculo. Se pede “sobe um tom”, foram dois passos. Quem enxerga o mapa transpõe sem pânico.',
    ],
    {
      demo: EX_JORNAL('Subindo de quinta em quinta', 'Dó – Sol – Ré – Lá – Mi – Si – Fá#: cada nota é a dominante da anterior.',
        { notas: [60, 67, 62, 69, 64, 71, 66], beats: 2 }),
      treinar: { type: 'modulacao', label: 'Treinar modulação e mudança de tom' },
    }),

  ARTIGO_J('modos-gregos', 'Modos gregos sem decoreba: mesmas notas, outro centro', 'teoria',
    'Dórico, mixolídio e companhia não são escalas novas: são as notas de sempre ouvidas a partir de outro endereço.',
    [
      'Toca as teclas brancas de Dó a Dó: isso é o modo jônio, a escala maior. Agora toca as mesmas teclas brancas de Ré a Ré, com o Ré como centro: isso é o dórico. De Mi a Mi, frígio; de Fá, lídio; de Sol, mixolídio; de Lá, eólio (a menor natural); de Si, lócrio. Sete modos, um único conjunto de notas — o que muda é onde fica a “casa”.',
      'O truque pra não decorar: cada modo é uma escala conhecida com uma nota alterada. O dórico é uma escala menor com a sexta maior — é o menor que soa esperançoso, muito usado em louvor e em groove. O mixolídio é uma escala maior com a sétima menor — o maior “relaxado” do rock e de muito refrão congregacional que usa o ♭VII.',
      'O segredo pra ouvir modo de verdade é o centro: se tu tocar as notas brancas sem um baixo ou um acorde segurando o Ré, teu ouvido volta pro Dó e o dórico some. Modo só existe com referência. Por isso, pra estudar, toca a escala sobre um acorde parado ou um pedal da tônica do modo.',
      'Ouve o exemplo: as mesmas notas brancas, primeiro centradas em Dó, depois em Ré. A cor muda sem nenhuma nota nova entrar.',
    ],
    {
      demoAB: {
        rotuloA: 'Jônio: teclas brancas centradas em Dó',
        rotuloB: 'Dórico: as mesmas teclas, centradas em Ré',
        a: EX_JORNAL('Dó maior subindo', 'Dó Ré Mi Fá Sol Lá Si Dó.', { notas: [60, 62, 64, 65, 67, 69, 71, 72] }),
        b: EX_JORNAL('Ré dórico subindo', 'Ré Mi Fá Sol Lá Si Dó Ré — menor com sexta maior, o menor esperançoso.', { notas: [62, 64, 65, 67, 69, 71, 72, 74] }),
      },
      treinar: { type: 'escalas', label: 'Treinar escalas e modos' },
    }),

  ARTIGO_J('cadencia-de-engano', 'Cadência de engano: o V que promete casa e entrega emoção', 'harmonia',
    'Quando o dominante resolve no vi em vez do I, a música ganha fôlego — e o coração aperta um pouquinho.',
    [
      'A cadência mais esperada da música é V–I: tensão, casa, ponto final. A cadência de engano (ou resolução enganosa) troca o destino: o V resolve no vi. Em Dó maior, em vez de G–C, vem G–Am. O ouvido, que já tinha assinado o contrato do ponto final, recebe uma vírgula emotiva.',
      'Funciona porque o vi é parente próximo do I: Am (Lá–Dó–Mi) compartilha duas notas com C (Dó–Mi–Sol), inclusive a tônica Dó. Então a sensível Si ainda resolve subindo pro Dó — a promessa é meio cumprida — mas o acorde que recebe é menor, e a sensação é de “quase em casa, mas ainda não”.',
      'Compositores usam isso pra prolongar a frase: cada vez que a música parece que vai acabar, o engano relança o ciclo. É o motor de muita ponte de louvor e de balada pop que gira sem pousar. Se tu acompanhar alguém e sentir que “era pra ter acabado, mas continuou”, provavelmente foi um V–vi.',
      'Ouve a progressão e repara no terceiro pra quarto acorde: o corpo espera o C, vem o Am. Esse “quase” é a cadência de engano trabalhando.',
    ],
    {
      demo: EX_JORNAL('I–IV–V–vi em Dó maior', 'C – F – G – Am: o V promete o C e entrega o Am.',
        { keyId: 'C', graus: [1, 4, 5, 6] }),
      treinar: { type: 'anticipation', label: 'Treinar antecipação: o que vem depois do V?' },
    }),

  ARTIGO_J('emprestimo-modal', 'Empréstimo modal no louvor: o iv que faz chorar', 'igreja',
    'Pegar um acorde “emprestado” do tom menor paralelo é o truque por trás daquele momento em que o louvor aperta o coração.',
    [
      'Em Dó maior, o acorde de Fá é maior (F). Mas volta e meia aparece um Fá menor (Fm) no meio de uma música em Dó maior — aquele acorde que escurece tudo por um compasso e faz a congregação suspirar. Ele não pertence ao campo maior: foi emprestado do Dó menor, o tom menor paralelo (mesma tônica, outra família). Isso é empréstimo modal.',
      'Os empréstimos mais comuns no louvor são o iv menor (Fm em Dó), o ♭VI (Lá♭ maior) e o ♭VII (Si♭ maior). Todos vêm do menor paralelo e todos trazem uma cor de melancolia ou de grandiosidade que o campo maior sozinho não tem.',
      'O caminho clássico é IV–iv–I: Fá maior abre, Fá menor escurece (só uma nota muda, o Lá vira Lá♭), e o Dó maior recebe de volta. É uma descida cromática disfarçada de acorde, e o efeito emocional é desproporcional ao tamanho da mudança: uma notinha meio tom abaixo.',
      'Quem acompanha de ouvido precisa reconhecer o empréstimo sem travar: se o acorde “não devia estar ali” mas soa lindo, provavelmente é empréstimo modal — e ele costuma resolver de volta pra casa logo em seguida.',
    ],
    {
      demo: EX_JORNAL('C – F – Fm – C', 'O iv emprestado do menor paralelo: só o Lá vira Lá♭, e o clima muda inteiro.',
        { acordes: [[60, 64, 67], [65, 69, 72], [65, 68, 72], [60, 64, 67]] }),
      treinar: { type: 'modulacao', label: 'Treinar acordes fora do campo' },
    }),

  ARTIGO_J('sistema-nashville', 'Sistema Nashville: a cifra só com números', 'igreja',
    'Músicos de sessão escrevem 1–4–5–6m em vez de nomes de acordes — e assim a música muda de tom sem reescrever nada.',
    [
      'O sistema Nashville nasceu entre músicos de sessão que precisavam gravar rápido e mudar o tom da música em cima da hora, conforme a voz do cantor. A solução: escrever os acordes como números em relação à tônica. Em qualquer tom, 1 é a casa, 4 é a subdominante, 5 é o dominante, 6m é a relativa menor.',
      'Uma progressão de louvor escrita como 6m–4–1–5 funciona em Sol (Em–C–G–D), em Lá (F#m–D–A–E) ou em Si♭, sem mudar uma vírgula da folha. Tracinhos e sublinhados indicam quantos tempos cada acorde dura, e símbolos extras marcam inversões e dominantes secundários.',
      'É exatamente o pensamento deste app: grau e função, não nome de acorde. Quem lê número transpõe na hora; quem decora nome fica refém do tom em que aprendeu. Quando o líder de louvor falar “começa no seis”, ele está falando Nashville sem saber.',
      'Ouve o ciclo 6m–4–1–5 em Sol e imagina a mesma folha valendo pra qualquer vocalista, em qualquer tom.',
    ],
    {
      demo: EX_JORNAL('6m–4–1–5 em Sol maior', 'Em – C – G – D. Em números, vale pra todo tom.',
        { keyId: 'G', graus: [6, 4, 1, 5], beats: 2 }),
      treinar: { type: 'recognition', label: 'Treinar reconhecer graus de ouvido' },
    }),

  ARTIGO_J('subida-meio-tom', 'Por que subir meio tom no refrão final emociona tanto?', 'harmonia',
    'A modulação de meio tom é o truque mais manjado do pop e do louvor — e continua funcionando. Tem motivo.',
    [
      'Chega o último refrão, a banda sobe meio tom, e de repente tudo parece maior: a voz fica mais aguda e brilhante, os instrumentos soam mais tensos, a congregação canta mais alto sem perceber. É a modulação “de caminhoneiro”, apelido carinhoso pra subida brusca de meio tom ou um tom no final da música.',
      'Funciona por três motivos somados. Primeiro, novidade: o ouvido já decorou o refrão naquele tom, e a mudança quebra a previsão no melhor momento. Segundo, tessitura: cantar um pouquinho mais alto exige mais do corpo, e esse esforço vira emoção audível. Terceiro, brilho: notas mais agudas têm harmônicos mais presentes, e o arranjo inteiro parece acender.',
      'O risco é virar clichê: se toda música sobe, nenhuma sobe. Arranjadores bons guardam a subida pra quando a letra pede clímax de verdade — ou preparam com um dominante do tom novo pra subida soar inevitável em vez de forçada.',
      'Ouve o mesmo ciclo em Dó e depois em Ré♭, meio tom acima. A progressão é idêntica; a sensação de “agora vai” é o meio tom trabalhando.',
    ],
    {
      demoAB: {
        rotuloA: 'O ciclo em Dó maior',
        rotuloB: 'O mesmo ciclo meio tom acima, em Ré♭',
        a: EX_JORNAL('I–V–vi–IV em Dó', 'C – G – Am – F.', { keyId: 'C', graus: [1, 5, 6, 4], beats: 2 }),
        b: EX_JORNAL('I–V–vi–IV em Ré♭', 'D♭ – A♭ – B♭m – G♭. Mesma história, um degrau acima.', { keyId: 'Db', graus: [1, 5, 6, 4], beats: 2 }),
      },
      treinar: { type: 'modulacao', label: 'Treinar modulação e mudança de tom' },
    }),

  ARTIGO_J('ouvido-absoluto-relativo', 'Ouvido absoluto x relativo: qual deles tu precisa?', 'ouvido',
    'Reconhecer uma nota isolada é raro e impressiona. Mas quem acompanha música de verdade usa outra habilidade — treinável.',
    [
      'Ouvido absoluto é reconhecer ou produzir uma nota sem nenhuma referência: alguém toca um Fá# no piano da sala ao lado e a pessoa diz “Fá#”. É uma habilidade rara, que costuma aparecer cedo na vida, muito ligada a começar a estudar música ainda criança. Não é requisito pra tocar bem — a imensa maioria dos músicos profissionais não tem.',
      'Ouvido relativo é reconhecer relações: esse acorde é o V, aquela melodia subiu uma terça, esse baixo desceu pra relativa menor. Ele não depende do nome da nota, e sim da função dentro da tonalidade. É ele que permite acompanhar um hino em qualquer tom, tirar uma música do rádio e perceber que o refrão “abriu” pro IV.',
      'A diferença prática: o ouvido absoluto te diz o nome; o relativo te diz o significado. Num culto, quando o vocalista entra num tom diferente do ensaio, quem salva a banda é o relativo. E a boa notícia: relativo se treina, em qualquer idade, com prática curta e constante — é exatamente o que este app faz.',
      'Ouve os dois exemplos: no A, uma nota sozinha, sem contexto — tenta nomear. No B, uma progressão inteira: mesmo sem saber o tom, tu sente casa, abertura, tensão, casa. Isso é o ouvido relativo trabalhando.',
    ],
    {
      demoAB: {
        rotuloA: 'Uma nota sozinha: qual é?',
        rotuloB: 'Uma progressão: sente as funções?',
        a: EX_JORNAL('Nota isolada', 'Sem referência, nomear isso é ouvido absoluto. (É um Fá#.)', { notas: [66], beats: 4 }),
        b: EX_JORNAL('I–IV–V–I em Sol maior', 'G – C – D – G. Tu não precisa dos nomes pra sentir a história.', { keyId: 'G', graus: [1, 4, 5, 1] }),
      },
      treinar: { type: 'function', label: 'Treinar funções: repousa, prepara ou tensiona?' },
    }),

  ARTIGO_J('menor-triste', 'Por que o menor soa “triste”? (Não é bem assim)', 'ouvido',
    'A terça menor tem cor melancólica, mas “menor = triste” é uma simplificação cultural. Tem música menor pra dançar e maior pra chorar.',
    [
      'Troca a terça de um acorde maior por uma terça menor — em Dó, o Mi vira Mi♭ — e a cor muda na hora: o brilho vira sombra. Essa associação entre menor e tristeza é tão forte no ouvido ocidental que parece lei da física. Não é: é em grande parte aprendizado. A gente cresce ouvindo menor em cena de luto e maior em cena de festa, e o cérebro registra o roteiro.',
      'A prova: tem muita música menor feita pra dançar e comemorar — forró, flamenco, groove e metade do pop dançante moram em tom menor sem ninguém chorar. E tem música maior de chorar: uma balada lenta em Dó maior, com a melodia certa, desmancha qualquer um. Andamento, timbre, letra e contexto pesam tanto quanto a terça.',
      'Dito isso, a terça menor tem sim uma qualidade acústica própria: ela não aparece tão cedo na série harmônica quanto a terça maior, então o acorde menor soa um pouco menos “fundido” com o baixo, mais introspectivo. É uma tendência, não um destino.',
      'Ouve o A e o B: o mesmo acorde, só a terça muda. A cor muda, mas quem decide se é tristeza ou dança é o resto da música.',
    ],
    {
      demoAB: {
        rotuloA: 'Dó maior: a terça brilha',
        rotuloB: 'Dó menor: só a terça desceu meio tom',
        a: EX_JORNAL('C maior', 'Dó – Mi – Sol.', { acordes: [[60, 64, 67]] }),
        b: EX_JORNAL('C menor', 'Dó – Mi♭ – Sol. Uma nota mudou, a cor inteira mudou.', { acordes: [[60, 63, 67]] }),
      },
      treinar: { type: 'menor', label: 'Treinar o campo menor' },
    }),

  ARTIGO_J('baixo-e-inversao', 'O baixo manda: inversões mudam o acorde sem trocar as notas', 'harmonia',
    'As mesmas três notas, com outro baixo, viram outra história. É por isso que C/E não é só “um C diferente”.',
    [
      'Um acorde tem notas, mas quem manda na sensação é a nota mais grave. C maior com baixo em Dó (C) é repouso sólido. O mesmo C com baixo em Mi (C/E, primeira inversão) soa mais leve, em movimento, como se estivesse de passagem. Com baixo em Sol (C/G, segunda inversão), vira quase uma pergunta, pedindo pra andar.',
      'Isso acontece porque o ouvido interpreta o conjunto a partir do baixo: a nota grave funciona como “fundação” e as outras são ouvidas em relação a ela. Trocar a fundação muda a função percebida, mesmo com as mesmas notas em cima.',
      'Na prática, inversão é ferramenta de linha de baixo: em vez de o baixo pular de fundamental em fundamental, ele pode caminhar por graus conjuntos — C, C/E, F, por exemplo — e a música ganha uma melodia grave escondida. Muita “sofisticação” de arranjo de louvor é só isso: baixo andando bonito embaixo de acordes simples.',
      'Ouve o A e o B: as notas de cima são idênticas, só o baixo muda de Dó pra Mi. Repara como o B parece “a caminho” de algum lugar.',
    ],
    {
      demoAB: {
        rotuloA: 'C com baixo em Dó: repouso',
        rotuloB: 'C/E, baixo em Mi: de passagem',
        a: EX_JORNAL('C (posição fundamental)', 'Baixo em Dó, acorde de Dó maior em cima.', { acordes: [[48, 60, 64, 67]] }),
        b: EX_JORNAL('C/E (1ª inversão)', 'Mesmas notas em cima, baixo em Mi. Soa em movimento.', { acordes: [[52, 60, 64, 67]] }),
      },
      treinar: { type: 'inversoes', label: 'Treinar inversões pelo baixo' },
    }),

  ARTIGO_J('blue-note', 'Blue note: a nota que fica entre a tristeza e a alegria', 'historia',
    'No blues, a terça não é maior nem menor: ela desliza entre as duas. Essa nota “errada” virou a alma de um gênero inteiro.',
    [
      'A escala de blues tem uma nota especial: a blue note, que mora entre a terça menor e a terça maior — e também entre a quinta diminuta e a perfeita. No piano ela não existe direito, porque o piano só tem teclas fixas. Na guitarra e na voz, ela aparece com bend: a nota começa menor e desliza pra maior, e é esse deslize que arrepia.',
      'A blue note nasceu do encontro de tradições musicais africanas, com suas escalas e inflexões vocais, com a harmonia europeia dos acordes maiores. O resultado é uma tensão expressiva: a melodia canta “menor” sobre um acorde maior, e esse atrito vira emoção em vez de erro.',
      'Hoje a blue note está em todo lugar: rock, soul, gospel, e até no louvor contemporâneo quando o vocalista “escorrega” pra nota de chegada. Quem canta com melisma e bend está, sem saber, usando a gramática do blues.',
      'No exemplo, a escala de blues em Lá sobe e o Mi♭ (a blue note) resolve pro Mi natural logo em seguida. No piano é um salto seco; imagina esse passo como um deslize contínuo, que é como a voz e a guitarra fazem.',
    ],
    {
      demo: EX_JORNAL('Escala de blues em Lá', 'Lá – Dó – Ré – Mi♭ – Mi – Sol – Lá. O Mi♭ é a blue note, escorregando pro Mi.',
        { notas: [57, 60, 62, 63, 64, 67, 69] }),
      treinar: { type: 'melodia', label: 'Treinar melodia de ouvido' },
    }),

  ARTIGO_J('swing', 'Swing: as colcheias que mancavam de propósito', 'ritmo',
    'No swing, a segunda colcheia atrasa e a música ganha balanço. Não é erro de tempo: é o groove.',
    [
      'Na leitura “reta”, duas colcheias dividem o tempo em metades iguais: tá-tá, tá-tá. No swing, a divisão é desigual: a primeira colcheia dura mais, a segunda atrasa e vem curta, algo perto de uma tercina — táá-tá, táá-tá. Esse atraso sistemático é o que faz o jazz e o shuffle balançarem em vez de marcharem.',
      'A proporção não é fixa: em andamento lento, o swing é bem marcado, quase tercina perfeita; conforme acelera, as colcheias vão “endireitando”, porque não dá tempo de atrasar tanto. Por isso swing não se escreve com precisão na partitura — se aprende ouvindo e tocando junto.',
      'O swing mora em muito mais lugar que o jazz: no shuffle do blues, no balanço de muito louvor com pegada gospel, no forró e no samba têm seus próprios atrasos característicos. Groove, no fundo, é o conjunto de micro-atrasos e adiantamentos que um estilo inteiro concorda em fazer.',
      'O exemplo toca a melodia reta, do jeito que o app sabe tocar. Ouve e imagina cada segunda nota atrasando um pouquinho, encostando na próxima: esse “mancar” imaginado é o swing.',
    ],
    {
      demo: EX_JORNAL('Colcheias retas (imagina o atraso)', 'O app toca reto; o swing atrasaria cada segunda nota, perto de uma tercina.',
        { notas: [60, 64, 67, 64, 60, 64, 67, 64], bpm: 132 }),
      treinar: { type: 'ritmo', label: 'Treinar ritmo e groove' },
    }),

  ARTIGO_J('seis-por-oito', '6/8 no louvor: a balada que balança em dois pulsos', 'igreja',
    'Muito louvor lento não está em 4/4: está em 6/8, com dois pulsos grandes de três. Contar certo muda o jeito de tocar.',
    [
      'O compasso 6/8 tem seis colcheias por compasso, mas elas se agrupam em dois pulsos de três: 1-2-3, 4-5-6. O corpo sente dois balanços grandes, como uma rede ou um barco — é o compasso das baladas de louvor que “embalam”, muito comum em música congregacional lenta.',
      'A confusão clássica é com o 3/4, a valsa: também tem três, mas são três pulsos, não dois grupos de três. Em 6/8 tu balança de um lado pro outro; em 3/4 tu gira. A bateria entrega: no 6/8, o bumbo e a caixa marcam os dois pulsos grandes, e o resto preenche em tercinas.',
      'Pra quem acompanha no violão ou teclado, pensar em dois pulsos muda a mão direita: em vez de marcar quatro tempos retos, tu desenha o balanço 1-2-3, 4-5-6, deixando o acorde respirar. É a diferença entre a balada soar “quadrada” ou soar como louvor de verdade.',
      'Ouve o ciclo com cada acorde durando um pulso grande de três: sente o balanço de dois lados, não a marcha de quatro.',
    ],
    {
      demo: EX_JORNAL('vi–IV–I–V em Sol, pulsos de três', 'Cada acorde dura um grupo de 3 colcheias: balança 1-2-3, 4-5-6.',
        { keyId: 'G', graus: [6, 4, 1, 5], bpm: 66, beats: 3 }),
      treinar: { type: 'metrica', label: 'Treinar métrica e compassos' },
    }),

  ARTIGO_J('capotraste', 'Capotraste: a forma é a mesma, o tom é outro', 'igreja',
    'O capotraste encurta o braço do violão e sobe tudo de meio tom em meio tom — sem tu reaprender nenhum acorde.',
    [
      'Capotraste é uma presilha que aperta todas as cordas numa casa do violão, funcionando como uma pestana móvel. Com ele na casa 2, as cordas soltas soam um tom acima: a forma de Sol vira som de Lá, a forma de Dó vira Ré, a forma de Mi menor vira Fá# menor. Tu toca as formas que já sabe; quem transpõe é a presilha.',
      'Cada casa sobe meio tom. Capo na 1: meio tom. Na 2: um tom. Na 3: um tom e meio. É a ferramenta perfeita pra ajustar a música à voz do vocalista sem brigar com acordes cheios de pestana — e pra manter o timbre das cordas soltas, que é parte do som do violão de louvor.',
      'O cuidado é o contrário também: capo alto demais deixa o som fino e apertado, e a afinação pode sofrer se a presilha apertar demais. E quem toca junto precisa saber o tom que está SOANDO, não o da forma: “tô em Sol com capo 2” significa, pra banda, Lá maior.',
      'Ouve o A e o B: mesma progressão, mesmas formas imaginadas — o B é o som com capo na casa 2, um tom acima.',
    ],
    {
      demoAB: {
        rotuloA: 'Formas em Sol, sem capo',
        rotuloB: 'Mesmas formas, capo na casa 2: soa Lá',
        a: EX_JORNAL('I–IV–V–I em Sol', 'G – C – D – G, o som das formas abertas.', { keyId: 'G', graus: [1, 4, 5, 1] }),
        b: EX_JORNAL('I–IV–V–I soando em Lá', 'A – D – E – A. As mãos fazem Sol; o capo entrega Lá.', { keyId: 'A', graus: [1, 4, 5, 1] }),
      },
      treinar: { type: 'ferramentas', label: 'Abrir as ferramentas de transposição' },
    }),

  ARTIGO_J('voz-e-tessitura', 'Tessitura: o tom certo é o da voz, não o da gravação', 'igreja',
    'Extensão é tudo que a voz alcança; tessitura é onde ela mora confortável. Transpor pro vocalista não é vergonha: é arranjo.',
    [
      'Toda voz tem uma extensão: da nota mais grave à mais aguda que ela consegue emitir, nem que seja espremendo. Mas o que importa pra cantar uma música inteira, com letra, emoção e fôlego, é a tessitura: a faixa onde a voz mora confortável, com timbre bonito e sem esforço. Uma música pode “caber” na extensão e ainda assim cansar, porque o refrão inteiro mora no teto da voz.',
      'É por isso que o tom da gravação original não é sagrado. O cantor famoso gravou no tom da tessitura dele; o vocalista da tua igreja tem outra. Transpor meio tom ou um tom pra baixo (ou pra cima) não enfraquece a música — coloca a melodia onde ela pode ser cantada de verdade, e a congregação agradece junto, porque voz coletiva também tem tessitura estreita.',
      'Regra prática de ensaio: acha a nota mais aguda do refrão e a mais grave do verso. Se a aguda exige grito e a grave some, o tom está errado pra aquela voz, por mais “original” que seja. Muda o tom, não a pessoa.',
      'O exemplo sobe uma escadinha de notas: imagina uma melodia morando só nas últimas notas, no limite. É assim que um tom mal escolhido soa por dentro.',
    ],
    {
      demo: EX_JORNAL('Subindo até o teto da voz', 'Lá – Dó – Mi – Sol – Lá – Dó: cada degrau pede mais da voz. Refrão não devia morar no último.',
        { notas: [57, 60, 64, 67, 69, 72], beats: 2 }),
      treinar: { type: 'sing', label: 'Treinar cantando as notas' },
    }),

  ARTIGO_J('pedal-point', 'Pedal point: o baixo que se recusa a andar', 'harmonia',
    'Enquanto os acordes passeiam em cima, o baixo fica parado numa nota só — e a tensão que isso cria é deliciosa.',
    [
      'Pedal point é uma nota grave sustentada ou repetida enquanto a harmonia muda em cima dela. O nome vem dos pedais do órgão, onde o organista segurava uma nota com o pé enquanto as mãos passeavam. Hoje o truque aparece no baixo do louvor, no synth grave do pop e em qualquer arranjo que queira tensão controlada.',
      'O efeito é uma mistura de estabilidade e atrito: o baixo parado diz “estamos em casa”, mas os acordes de cima criam dissonâncias temporárias contra ele. Quando a harmonia finalmente volta a concordar com o pedal, a resolução é mais satisfatória do que se tudo tivesse andado junto.',
      'O pedal mais comum é na tônica (baixo em Dó, acordes passeando) ou na dominante, segurando a tensão antes do refrão — aquele baixo em Sol que a banda segura enquanto a harmonia gira, até soltar tudo no I. Quem ouve baixo parado com acorde mudando já sabe: vem resolução aí.',
      'Ouve o exemplo: o baixo em Dó não sai do lugar, e os acordes de cima vão e voltam. Repara no atrito do meio e no alívio do final.',
    ],
    {
      demo: EX_JORNAL('Pedal em Dó', 'Baixo parado em Dó; em cima, C – Dm – G – C passeiam e voltam.',
        { acordes: [[48, 60, 64, 67], [48, 62, 65, 69], [48, 59, 62, 67], [48, 60, 64, 67]] }),
      treinar: { type: 'bass', label: 'Treinar ouvir o baixo' },
    }),

  ARTIGO_J('ostinato', 'Ostinato: a repetição que vira groove', 'ritmo',
    'Um padrão curto repetido sem parar pode ser hipnótico, dançante ou tenso. A diferença está no que muda em volta dele.',
    [
      'Ostinato, do italiano “obstinado”, é um padrão melódico ou rítmico curto que se repete teimosamente enquanto o resto da música acontece. O riff de guitarra que não sai, o arpejo de piano que gira no louvor, a linha de baixo que martela: tudo ostinato.',
      'A repetição faz duas coisas ao mesmo tempo. Ela cria chão: o ouvido se apoia no padrão e passa a prestar atenção no que muda em cima — melodia, harmonia, dinâmica. E cria expectativa: quando o padrão finalmente quebra ou muda, o impacto é enorme, porque tu já tinha decorado o ciclo.',
      'É por isso que tanta música de louvor e pop funciona com quatro acordes em loop: o ciclo harmônico é um ostinato, e a emoção vem do que a melodia e o arranjo fazem sobre ele. Repetição não é pobreza; é moldura. Pobre é repetir sem nada acontecer dentro da moldura.',
      'Ouve o padrão de quatro notas girando duas vezes e imagina uma melodia por cima: o ostinato segura o chão pra ela voar.',
    ],
    {
      demo: EX_JORNAL('Padrão de quatro notas em loop', 'Dó – Sol – Mi – Sol, duas voltas. O chão repetido que segura a música.',
        { notas: [60, 67, 64, 67, 60, 67, 64, 67], bpm: 100 }),
      treinar: { type: 'ritmo', label: 'Treinar ritmo e padrões' },
    }),

  ARTIGO_J('pergunta-resposta', 'Pergunta e resposta: a melodia conversa', 'ouvido',
    'Frases melódicas costumam vir em pares: uma pergunta que termina suspensa, uma resposta que pousa em casa.',
    [
      'Canta mentalmente o começo de qualquer hino conhecido e repara: a primeira frase termina “no ar”, pedindo continuação; a segunda frase responde e pousa. Esse par é a estrutura pergunta–resposta (antecedente e consequente), a gramática mais básica da melodia ocidental.',
      'A pergunta costuma terminar longe de casa: na dominante, ou numa nota que pede resolução, muitas vezes com a melodia subindo no final, como quem levanta a sobrancelha. A resposta repete o começo da pergunta, mas muda o final pra pousar na tônica. É conversa: mesma abertura, desfecho diferente.',
      'Quem reconhece pergunta e resposta tira melodia de ouvido muito mais rápido, porque para de decorar nota por nota e passa a ouvir frases. E quem compõe ou improvisa usa o par pra criar sentido: pergunta sem resposta deixa tensão; resposta sem pergunta não tem graça.',
      'Ouve o A, que sobe e fica suspenso, e depois o B, que desce e pousa em casa. Tu sente a conversa mesmo sem letra nenhuma.',
    ],
    {
      demoAB: {
        rotuloA: 'Pergunta: sobe e fica no ar',
        rotuloB: 'Resposta: desce e pousa em casa',
        a: EX_JORNAL('Frase-pergunta', 'Mi – Sol – Lá – Si: termina suspensa, pedindo continuação.', { notas: [64, 67, 69, 71], beats: 2 }),
        b: EX_JORNAL('Frase-resposta', 'Lá – Sol – Mi – Dó: desce e pousa na tônica. Ponto final.', { notas: [69, 67, 64, 60], beats: 2 }),
      },
      treinar: { type: 'melodia', label: 'Treinar melodia e frases' },
    }),

  ARTIGO_J('timbre-harmonicos', 'Timbre: por que piano e violão não soam igual na mesma nota?', 'teoria',
    'A nota é a mesma, a altura é a mesma — o que muda é a receita de harmônicos e o jeito que o som nasce e morre.',
    [
      'Toca um Dó central no piano e o mesmo Dó no violão: ninguém confunde os dois, embora a altura seja idêntica. Essa “cor” do som é o timbre, e ele vem de duas coisas: a receita de harmônicos (quais notas da série harmônica estão presentes e com que força) e o envelope (como o som ataca, sustenta e morre).',
      'Uma flauta tem poucos harmônicos e soa “pura”, quase um apito. Um violino ou uma guitarra com distorção têm harmônicos fortes até bem agudos, e soam ásperos e brilhantes. O piano tem ataque percussivo e decaimento longo; o órgão sustenta igualzinho enquanto a tecla estiver apertada. Mesma nota, receitas diferentes.',
      'É por isso que arranjo importa tanto quanto harmonia: trocar o piano por um pad, ou a guitarra limpa por uma com drive, muda a emoção da mesma progressão. E é por isso que equalizador funciona: ele não muda as notas, muda a receita — corta ou reforça regiões de harmônicos.',
      'No exemplo, o A é a nota “pura”, só o fundamental. O B empilha os harmônicos dela um por um: ouve como o som ganha corpo e brilho sem a nota mudar.',
    ],
    {
      demoAB: {
        rotuloA: 'Só o fundamental: som puro',
        rotuloB: 'Com harmônicos empilhados: som com corpo',
        a: EX_JORNAL('Dó sozinho', 'Um Dó só, sem companhia: o som mais “limpo” possível.', { notas: [60], beats: 4 }),
        b: EX_JORNAL('Dó e seus harmônicos', 'Dó – Dó – Sol – Dó: a escadinha da série harmônica virando timbre.', { notas: [60, 72, 79, 84], beats: 2 }),
      },
      treinar: { type: 'ferramentas', label: 'Explorar as ferramentas de som' },
    }),

  ARTIGO_J('a440', 'Lá 440: quem decidiu a altura das notas?', 'historia',
    'Hoje o Lá de referência vibra 440 vezes por segundo no mundo inteiro. Nem sempre foi assim — cada cidade tinha seu próprio Lá.',
    [
      'Quando a banda afina, todo mundo se acerta por uma nota de referência: o Lá acima do Dó central, que no padrão moderno vibra 440 vezes por segundo — o famoso A440. Afinadores, pianos, apps e orquestras do mundo inteiro usam essa régua, e é por isso que um violão afinado em São Paulo combina com um piano afinado em qualquer outro lugar.',
      'Nem sempre foi assim. Durante séculos, a altura de referência variava de cidade pra cidade, de igreja pra igreja, conforme o órgão local — que era caríssimo de reafinar e virava a lei do lugar. Um Lá de uma época ou região podia ser bem diferente do de outra, e músicos viajantes sofriam com isso. A padronização em 440 Hz é coisa relativamente recente, do século passado, adotada aos poucos até virar norma internacional.',
      'Mesmo hoje há variações de gosto: algumas orquestras afinam um pouquinho acima de 440 buscando mais brilho, e música antiga é executada com referências mais baixas pra soar como soava na época dos instrumentos originais. O padrão é uma convenção útil, não uma lei da natureza.',
      'Ouve o Lá de referência: 440 vibrações por segundo. É a nota que manda em todas as outras.',
    ],
    {
      demo: EX_JORNAL('O Lá de referência', 'Lá 440 Hz: a régua que afina o mundo inteiro.', { notas: [69], beats: 4 }),
      treinar: { type: 'afinacao', label: 'Treinar afinação de ouvido' },
    }),

  ARTIGO_J('refrao-que-gruda', 'Por que o refrão gruda na cabeça?', 'ouvido',
    'Repetição, expectativa e uma melodia fácil de cantar: o refrão chiclete é engenharia de memória, não acidente.',
    [
      'Refrão que gruda — o famoso earworm, a música que tu acorda cantando — costuma juntar três ingredientes. Primeiro, repetição: o ciclo de acordes gira e a melodia volta várias vezes, e o cérebro grava o que se repete. Segundo, simplicidade cantável: poucos saltos grandes, ritmo fácil de acompanhar, frases curtas que cabem num fôlego.',
      'Terceiro, e mais interessante: expectativa com uma pitada de surpresa. O refrão confirma quase tudo que o ouvido espera — a resolução vem, o ciclo fecha — mas guarda um detalhe inesperado, uma nota que atrasa, um salto onde não devia. Previsível demais entedia; imprevisível demais não gruda. O ponto doce é “quase óbvio”.',
      'É o mesmo princípio do louvor congregacional: o refrão precisa ser aprendido pela igreja inteira em duas passagens, então ele repete, simplifica e resolve onde o ouvido quer. Quem escreve pensando nisso não está sendo “comercial”: está respeitando como a memória funciona.',
      'Ouve o ciclo girando duas voltas seguidas: na segunda, tu já sabe o que vem — e é exatamente essa sensação de “eu sei cantar isso” que faz grudar.',
    ],
    {
      demo: EX_JORNAL('O ciclo que gira e gruda', 'vi–IV–I–V em Dó, duas voltas. Na segunda, teu ouvido já canta junto.',
        { keyId: 'C', graus: [6, 4, 1, 5, 6, 4, 1, 5], beats: 2 }),
      treinar: { type: 'anticipation', label: 'Treinar antecipação: prever o próximo acorde' },
    }),

  ARTIGO_J('cadencia-plagal-amem', 'O “amém” dos hinos: a cadência plagal IV–I', 'igreja',
    'Nem toda resolução precisa de tensão. O IV voltando pro I é a cadência mais antiga da igreja — e a mais suave.',
    [
      'No fim de muito hino, depois da última frase, o órgão ou o piano faz um movimento curto e solene: IV–I, o acorde de abertura voltando pra casa, enquanto a congregação canta “a-mém”. Essa é a cadência plagal, e ela resolve sem passar pela tensão do dominante.',
      'O efeito é diferente do V–I: em vez de mola soltando, é uma porta se fechando devagar. Não há sensível puxando, não há trítono apertando — só o afastamento suave do IV pousando de volta. Por isso ela soa como confirmação, não como conclusão dramática: o “assim seja” depois da oração.',
      'A cadência plagal aparece muito além do hino: é o final de incontáveis músicas populares e o movimento por trás de muito “obrigado, Senhor” improvisado no fim do louvor. Quem acompanha e sente a frase terminando em repouso, sem tensão antes, provavelmente está ouvindo um IV–I.',
      'Ouve em Fá maior: casa, abertura, casa. Repara como o final confirma em vez de concluir com força.',
    ],
    {
      demo: EX_JORNAL('I–IV–I em Fá maior', 'F – B♭ – F: o “amém” em dois movimentos, sem tensão no caminho.',
        { keyId: 'F', graus: [1, 4, 1], beats: 3 }),
      treinar: { type: 'cadence', label: 'Treinar cadências: perfeita, plagal, enganosa' },
    }),
];

// ---------- funções puras ----------

const semAcentoJornal = s => String(s ?? '')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/**
 * Artigo do dia: determinístico pela data (hash da string ISO),
 * o mesmo dia sempre mostra o mesmo artigo, dias diferentes variam.
 * dataISO: 'AAAA-MM-DD' (omitido = hoje, em UTC).
 */
export function artigoDoDia(dataISO) {
  const data = typeof dataISO === 'string' && dataISO.trim()
    ? dataISO.trim()
    : new Date().toISOString().slice(0, 10);
  // FNV-1a 32 bits sobre a string da data
  let h = 0x811c9dc5;
  for (let i = 0; i < data.length; i++) {
    h ^= data.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return ARTIGOS[h % ARTIGOS.length];
}

/**
 * Busca artigos por termo (título, resumo e corpo; sem acento e sem
 * diferenciar maiúsculas; várias palavras = todas precisam aparecer)
 * e/ou por tema. tema omitido, 'todos' ou vazio = todos os temas.
 */
export function buscarArtigos(termo, tema) {
  const palavras = semAcentoJornal(termo).split(/\s+/).filter(Boolean);
  const temaOk = a => !tema || tema === 'todos' || a.tema === tema;
  return ARTIGOS.filter(a => {
    if (!temaOk(a)) return false;
    if (!palavras.length) return true;
    const texto = semAcentoJornal([a.titulo, a.resumo, ...a.corpo].join(' '));
    return palavras.every(p => texto.includes(p));
  });
}

/**
 * Roteiro falado do vídeo do Tom pra um artigo: abertura apresentando a
 * matéria, explicação parágrafo a parágrafo (do próprio corpo do artigo),
 * demonstração sonora sincronizada (demo ou A/B) e fechamento convidando
 * pra treinar. Cena: { fala, legenda, destaque, mascote, som? } — mesmo
 * formato das cenas das videoaulas, pro player reaproveitar a cena.
 */
export function roteiroArtigo(artigo) {
  if (!artigo) return [];
  const primeiraFrase = texto => {
    const limpo = String(texto || '').trim();
    const corte = limpo.search(/[.!?]\s/);
    const frase = corte > 30 ? limpo.slice(0, corte + 1) : limpo;
    return frase.length > 110 ? frase.slice(0, 107).trimEnd() + '…' : frase;
  };
  const cenas = [{
    fala: `Fala, pessoal! Aqui é o Tom, com a matéria de hoje do Jornal: ${artigo.titulo}. ${artigo.resumo}`,
    legenda: artigo.titulo,
    destaque: 'A matéria de hoje',
    mascote: 'falando',
  }];
  const estados = ['neutro', 'apontando', 'falando', 'ritmo'];
  (artigo.corpo || []).forEach((par, i) => cenas.push({
    fala: par,
    legenda: primeiraFrase(par),
    destaque: i === 0 ? 'Entende o conceito' : 'E tem mais',
    mascote: estados[i % estados.length],
  }));
  if (artigo.demoAB) {
    cenas.push({
      fala: `Agora ouve comigo. Primeiro lado: ${artigo.demoAB.rotuloA}. Repara no teclado acendendo junto.`,
      legenda: artigo.demoAB.rotuloA,
      destaque: 'Demonstração · lado A',
      mascote: 'apontando',
      som: artigo.demoAB.a,
    }, {
      fala: `E agora o outro lado: ${artigo.demoAB.rotuloB}. Compara com o que tu acabou de ouvir.`,
      legenda: artigo.demoAB.rotuloB,
      destaque: 'Demonstração · lado B',
      mascote: 'ritmo',
      som: artigo.demoAB.b,
    });
  } else if (artigo.demo) {
    cenas.push({
      fala: `Agora ouve a demonstração: ${artigo.demo.titulo}. ${artigo.demo.descricao || ''} Repara no teclado acendendo junto.`,
      legenda: artigo.demo.titulo,
      destaque: 'Demonstração no teclado',
      mascote: 'apontando',
      som: artigo.demo,
    });
  }
  cenas.push({
    fala: artigo.treinar
      ? `E aí, sentiu? Pra fixar de verdade, treina isso agora: ${artigo.treinar.label}. O botão tá logo abaixo do vídeo. Até a próxima matéria!`
      : 'E aí, sentiu? Relê a matéria aqui embaixo com calma e ouve a demonstração de novo. Até a próxima!',
    legenda: artigo.treinar ? artigo.treinar.label : 'Até a próxima matéria',
    destaque: 'Agora é contigo',
    mascote: 'acerto',
  });
  return cenas;
}
