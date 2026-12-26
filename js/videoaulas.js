// HARMONIC — videoaulas narradas pelo Tom (maestro de fraque, cabeça laranja) (dados puros, sem DOM/áudio)
// Cada cena: fala (narração), legenda (tela), mascote (estado), som opcional
// no mesmo formato dos exemplos dos cursos: { keyId, graus, menor, setima,
// notas:[midi], acordes:[[midi]], bpm, beats } — quem toca é a camada de UI.

export const ESTADOS_MASCOTE = ['neutro', 'falando', 'apontando', 'acerto', 'erro', 'ritmo'];

// Tom, o mascote do HARMONIC: maestro de fraque preto, cabeça redonda
// laranja com barrinhas de equalizador na parte inferior do rosto, gravata
// borboleta verde-água e batuta na mão. SVG próprio e animável: o
// equalizador pulsa (classes tom-eq-bar com delay), o braço da batuta rege
// (mascote-braco--dir), olhos/boca mudam por estado. A UI anima via CSS.
export function mascoteSVG(estado = 'neutro') {
  const e = ESTADOS_MASCOTE.includes(estado) ? estado : 'neutro';
  const olhos = {
    neutro:   '<ellipse cx="98" cy="74" rx="7" ry="9"/><ellipse cx="142" cy="74" rx="7" ry="9"/><circle cx="100" cy="70" r="2.4" fill="#fff"/><circle cx="144" cy="70" r="2.4" fill="#fff"/>',
    falando:  '<ellipse cx="98" cy="74" rx="7" ry="9"/><ellipse cx="142" cy="74" rx="7" ry="9"/><circle cx="100" cy="70" r="2.4" fill="#fff"/><circle cx="144" cy="70" r="2.4" fill="#fff"/>',
    apontando:'<ellipse cx="103" cy="74" rx="7" ry="9"/><ellipse cx="147" cy="74" rx="7" ry="9"/><circle cx="105" cy="70" r="2.4" fill="#fff"/><circle cx="149" cy="70" r="2.4" fill="#fff"/>',
    acerto:   '<path d="M89 76 q9 -11 18 0" fill="none"/><path d="M133 76 q9 -11 18 0" fill="none"/>',
    erro:     '<path d="M90 70 l16 8 M106 70 l-16 8" fill="none"/><path d="M134 70 l16 8 M150 70 l-16 8" fill="none"/>',
    ritmo:    '<path d="M89 72 q9 10 18 0" fill="none"/><path d="M133 72 q9 10 18 0" fill="none"/>',
  }[e];
  const sobrancelhas = e === 'erro'
    ? '<path d="M86 56 l22 6 M154 56 l-22 6" fill="none"/>'
    : '<path d="M86 58 q12 -8 24 -2" fill="none"/><path d="M130 56 q12 -6 24 2" fill="none"/>';
  const boca = {
    neutro:   '<path class="mascote-boca" d="M110 94 q10 7 20 0" fill="none"/>',
    falando:  '<ellipse class="mascote-boca" cx="120" cy="96" rx="7" ry="9" fill="#7c2d12"/>',
    apontando:'<path class="mascote-boca" d="M109 93 q11 8 22 0" fill="none"/>',
    acerto:   '<path class="mascote-boca" d="M104 92 q16 17 32 0" fill="none"/>',
    erro:     '<path class="mascote-boca" d="M109 100 q11 -8 22 0" fill="none"/>',
    ritmo:    '<ellipse class="mascote-boca" cx="120" cy="95" rx="6" ry="6" fill="#7c2d12"/>',
  }[e];
  // Equalizador na parte inferior do rosto: 7 barrinhas creme, alturas em
  // arco como na referência; a UI faz pulsar com animation-delay por barra.
  const alturasEq = [12, 22, 32, 38, 32, 22, 12];
  const eq = alturasEq.map((h, i) => {
    const x = 78 + i * 12;
    return `<rect class="tom-eq-bar" style="animation-delay:${(i * 0.09).toFixed(2)}s" ` +
      `x="${x}" y="${128 - h}" width="7" height="${h}" rx="3.5" fill="#ffe9c9" opacity="0.92"/>`;
  }).join('');
  // Braço direito com batuta: posição por estado (rege/aponta/comemora).
  const bracoDir = {
    neutro:   '<path d="M158 168 L196 138" /><line class="tom-batuta" x1="196" y1="138" x2="228" y2="86"/><circle cx="196" cy="138" r="9" fill="#f4f1ea"/>',
    falando:  '<path d="M158 168 L198 126" /><line class="tom-batuta" x1="198" y1="126" x2="226" y2="66"/><circle cx="198" cy="126" r="9" fill="#f4f1ea"/>',
    apontando:'<path d="M158 166 L204 140" /><line class="tom-batuta" x1="204" y1="140" x2="234" y2="104"/><circle cx="204" cy="140" r="9" fill="#f4f1ea"/>',
    acerto:   '<path d="M158 164 L200 108" /><line class="tom-batuta" x1="200" y1="108" x2="224" y2="44"/><circle cx="200" cy="108" r="9" fill="#f4f1ea"/>',
    erro:     '<path d="M158 172 L188 196" /><line class="tom-batuta" x1="188" y1="196" x2="214" y2="162"/><circle cx="188" cy="196" r="9" fill="#f4f1ea"/>',
    ritmo:    '<path d="M158 166 L202 118" /><line class="tom-batuta" x1="202" y1="118" x2="230" y2="58"/><circle cx="202" cy="118" r="9" fill="#f4f1ea"/>',
  }[e];
  const bracoEsq = e === 'acerto'
    ? '<path d="M82 166 L44 122"/><circle cx="42" cy="118" r="9" fill="#f4f1ea"/>'
    : '<path d="M82 170 L52 202"/><circle cx="50" cy="206" r="9" fill="#f4f1ea"/>';
  const inclinacao = e === 'erro' ? ' transform="rotate(-4 120 84)"'
    : e === 'ritmo' ? ' transform="rotate(3 120 84)"' : '';

  return `<svg class="mascote mascote--${e}" data-estado="${e}" data-mascote="tom" viewBox="0 0 240 240" ` +
    `aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">` +
    `<g class="mascote-corpo">` +
    // fraque: tronco preto com cauda, camisa branca, botões
    `<path d="M84 150 h72 l10 62 a8 8 0 0 1 -8 9 h-76 a8 8 0 0 1 -8 -9 z" fill="#17181c"/>` +
    `<path d="M166 196 l22 26 l-26 -4 z" fill="#17181c"/>` +
    `<path d="M104 150 h32 l-16 44 z" fill="#f4f1ea"/>` +
    `<circle cx="120" cy="176" r="2.6" fill="#17181c"/><circle cx="120" cy="190" r="2.6" fill="#17181c"/>` +
    // pernas e sapatos
    `<rect x="94" y="218" width="18" height="14" rx="4" fill="#17181c"/>` +
    `<rect x="128" y="218" width="18" height="14" rx="4" fill="#17181c"/>` +
    `<ellipse cx="100" cy="234" rx="15" ry="5" fill="#0c0c0e"/><ellipse cx="140" cy="234" rx="15" ry="5" fill="#0c0c0e"/>` +
    // braços (manga preta grossa, luva branca) + batuta
    `<g fill="none" stroke="#17181c" stroke-width="17" stroke-linecap="round">` +
    `<g class="mascote-braco mascote-braco--esq">${bracoEsq}</g>` +
    `<g class="mascote-braco mascote-braco--dir">${bracoDir}</g></g>` +
    // cabeça laranja redonda com brilho discreto
    `<g${inclinacao}>` +
    `<circle cx="120" cy="84" r="60" fill="#ff8a00"/>` +
    `<ellipse cx="94" cy="46" rx="26" ry="13" fill="#ffb35c" opacity="0.75" transform="rotate(-24 94 46)"/>` +
    `<g stroke="#26221c" stroke-width="4.5" stroke-linecap="round" fill="#26221c">${sobrancelhas}${olhos}${boca}</g>` +
    eq +
    `</g>` +
    // gravata borboleta verde-água por cima da gola
    `<g fill="#0d9488"><path d="M120 152 L92 140 a6 6 0 0 0 -8 6 v10 a6 6 0 0 0 8 6 z"/>` +
    `<path d="M120 152 L148 140 a6 6 0 0 1 8 6 v10 a6 6 0 0 1 -8 6 z"/>` +
    `<rect x="112" y="143" width="16" height="18" rx="5" fill="#0f766e"/></g>` +
    `</g></svg>`;
}

const cena = (fala, legenda, mascote, extra = {}) => ({ fala, legenda, mascote, ...extra });

export const VIDEOAULAS = [
  {
    id: 'o-que-e-grau',
    titulo: 'O que é grau, afinal?',
    desc: 'Grau é a função do acorde dentro do tom. Entende isso e tu para de decorar nome de acorde.',
    duracaoMin: 4,
    cenas: [
      cena('Fala, pessoal. Hoje eu quero tirar uma dúvida que trava muita gente: o que é grau? Não é nome de acorde, tá? É outra coisa.',
        'Grau não é nome de acorde', 'falando', { destaque: 'Grau = função' }),
      cena('Pensa numa casa. Dentro dela, cada cômodo tem uma função: sala, cozinha, quarto. Na música é igual: dentro de um tom, cada acorde tem uma função. Essa função é o grau.',
        'Cada acorde tem uma função no tom', 'neutro'),
      cena('Olha a escala de Dó maior: Dó, Ré, Mi, Fá, Sol, Lá, Si. Sete notas. Em cima de cada nota nasce um acorde, e a gente numera de um a sete.',
        'Dó maior: Dó Ré Mi Fá Sol Lá Si', 'apontando',
        { som: { notas: [60, 62, 64, 65, 67, 69, 71, 72], bpm: 96, beats: 1 }, destaque: '7 notas, 7 graus' }),
      cena('Ouve a fila completa: um, dois, três, quatro, cinco, seis, sete. Em Dó maior isso é C, Dm, Em, F, G, Am e B diminuto.',
        'I ii iii IV V vi vii° em Dó maior', 'ritmo',
        { som: { keyId: 'C', graus: [1, 2, 3, 4, 5, 6, 7], bpm: 84, beats: 2 } }),
      cena('Agora repara: maiúsculo é acorde maior, minúsculo é menor. I, IV e V são maiores. ii, iii e vi são menores. O sete é diminuto, o estranho da família.',
        'Maiúsculo = maior · minúsculo = menor', 'apontando', { destaque: 'I IV V maiores' }),
      cena('Se eu mudar pra Sol maior, os nomes mudam todos: G, Am, Bm, C, D, Em, F sustenido diminuto. Mas os graus são os mesmos, e a sensação de cada um também.',
        'Sol maior: mesmos graus, outros nomes', 'falando',
        { som: { keyId: 'G', graus: [1, 2, 3, 4, 5, 6, 7], bpm: 84, beats: 2 } }),
      cena('É por isso que músico de igreja fala em número. O vocalista pede pra subir o tom, quem pensa em grau só troca a casa e mantém os cômodos. Quem decorou nome fica perdido.',
        'Quem pensa em grau transpõe pra qualquer tom', 'neutro'),
      cena('Resumo da aula: grau é a função do acorde dentro do tom, numerada de um a sete. Na próxima aula a gente separa os dois graus mais importantes: a tônica e a dominante.',
        'Grau = função do acorde no tom', 'acerto', { destaque: 'I a vii°' }),
    ],
    verificacao: {
      pergunta: 'Em Sol maior, o acorde D (Ré maior) é qual grau?',
      opcoes: [
        { v: '1', label: 'Grau I' },
        { v: '4', label: 'Grau IV' },
        { v: '5', label: 'Grau V' },
        { v: '6', label: 'Grau vi' },
      ],
      certa: '5',
      explica: 'Em Sol maior a escala é Sol Lá Si Dó Ré Mi Fá#. Ré é a quinta nota, então o acorde D é o grau V — a dominante daquele tom.',
    },
  },
  {
    id: 'tonica-x-dominante',
    titulo: 'Tônica x dominante: casa e tensão',
    desc: 'O I repousa, o V pede volta. Aprende a sentir os dois e tu já entende metade de qualquer louvor.',
    duracaoMin: 4,
    cenas: [
      cena('Hoje é o par mais importante da harmonia: tônica e dominante. Grau um e grau cinco. Casa e tensão. Se tu sentir esses dois, já destravou metade do ouvido.',
        'I = casa · V = tensão', 'falando', { destaque: 'I x V' }),
      cena('Ouve o grau um em Dó maior, o acorde C. Ele repousa. A música pode parar aqui que ninguém fica esperando continuação. Isso é a tônica, a casa.',
        'I em Dó maior: repouso', 'neutro',
        { som: { keyId: 'C', graus: [1], bpm: 72, beats: 4 } }),
      cena('Agora o grau cinco, o G. Sente como ele fica suspenso, pedindo pra ir pra algum lugar? Isso é a dominante. Parar a música aqui incomoda, e incomoda de propósito.',
        'V em Dó maior: tensão suspensa', 'apontando',
        { som: { keyId: 'C', graus: [5], bpm: 72, beats: 4 } }),
      cena('Junta os dois: um, cinco, um. Pergunta e resposta. Essa volta do cinco pro um é a cadência perfeita, a conclusão mais forte que existe.',
        'I – V – I: pergunta e resposta', 'ritmo',
        { som: { keyId: 'C', graus: [1, 5, 1], bpm: 76, beats: 2 }, destaque: 'V–I cadência perfeita' }),
      cena('Por que o cinco puxa tanto? Dentro dele tem a nota Si, que fica meio tom abaixo do Dó. Ela funciona como um ímã: ouviu o Si, o ouvido já quer o Dó.',
        'A sensível (Si) puxa pro Dó', 'falando',
        { som: { notas: [71, 72], bpm: 72, beats: 2 } }),
      cena('E se colocar a sétima no cinco, vira G sete, e a tensão aumenta mais um degrau. É o acorde que o organista segura antes do refrão voltar. Ouve a diferença.',
        'V7: tensão ainda maior', 'apontando',
        { som: { acordes: [[60, 64, 67], [67, 71, 74, 77], [60, 64, 67]], bpm: 76, beats: 2 }, destaque: 'V7 → I' }),
      cena('Cuidado com a pegadinha: nem sempre o cinco resolve no um. Às vezes ele cai no seis, o Am, e dá aquela sensação de quase. Isso é a resolução enganosa.',
        'V–vi: resolução enganosa', 'erro',
        { som: { keyId: 'C', graus: [1, 5, 6], bpm: 76, beats: 2 } }),
      cena('Então guarda assim: um é onde a música mora, cinco é a porta batendo pedindo pra entrar. Na próxima aula, a gente coloca o quatro no meio e monta o trio do hino.',
        'I mora · V pede pra entrar', 'acerto'),
    ],
    verificacao: {
      pergunta: 'A música parou num acorde e ficou aquela sensação suspensa, pedindo continuação. Provavelmente parou em qual grau?',
      opcoes: [
        { v: '1', label: 'Grau I, a tônica' },
        { v: '5', label: 'Grau V, a dominante' },
        { v: '6', label: 'Grau vi, a relativa menor' },
        { v: '3', label: 'Grau iii, a mediante' },
      ],
      certa: '5',
      explica: 'Sensação suspensa pedindo resolução é a marca do V. O I e o vi repousam; o iii também descansa, só que com sombra.',
    },
  },
  {
    id: 'i-iv-v-assembleiano',
    titulo: 'I–IV–V no modo assembleiano raiz',
    desc: 'Os três acordes maiores que sustentam o hino da Harpa: casa, abertura e tensão, sem enfeite.',
    duracaoMin: 5,
    cenas: [
      cena('Quem cresceu ouvindo Harpa Cristã já ouviu essa aula mil vezes sem saber. I, IV e V: três acordes maiores que sustentam o hino inteiro, do começo ao amém.',
        'I–IV–V sustenta o hino inteiro', 'falando', { destaque: 'Modo raiz' }),
      cena('Em Sol maior, que é tom confortável pra congregação cantar, fica assim: G, C e D. Casa, abertura, tensão. Ouve a volta completa.',
        'Em Sol maior: G – C – D – G', 'apontando',
        { som: { keyId: 'G', graus: [1, 4, 5, 1], bpm: 80, beats: 2 } }),
      cena('O quatro é o respiro. Ele sai de casa sem criar urgência, abre o céu da música. É onde a congregação levanta a voz na frase do meio do verso.',
        'IV: abertura e respiro', 'neutro',
        { som: { keyId: 'G', graus: [1, 4, 1], bpm: 80, beats: 2 } }),
      cena('O cinco é o contrário: ele aperta, cria expectativa, e empurra de volta pra casa. No hino, quase toda frase termina com cinco resolvendo no um.',
        'V: aperta e empurra pra casa', 'apontando',
        { som: { keyId: 'G', graus: [1, 5, 1], bpm: 80, beats: 2 } }),
      cena('Agora ouve o desenho clássico do hino: um, cinco, um, quatro, um, cinco, um. Idas e voltas curtas, sem sair do trio. É assim que a Harpa anda.',
        'I–V–I–IV–I–V–I: desenho do hino', 'ritmo',
        { som: { keyId: 'G', graus: [1, 5, 1, 4, 1, 5, 1], bpm: 84, beats: 2 } }),
      cena('Repara que não tem acorde menor no meio. No modo raiz é assim mesmo: se aparecer um menor, geralmente é passagem rápida, não o centro da frase.',
        'No modo raiz, menor é só passagem', 'falando'),
      cena('E o baixo entrega tudo: Sol, Dó, Ré. Se tu cantar a linha do baixo do hino, tu já sabe onde está cada grau, mesmo sem ouvir o órgão direito.',
        'O baixo anuncia o grau: Sol Dó Ré', 'apontando',
        { som: { notas: [55, 48, 50, 55], bpm: 80, beats: 2 }, destaque: 'Segue o baixo' }),
      cena('Treina assim: toca um, quatro, cinco, um em Sol, depois em Dó, depois em Fá. Quando o trio estiver no dedo em três tons, hino nenhum te pega de surpresa.',
        'Treina o trio em Sol, Dó e Fá', 'acerto',
        { som: { keyId: 'F', graus: [1, 4, 5, 1], bpm: 80, beats: 2 } }),
    ],
    verificacao: {
      pergunta: 'Num hino em Sol maior, a frase abre, respira, sem tensão — aquele acorde de céu aberto. Qual é ele?',
      opcoes: [
        { v: 'g', label: 'G, grau I' },
        { v: 'c', label: 'C, grau IV' },
        { v: 'd', label: 'D, grau V' },
        { v: 'em', label: 'Em, grau vi' },
      ],
      certa: 'c',
      explica: 'Abertura sem urgência é função do IV. Em Sol maior o IV é o acorde C. O D (V) tensiona, e o Em nem faz parte do trio raiz.',
    },
  },
  {
    id: 'cadencia-do-amem',
    titulo: 'A cadência do amém (IV–I)',
    desc: 'O final de todo hino: o IV voltando pro I, suave, sem tensão. Aprende a reconhecer e a tocar.',
    duracaoMin: 3,
    cenas: [
      cena('Sabe o final do hino, quando a congregação canta a-mém e o órgão desce suave? Aquilo tem nome: cadência plagal. É o quatro voltando pro um.',
        'Amém = IV–I, cadência plagal', 'falando', { destaque: 'IV–I' }),
      cena('Ouve em Sol maior: C, depois G. Não tem aperto, não tem suspense. É uma volta macia pra casa, como quem fecha a porta devagar.',
        'Em Sol: C → G, volta macia', 'neutro',
        { som: { keyId: 'G', graus: [4, 1], bpm: 66, beats: 3 } }),
      cena('Compara com o cinco pro um: D, depois G. Esse é o final com tensão resolvendo, o ponto final forte. O amém é diferente: é confirmação, não conclusão dramática.',
        'V–I conclui forte · IV–I confirma', 'apontando',
        { som: { keyId: 'G', graus: [5, 1], bpm: 66, beats: 3 } }),
      cena('Ouve os dois em sequência e guarda a diferença no ouvido: primeiro o amém, quatro e um. Depois o perfeito, cinco e um.',
        'Compara: IV–I e depois V–I', 'ritmo',
        { som: { keyId: 'G', graus: [4, 1, 5, 1], bpm: 66, beats: 3 } }),
      cena('No hino, o amém costuma vir depois que a música já concluiu. Primeiro o cinco resolve no um, aí o órgão faz quatro e um de novo, só pra selar. Ouve o final completo.',
        'Final do hino: V–I e depois IV–I', 'falando',
        { som: { keyId: 'G', graus: [1, 5, 1, 4, 1], bpm: 66, beats: 3 }, destaque: 'Selando o hino' }),
      cena('Um detalhe de ouvido: no quatro, o baixo sobe pra nota do IV e depois desce pra casa. Em Sol, o baixo faz Dó e volta pro Sol. Canta esse movimento que tu reconhece em qualquer tom.',
        'Baixo do amém: sobe pro IV, desce pro I', 'apontando',
        { som: { notas: [48, 55], bpm: 66, beats: 3 } }),
      cena('E não confunde: quatro pro um no meio da música é só afastamento e volta. Cadência do amém é quando ele fecha a frase, no final, com a congregação segurando a nota.',
        'Amém fecha a frase, no final', 'neutro'),
      cena('Da próxima vez que o hino terminar, canta junto por dentro: quatro, um. Tu vai ouvir o órgão fazendo exatamente isso. Aí o ouvido já está trabalhando sozinho.',
        'Canta por dentro: IV – I', 'acerto',
        { som: { keyId: 'C', graus: [4, 1], bpm: 66, beats: 3 } }),
    ],
    verificacao: {
      pergunta: 'O hino terminou com aquela volta suave, sem tensão antes, e a congregação cantou “amém”. O que o órgão tocou?',
      opcoes: [
        { v: '51', label: 'V–I, cadência perfeita' },
        { v: '41', label: 'IV–I, cadência plagal' },
        { v: '56', label: 'V–vi, resolução enganosa' },
        { v: '15', label: 'I–V, meia cadência' },
      ],
      certa: '41',
      explica: 'O amém é a cadência plagal, IV–I: volta pra casa sem a tensão do V. O V–I também conclui, mas com aperto e resolução.',
    },
  },
  {
    id: 'tirar-louvor-de-ouvido',
    titulo: 'Tirar um louvor de ouvido, passo a passo',
    desc: 'O método na ordem certa: acha a casa, canta o baixo, separa maior de menor e testa os graus.',
    duracaoMin: 6,
    cenas: [
      cena('Agora a aula prática: como tirar um louvor de ouvido sem chutar acorde. Tem ordem, tá? Quem segue a ordem acerta. Quem sai testando tudo no escuro se perde.',
        'Tirar de ouvido tem ordem', 'falando', { destaque: 'Método em 5 passos' }),
      cena('Passo um: acha a casa. Ouve o final do refrão, onde a música pousa e poderia parar. Esse acorde é quase sempre o grau um. Canta a nota dele e guarda.',
        '1. Acha a casa no fim do refrão', 'apontando',
        { som: { keyId: 'G', graus: [6, 4, 5, 1], bpm: 76, beats: 2 } }),
      cena('Passo dois: canta a linha do baixo do começo ao fim, sem instrumento. O baixo toca a fundamental, e fundamental é o nome do grau. Nesse exemplo: Mi, Dó, Sol, Ré.',
        '2. Canta o baixo: Mi Dó Sol Ré', 'ritmo',
        { som: { notas: [52, 48, 55, 50], bpm: 76, beats: 2 } }),
      cena('Passo três: separa a cor. Acorde menor só pode ser dois, três ou seis. Acorde maior só pode ser um, quatro ou cinco. Só a cor já corta as opções pela metade.',
        '3. Cor corta as opções pela metade', 'falando', { destaque: 'Menor: ii iii vi' }),
      cena('Juntando: em Sol maior, baixo em Mi com cor menor é o seis, Em. Baixo em Dó maior é o quatro. Sol é o um, Ré é o cinco. Pronto: seis, quatro, um, cinco, o ciclo mais usado do louvor.',
        'vi–IV–I–V em Sol maior', 'apontando',
        { som: { keyId: 'G', graus: [6, 4, 1, 5], bpm: 76, beats: 2 } }),
      cena('Passo quatro: marca onde troca. Conta os compassos e anota em que tempo cada acorde entra. Muita música erra não pelo acorde, mas pela troca no lugar errado.',
        '4. Marca o compasso da troca', 'neutro',
        { som: { keyId: 'G', graus: [6, 4, 1, 5], bpm: 72, beats: 4 } }),
      cena('Passo cinco: testa junto com a gravação, baixinho. Se um acorde brigar, não troca tudo: ouve só o baixo daquele compasso de novo. O erro quase sempre está num grau só.',
        '5. Testa junto e corrige um grau por vez', 'erro'),
      cena('E grava isso: louvor congregacional gira em poucos ciclos. Seis, quatro, um, cinco. Um, cinco, seis, quatro. Dois, cinco, um. Reconheceu o ciclo, tirou a música.',
        'Poucos ciclos giram quase todo louvor', 'acerto',
        { som: { keyId: 'G', graus: [1, 5, 6, 4], bpm: 76, beats: 2 }, destaque: 'I–V–vi–IV' }),
    ],
    verificacao: {
      pergunta: 'Tu achou a casa em Sol maior. Num compasso o baixo está em Mi e o acorde soa menor. Qual grau é?',
      opcoes: [
        { v: '3', label: 'Grau iii (Bm)' },
        { v: '6', label: 'Grau vi (Em)' },
        { v: '2', label: 'Grau ii (Am)' },
        { v: '1', label: 'Grau I (G)' },
      ],
      certa: '6',
      explica: 'Em Sol maior, Mi é a sexta nota da escala, então baixo em Mi com cor menor é o vi, o Em. É o começo do ciclo vi–IV–I–V.',
    },
  },
  {
    id: 'subida-de-meio-tom',
    titulo: 'A subida de meio tom no refrão final',
    desc: 'A modulação que levanta a congregação: tudo sobe meio tom e os graus continuam os mesmos.',
    duracaoMin: 4,
    cenas: [
      cena('Última aula: aquela subida que acontece no refrão final, quando a música parece ganhar um fôlego e a congregação levanta junto. Isso é modulação de meio tom.',
        'Subida de meio tom = modulação', 'falando', { destaque: '+1 semitom' }),
      cena('Ouve o antes e o depois. Primeiro o um em Dó maior. Depois o um em Ré bemol maior, meio tom acima. Mesma função, casa nova, um degrau mais alto.',
        'I em Dó, depois I em Ré♭', 'apontando',
        { som: { acordes: [[60, 64, 67], [61, 65, 68]], bpm: 72, beats: 3 } }),
      cena('Repara no truque: os graus não mudam nada. O que era um, quatro, cinco em Dó continua um, quatro, cinco em Ré bemol. Só os nomes dos acordes sobem meio tom.',
        'Os graus ficam, os nomes sobem', 'neutro',
        { som: { acordes: [[60, 64, 67], [65, 69, 72], [67, 71, 74]], bpm: 80, beats: 2 } }),
      cena('Agora o mesmo trio já no tom novo: Ré bemol, Sol bemol, Lá bemol. Ouve como a sensação é idêntica, só que mais brilhante, mais pra cima.',
        'I–IV–V em Ré♭ maior', 'ritmo',
        { som: { keyId: 'Db', graus: [1, 4, 5, 1], bpm: 80, beats: 2 } }),
      cena('Como o músico prepara a subida? Um jeito comum é tocar o cinco com sétima do tom novo antes de pousar. Saindo de Dó: Lá bemol sete, e aí cai no Ré bemol.',
        'Preparo: V7 do tom novo (A♭7 → D♭)', 'apontando',
        { som: { acordes: [[60, 64, 67], [68, 72, 75, 78], [61, 65, 68]], bpm: 76, beats: 2 }, destaque: 'V7 prepara a subida' }),
      cena('Outro jeito, bem comum em louvor, é subir direto, sem preparo: terminou o refrão em Sol, o próximo já começa em Lá bemol. O impacto é justamente o susto.',
        'Subida direta: G → A♭', 'falando',
        { som: { acordes: [[55, 59, 62], [56, 60, 63]], bpm: 76, beats: 3 } }),
      cena('Pra não ficar pra trás na hora, o segredo é pensar em grau. Subiu meio tom, tu não reaprende a música: só move a mão um semitom e toca os mesmos números.',
        'Pensou em grau, só move meio tom', 'neutro'),
      cena('Então quando o refrão final subir e todo mundo se levantar, tu já sabe: mesma música, mesma função, casa meio tom acima. Ouvido treinado não se assusta, acompanha.',
        'Mesma música, casa meio tom acima', 'acerto',
        { som: { keyId: 'Ab', graus: [1, 4, 5, 1], bpm: 80, beats: 2 } }),
    ],
    verificacao: {
      pergunta: 'O louvor estava em Sol maior (G – C – D) e subiu meio tom no refrão final. Quais acordes vêm agora?',
      opcoes: [
        { v: 'a', label: 'A – D – E' },
        { v: 'ab', label: 'A♭ – D♭ – E♭' },
        { v: 'g', label: 'G – C – D, só mais forte' },
        { v: 'f', label: 'F – B♭ – C' },
      ],
      certa: 'ab',
      explica: 'Meio tom acima de Sol é Lá bemol. Os graus I–IV–V continuam os mesmos, então G–C–D vira A♭–D♭–E♭.',
    },
  },
];

export const videoaulaById = id => VIDEOAULAS.find(a => a.id === id) || null;

export function totalCenas(aula) {
  const a = typeof aula === 'string' ? videoaulaById(aula) : aula;
  return a && Array.isArray(a.cenas) ? a.cenas.length : 0;
}
