// HARMONIC — cursos da ESCOLA: leitura, intervalos/escalas, harmonia
// avançada, acordes/campo e cifras no culto. Mesmo formato de js/cursos.js:
// aula { id, titulo, objetivo, texto:[...], exemplos:[...], atencao, resumo,
// exercicio:{ type, label, params? } } e exemplo sonoro
// { titulo, descricao, keyId?, graus?, menor?, setima?, notas?, acordes?,
//   bpm?, beats?, instrumento? } (notas/acordes em MIDI, 60 = Dó central).

const AULA_ESC = (id, titulo, objetivo, texto, exemplos, atencao, resumo, exercicio) =>
  ({ id, titulo, objetivo, texto, exemplos, atencao, resumo, exercicio });
const EX_ESC = (titulo, descricao, opts = {}) => ({ titulo, descricao, ...opts });

export const CURSOS_ESCOLA = [
  {
    id: 'leitura-partitura', ico: '𝄞', accent: '#e85d00', nivel: 'Escola',
    titulo: 'Leitura de partitura sem medo',
    descricao: 'Pauta, claves de sol e de fá, figuras, pausas, compasso, acidentes e armadura — ler nota escrita e transformar em som, passo a passo.',
    modulos: [
      { titulo: 'A pauta e as claves', aulas: [
        AULA_ESC('leitura-clave-sol', 'Clave de sol: as cinco linhas que cantam',
          'Ler notas na clave de sol pelas linhas, pelos espaços e pelo Dó central.',
          [
            'A pauta (ou pentagrama) são cinco linhas horizontais com quatro espaços entre elas. Nota mais alta na pauta = som mais agudo; nota mais baixa = som mais grave. Cada passo de linha pra espaço (ou espaço pra linha) é uma nota vizinha na sequência Dó Ré Mi Fá Sol Lá Si.',
            'A clave de sol abraça a segunda linha de baixo pra cima — e essa linha É o Sol (Sol acima do Dó central). As linhas, de baixo pra cima, são Mi, Sol, Si, Ré, Fá. Os espaços, de baixo pra cima, são Fá, Lá, Dó, Mi. Decora as linhas com uma frase tua e os espaços pela palavra FÁ-LÁ-DÓ-MI.',
            'O Dó central (o Dó do meio do piano) fica numa linhazinha suplementar abaixo da pauta, na clave de sol. Ele é a âncora: a partir dele, sobe contando linha-espaço-linha. Nota fora da pauta não é monstro: é só continuar contando e desenhar linhazinhas auxiliares.',
            'Ouve as linhas subindo e depois os espaços. Canta o nome de cada nota junto: ler é ligar olho, nome e som ao mesmo tempo.',
          ],
          [
            EX_ESC('Linhas da clave de sol', 'Mi – Sol – Si – Ré – Fá, de baixo pra cima.', { notas: [64, 67, 71, 74, 77], bpm: 72, beats: 1 }),
            EX_ESC('Espaços da clave de sol', 'Fá – Lá – Dó – Mi, de baixo pra cima.', { notas: [65, 69, 72, 76], bpm: 72, beats: 1 }),
            EX_ESC('Do Dó central subindo', 'Dó (linha suplementar) – Ré – Mi – Fá – Sol: contando linha e espaço.', { notas: [60, 62, 64, 65, 67], bpm: 72, beats: 1 }),
          ],
          'Erro comum: contar as linhas de cima pra baixo. Na leitura, linha e espaço sempre se contam de baixo pra cima — é a direção do grave pro agudo.',
          'Clave de sol: linhas Mi Sol Si Ré Fá, espaços Fá Lá Dó Mi, Dó central na linha suplementar de baixo.',
          { type: 'leitura', label: 'Treinar leitura de notas na pauta' }),
        AULA_ESC('leitura-clave-fa', 'Clave de fá: a casa do baixo e da mão esquerda',
          'Ler notas na clave de fá e ligar as duas claves pelo Dó central.',
          [
            'A clave de fá marca a quarta linha (contando de baixo), que fica entre os dois pontinhos da clave: essa linha é o Fá abaixo do Dó central. É a clave do baixo, do violoncelo, da mão esquerda do piano e da voz grave no coral.',
            'As linhas da clave de fá, de baixo pra cima, são Sol, Si, Ré, Fá, Lá. Os espaços são Lá, Dó, Mi, Sol. Repara: quase tudo é “duas notas abaixo” do que seria na clave de sol — por isso quem só lê clave de sol tropeça aqui no começo.',
            'As duas claves se encontram no Dó central: na clave de sol ele mora numa linha suplementar abaixo da pauta; na clave de fá, numa linha suplementar acima. É a mesma nota, o mesmo som — só muda o desenho. No piano, as duas pautas juntas formam uma pauta só, costurada pelo Dó central.',
            'Ouve as linhas e os espaços da clave de fá, bem graves, e termina no Dó central: é a ponte entre as duas claves.',
          ],
          [
            EX_ESC('Linhas da clave de fá', 'Sol – Si – Ré – Fá – Lá, de baixo pra cima.', { notas: [43, 47, 50, 53, 57], bpm: 72, beats: 1 }),
            EX_ESC('Espaços da clave de fá', 'Lá – Dó – Mi – Sol, de baixo pra cima.', { notas: [45, 48, 52, 55], bpm: 72, beats: 1 }),
            EX_ESC('Subindo até o Dó central', 'Sol – Lá – Si – Dó central: a ponte pra clave de sol.', { notas: [55, 57, 59, 60], bpm: 72, beats: 1 }),
          ],
          'Não lê clave de fá “traduzindo” pra clave de sol nota a nota: isso trava a leitura pra sempre. Aprende as linhas e espaços dela direto, como uma segunda língua.',
          'Clave de fá: linhas Sol Si Ré Fá Lá, espaços Lá Dó Mi Sol; o Dó central costura as duas claves.',
          { type: 'leitura', label: 'Treinar leitura nas duas claves' }),
      ]},
      { titulo: 'Tempo escrito', aulas: [
        AULA_ESC('leitura-figuras-pausas', 'Figuras e pausas: quanto tempo cada nota dura',
          'Conhecer semibreve, mínima, semínima, colcheia e as pausas equivalentes.',
          [
            'A altura da nota vem da posição na pauta; a duração vem do desenho da figura. Semibreve (oval vazio, sem haste) dura o compasso 4/4 inteiro: 4 tempos. Mínima (oval vazio com haste) dura 2 tempos. Semínima (oval cheio com haste) dura 1 tempo — é a batida do pé. Colcheia (oval cheio com haste e uma bandeirinha, ou ligadas por barra) dura meio tempo: duas por batida.',
            'A regra é sempre dividir por dois: cada figura vale metade da anterior. Semicolcheia (duas bandeirinhas) é um quarto de tempo, quatro por batida. Ponto depois da figura aumenta a duração pela metade dela: semínima pontuada dura 1 tempo e meio.',
            'Pausa é silêncio com duração, e cada figura tem sua pausa gêmea: pausa de semibreve (retângulo pendurado na linha), de mínima (retângulo apoiado na linha), de semínima (o sinal parecido com um “z” estilizado) e de colcheia (uma barrinha com ponto). Pausa não é “parar de contar”: é contar em silêncio, no tempo.',
            'Ouve a mesma melodia em semínimas (uma por tempo) e depois em colcheias (duas por tempo). Conta os tempos em voz alta nos dois exemplos.',
          ],
          [
            EX_ESC('Semínimas: uma por tempo', 'Dó – Ré – Mi – Fá a 60 BPM: cada nota dura 1 tempo.', { notas: [60, 62, 64, 65], bpm: 60, beats: 1 }),
            EX_ESC('Colcheias: duas por tempo', 'A mesma subida com notas de meio tempo, e volta.', { notas: [60, 62, 64, 65, 67, 65, 64, 62], bpm: 60, beats: 0.5 }),
            EX_ESC('Mínimas: dois tempos cada', 'Dó e Sol segurados: conta “1, 2” em cada nota.', { notas: [60, 67, 64, 60], bpm: 60, beats: 2 }),
          ],
          'Erro comum: confundir pausa de semibreve com pausa de mínima — uma pendura, a outra apoia. E nunca “engole” a pausa: quem não conta o silêncio entra atrasado na próxima nota.',
          'Semibreve 4, mínima 2, semínima 1, colcheia meio tempo; ponto soma metade; pausa é silêncio contado.',
          { type: 'ritmo-leitura', label: 'Treinar leitura de ritmo escrito' }),
        AULA_ESC('leitura-compasso-barra', 'Compasso e barra: as caixinhas do tempo',
          'Entender a fórmula de compasso, a barra divisória e a barra final.',
          [
            'A partitura é dividida em compassos: caixinhas de tempo separadas por barras verticais. A fórmula de compasso, escrita logo depois da clave, diz quantos tempos cabem em cada caixinha: 4/4 são quatro tempos de semínima; 3/4 são três; 6/8 são seis colcheias agrupadas em dois balanços de três.',
            'O número de cima é a quantidade; o de baixo é a figura que vale um tempo (4 = semínima, 8 = colcheia). Somando figuras e pausas de um compasso, a conta tem que fechar exata: nem sobra nem falta tempo. Se não fecha, tu leu alguma figura errado.',
            'A barra dupla fina marca fim de seção ou troca de andamento; a barra final (fina + grossa) marca o fim da música. Barra de repetição, com dois pontinhos, manda voltar: pontinhos virados pra esquerda repetem o trecho anterior.',
            'Ouve dois compassos de 4/4 com acorde trocando a cada caixinha e conta “1, 2, 3, 4” marcando o 1, onde a barra cai.',
          ],
          [
            EX_ESC('Dois compassos de 4/4', 'I por um compasso, V por um compasso, a 72 BPM.', { keyId: 'C', graus: [1, 5, 1], bpm: 72, beats: 4 }),
            EX_ESC('Compasso de 3/4 (valsa)', 'I – IV – I, três tempos por caixinha.', { keyId: 'C', graus: [1, 4, 1], bpm: 90, beats: 3 }),
          ],
          'Não lê nota solta ignorando a caixinha: o tempo forte é o primeiro tempo do compasso, e é ele que organiza frase, respiração e troca de acorde.',
          'Fórmula diz quantos tempos por compasso; barra separa as caixinhas; a soma das figuras tem que fechar.',
          { type: 'ritmo-leitura', label: 'Treinar compasso e figuras na pauta' }),
        AULA_ESC('leitura-acidentes-armadura', 'Acidentes e armadura: sustenido, bemol e bequadro',
          'Entender acidentes de passagem e a armadura de clave das tonalidades.',
          [
            'Acidente é o sinal que altera a nota fora da pauta “natural”: sustenido (#) sobe meio tom, bemol (♭) desce meio tom, bequadro (♮) cancela a alteração e volta à nota natural. Acidente escrito antes da nota vale pra aquela nota, naquela altura, até o fim do compasso.',
            'Armadura de clave é o conjunto de sustenidos ou bemóis escritos no começo da pauta, logo depois da clave. Ela vale pra música inteira (até trocar) e define a tonalidade: um sustenido (Fá#) é Sol maior ou Mi menor; um bemol (Si♭) é Fá maior ou Ré menor; nenhum acidente é Dó maior ou Lá menor.',
            'A ordem dos sustenidos é sempre Fá, Dó, Sol, Ré, Lá, Mi, Si; a dos bemóis é o caminho inverso: Si, Mi, Lá, Ré, Sol, Dó, Fá. Quem sabe a ordem reconhece a tonalidade de olho: o último sustenido fica meio tom abaixo da tônica maior.',
            'Ouve a escala de Sol maior (com Fá# da armadura) e compara o Fá natural com o Fá# — meio tom que muda a tonalidade inteira de endereço.',
          ],
          [
            EX_ESC('Escala de Sol maior', 'Sol Lá Si Dó Ré Mi Fá# Sol: o Fá# vem da armadura.', { notas: [55, 57, 59, 60, 62, 64, 66, 67], bpm: 84, beats: 1 }),
            EX_ESC('Fá natural x Fá sustenido', 'O mesmo degrau, meio tom de diferença.', { notas: [65, 66, 65, 66], bpm: 72, beats: 1 }),
            EX_ESC('Escala de Fá maior', 'Fá Sol Lá Si♭ Dó Ré Mi Fá: o Si♭ vem da armadura.', { notas: [53, 55, 57, 58, 60, 62, 64, 65], bpm: 84, beats: 1 }),
          ],
          'Acidente de passagem não “fica” pro compasso seguinte: virou a barra, acabou o efeito — a não ser que a nota esteja ligada. E bequadro não é enfeite: ele cancela armadura ou acidente anterior.',
          'Sustenido sobe meio tom, bemol desce, bequadro cancela; armadura define a tonalidade pra música toda.',
          { type: 'leitura', label: 'Treinar leitura com acidentes e armadura' }),
      ]},
    ],
  },
  {
    id: 'intervalos-escalas', ico: '↕', accent: '#9aa0a6', nivel: 'Escola',
    titulo: 'Intervalos e escalas completos',
    descricao: 'Da segunda à oitava com qualidade certa, escalas maior e menores em todas as formas, e os modos gregos do jeito que se usa tocando.',
    modulos: [
      { titulo: 'Intervalos', aulas: [
        AULA_ESC('intervalos-simples', 'Intervalos de 2ª a 8ª: contar nomes e semitons',
          'Nomear qualquer intervalo simples contando letras e medindo semitons.',
          [
            'Intervalo é a distância entre duas notas, e o nome dele tem duas partes: o número (2ª, 3ª, 4ª...) e a qualidade (maior, menor, justa...). O número vem de contar os nomes das notas, incluindo as duas pontas: Dó até Mi é Dó-Ré-Mi, três nomes, então é uma 3ª — não importa se é Mi natural ou Mi♭.',
            'A qualidade vem de contar os semitons. Da 2ª à 8ª, os tamanhos de referência a partir de Dó: 2ª maior 2 semitons (Ré), 3ª maior 4 (Mi), 4ª justa 5 (Fá), 5ª justa 7 (Sol), 6ª maior 9 (Lá), 7ª maior 11 (Si), 8ª justa 12 (Dó agudo). Esses são os intervalos que nascem dentro da escala maior.',
            'Método sem erro: primeiro conta as letras pra achar o número, depois conta os semitons pra achar a qualidade. Quem conta só semitom chama 3ª menor de “2ª aumentada” e se enrola na leitura e na harmonia.',
            'Ouve a subida de Dó até a oitava, degrau a degrau da escala maior, nomeando cada intervalo em voz alta.',
          ],
          [
            EX_ESC('De Dó à oitava pela escala maior', '2ª 3ª 4ª 5ª 6ª 7ª 8ª saindo sempre do Dó.', { notas: [60, 62, 60, 64, 60, 65, 60, 67, 60, 69, 60, 71, 60, 72], bpm: 96, beats: 1 }),
            EX_ESC('Só os intervalos estruturais', '4ª justa, 5ª justa e 8ª justa: abertura, força e repouso.', { notas: [60, 65, 60, 67, 60, 72], bpm: 84, beats: 1 }),
          ],
          'Erro clássico: medir intervalo só pelo som. Dó até Ré# e Dó até Mi♭ soam iguais (3 semitons), mas o primeiro é 2ª aumentada e o segundo é 3ª menor. A escrita decide o nome.',
          'Número conta letras (incluindo as pontas); qualidade conta semitons. Nessa ordem, sempre.',
          { type: 'interval', label: 'Treinar intervalos pelo ouvido' }),
        AULA_ESC('intervalos-qualidade', 'Qualidade: maior, menor, justa, aumentada, diminuta',
          'Saber quais intervalos são justos, quais têm maior/menor e como aumentar/diminuir.',
          [
            'Nem todo intervalo tem versão maior e menor. Uníssono, 4ª, 5ª e 8ª são justos: só têm um tamanho “certo”. 2ª, 3ª, 6ª e 7ª têm versão maior e menor, com um semitom de diferença: 3ª maior tem 4 semitons, 3ª menor tem 3; 7ª maior tem 11, 7ª menor tem 10.',
            'Aumentado é um semitom acima do maior ou do justo: a 4ª aumentada (6 semitons, o famoso trítono) é a estrela da tensão. Diminuto é um semitom abaixo do menor ou do justo: a 5ª diminuta (6 semitons) também é trítono — mesmo som, nome diferente conforme a escrita.',
            'Na prática do ouvido: 3ª maior brilha, 3ª menor escurece (é ela que decide acorde maior ou menor); 6ª maior é emotiva e aberta; 7ª menor é o tempero do acorde dominante; 2ª menor atrita, como a sensível encostando na tônica.',
            'Ouve os pares maior/menor saindo do Dó e sente o semitom que muda a cor sem mudar o número.',
          ],
          [
            EX_ESC('3ª maior x 3ª menor', 'Dó–Mi brilha; Dó–Mi♭ escurece.', { notas: [60, 64, 60, 63], bpm: 72, beats: 1 }),
            EX_ESC('7ª maior x 7ª menor', 'Dó–Si tensiona pra cima; Dó–Si♭ relaxa tipo dominante.', { notas: [60, 71, 60, 70], bpm: 72, beats: 1 }),
            EX_ESC('O trítono: 4ª aumentada', 'Dó–Fá#: o intervalo que pede resolução.', { notas: [60, 66, 60, 67], bpm: 72, beats: 1 }),
          ],
          'Não existe “4ª maior” nem “5ª menor”: 4ª e 5ª são justas, aumentadas ou diminutas. Falar a qualidade errada denuncia que o número foi contado errado.',
          'Justos: uníssono, 4ª, 5ª, 8ª. Maior/menor: 2ª, 3ª, 6ª, 7ª. Aumentado +1 semitom, diminuto −1.',
          { type: 'interval', label: 'Treinar qualidade dos intervalos' }),
      ]},
      { titulo: 'Escalas', aulas: [
        AULA_ESC('escalas-maior-menor', 'Escala maior e menor natural: os dois desenhos-base',
          'Construir a escala maior e a menor natural em qualquer nota pelo desenho de tons.',
          [
            'Escala é uma fila de notas com um desenho fixo de distâncias. A maior segue: tom, tom, semitom, tom, tom, tom, semitom (T-T-st-T-T-T-st). Em Dó, isso dá Dó Ré Mi Fá Sol Lá Si sem nenhum acidente; em Sol, o desenho obriga o Fá# — é daí que nasce a armadura.',
            'A menor natural segue outro desenho: tom, semitom, tom, tom, semitom, tom, tom. Em Lá, dá Lá Si Dó Ré Mi Fá Sol — as mesmas notas de Dó maior, começando no sexto grau. Por isso Lá menor é a relativa menor de Dó maior.',
            'Comparando as duas a partir da mesma nota: a menor natural tem 3ª, 6ª e 7ª meio tom mais baixas que a maior. É essa trinca rebaixada que escurece o clima — principalmente a 3ª menor.',
            'Ouve Dó maior e Dó menor natural em seguida: mesma casa, trinca rebaixada, outro clima.',
          ],
          [
            EX_ESC('Dó maior', 'T-T-st-T-T-T-st subindo e descendo.', { notas: [60, 62, 64, 65, 67, 69, 71, 72, 71, 69, 67, 65, 64, 62, 60], bpm: 120, beats: 0.5 }),
            EX_ESC('Dó menor natural', '3ª, 6ª e 7ª rebaixadas: Mi♭, Lá♭, Si♭.', { notas: [60, 62, 63, 65, 67, 68, 70, 72, 70, 68, 67, 65, 63, 62, 60], bpm: 120, beats: 0.5 }),
            EX_ESC('Lá menor natural (relativa)', 'As notas de Dó maior começando no Lá.', { notas: [57, 59, 60, 62, 64, 65, 67, 69], bpm: 120, beats: 0.5 }),
          ],
          'Escala não é “as notas brancas do piano”: o desenho de tons e semitons é que manda, e ele pede acidentes conforme a nota de partida.',
          'Maior: T-T-st-T-T-T-st. Menor natural: T-st-T-T-st-T-T, com 3ª, 6ª e 7ª rebaixadas.',
          { type: 'escalas', label: 'Treinar escalas pelo ouvido' }),
        AULA_ESC('escalas-harmonica-melodica', 'Menor harmônica e melódica: o menor com sensível',
          'Entender por que o menor levanta a 7ª (e a 6ª) e onde cada forma aparece.',
          [
            'A menor natural tem um problema: a 7ª rebaixada fica um tom abaixo da tônica, longe demais pra puxar de volta. Pra criar tensão de verdade, a tradição levanta a 7ª meio tom: nasce a sensível e a escala menor harmônica. Em Lá menor: Lá Si Dó Ré Mi Fá Sol# Lá. O preço é um salto estranho de um tom e meio entre a 6ª e a 7ª — o som “árabe/espanhol” que todo mundo reconhece.',
            'A menor melódica resolve esse salto levantando também a 6ª ao subir: Lá Si Dó Ré Mi Fá# Sol# Lá. Na forma clássica, descendo ela volta a ser natural (Sol e Fá naturais), porque a sensível só faz sentido empurrando pra cima. No jazz, usa-se a melódica subindo e descendo igual.',
            'Na prática: harmônica é a escala do V maior no campo menor — hino menor, tango, música espanhola. Melódica é escala de melodia que sobe suave e de improvisação. As três formas (natural, harmônica, melódica) convivem na mesma música menor: quem decide é a melodia do momento.',
            'Ouve as três formas em Lá menor e repara só no final de cada subida: Sol natural, Sol#, Fá#–Sol#.',
          ],
          [
            EX_ESC('Lá menor natural', 'Final com Sol natural: volta suave.', { notas: [57, 59, 60, 62, 64, 65, 67, 69], bpm: 120, beats: 0.5 }),
            EX_ESC('Lá menor harmônica', 'Sol# no final: a sensível puxando pra casa.', { notas: [57, 59, 60, 62, 64, 65, 68, 69], bpm: 120, beats: 0.5 }),
            EX_ESC('Lá menor melódica (subindo)', 'Fá# e Sol#: subida suave, sem o salto estranho.', { notas: [57, 59, 60, 62, 64, 66, 68, 69], bpm: 120, beats: 0.5 }),
          ],
          'Menor harmônica não é uma tonalidade separada: é o mesmo campo menor com a sensível levantada quando precisa de tensão. Não troca a armadura por causa dela — o Sol# entra como acidente.',
          'Natural relaxa, harmônica levanta a 7ª e tensiona, melódica levanta 6ª e 7ª subindo suave.',
          { type: 'escalas', label: 'Treinar as três formas do menor' }),
        AULA_ESC('escalas-modos', 'Modos gregos práticos: jônio a lócrio sem decoreba',
          'Usar os sete modos como cores sobre acordes, não como tabela pra prova.',
          [
            'Modo é a mesma coleção de notas da escala maior começando em outro grau — e, mais importante, com outro centro de gravidade. Dó maior começando no Ré vira Ré dórico; no Mi, Mi frígio; no Fá, Fá lídio; no Sol, Sol mixolídio; no Lá, Lá eólio (a menor natural); no Si, Si lócrio. O próprio Dó é o jônio.',
            'O jeito prático de ouvir: cada modo é uma cor com uma nota característica. Dórico é menor com 6ª maior — menor que levanta a cabeça, som de funk e de louvor com groove. Mixolídio é maior com 7ª menor — o som do V7 e do rock/blues. Lídio é maior com 4ª aumentada — flutuante, som de filme. Frígio é menor com 2ª menor — escuro, espanhol. Lócrio é o instável, mora sobre o acorde meio-diminuto.',
            'Quem toca usa assim: acorde menor que fica parado pedindo groove, pensa dórico; dominante que não resolve logo, pensa mixolídio; acorde maior de clima flutuante, pensa lídio. Não é trocar de tonalidade: é escolher a cor certa sobre o acorde do momento.',
            'Ouve Ré dórico e Ré eólio (menor natural) em seguida: a única diferença é a 6ª — e ela muda o ânimo inteiro.',
          ],
          [
            EX_ESC('Ré dórico', 'Menor com 6ª maior (Si natural): levanta a cabeça.', { notas: [62, 64, 65, 67, 69, 71, 72, 74], bpm: 120, beats: 0.5 }),
            EX_ESC('Ré eólio (menor natural)', 'Com Si♭: o menor comum, mais caído.', { notas: [62, 64, 65, 67, 69, 70, 72, 74], bpm: 120, beats: 0.5 }),
            EX_ESC('Sol mixolídio', 'Maior com 7ª menor (Fá natural): cor de dominante.', { notas: [55, 57, 59, 60, 62, 64, 65, 67], bpm: 120, beats: 0.5 }),
          ],
          'Modo não se reconhece pela nota de partida, e sim pelo centro: se a frase pousa no Ré e o acorde é Dm, é dórico mesmo usando as notas de Dó maior.',
          'Jônio maior, dórico menor com 6ª maior, frígio escuro, lídio flutuante, mixolídio dominante, eólio menor, lócrio instável.',
          { type: 'escalas', label: 'Treinar escalas e modos pelo ouvido' }),
      ]},
    ],
  },
  {
    id: 'harmonia-avancada', ico: '⇄', accent: '#d7dade', nivel: 'Escola · avançado',
    titulo: 'Harmonia avançada: sair do campo sem se perder',
    descricao: 'Dominantes secundárias, empréstimo modal, modulação, ii–V–I com sétimas e o substituto tritonal — as cores que aparecem quando a música sai do campo harmônico.',
    modulos: [
      { titulo: 'Acordes de fora que apontam pra dentro', aulas: [
        AULA_ESC('harmonia-dominantes-secundarias', 'Dominantes secundárias: um V pra cada grau',
          'Reconhecer o acorde maior (ou V7) de fora do campo que resolve num grau de dentro.',
          [
            'No campo maior só existe um dominante de verdade: o V, que resolve no I. Mas qualquer grau pode ganhar seu próprio “V particular”: um acorde maior (geralmente com sétima menor, tipo V7) construído uma quinta acima do grau alvo. Ele é de fora do campo — traz nota estranha — e resolve no grau como se aquele grau fosse, por um instante, a casa.',
            'Em Dó maior: V/V é Ré maior (com Fá#) resolvendo no Sol; V/vi é Mi maior (com Sol#) resolvendo no Lá menor; V/ii é Lá maior (com Dó#) resolvendo no Ré menor. O sinal de alerta pro ouvido é a nota estranha funcionando como sensível do alvo: ela puxa meio tom pra cima, pra fundamental do grau seguinte.',
            'É o recurso que mais aparece em louvor bem arranjado, sertanejo e pop: aquela tensão extra antes do vi ou do ii que tu sentia sem saber nomear. Quem reconhece dominante secundária para de achar que a música “mudou de tom” a cada acorde estranho.',
            'Ouve V/V–V–I e V/vi–vi: repara na nota de fora apertando e resolvendo dentro do campo.',
          ],
          [
            EX_ESC('V/V resolvendo no V', 'Ré maior (Fá# de fora) – Sol – Dó, em Dó maior.', { acordes: [[62, 66, 69], [59, 62, 67], [60, 64, 67]] }),
            EX_ESC('V/vi resolvendo no vi', 'Mi maior (Sol# de fora) – Lá menor: tensão antes da emoção.', { acordes: [[64, 68, 71], [57, 60, 64]] }),
            EX_ESC('V/ii preparando o ii–V–I', 'Lá maior (Dó#) – Ré menor – Sol – Dó.', { acordes: [[57, 61, 64], [62, 65, 69], [59, 62, 67], [60, 64, 67]] }),
          ],
          'Dominante secundária não é modulação: ela resolve dentro do campo e a casa continua a mesma. Se o acorde estranho não resolveu um grau abaixo em quinta, talvez seja outra coisa.',
          'Todo grau pode ter seu V: acorde maior/V7 uma quinta acima do alvo, com sensível emprestada.',
          { type: 'recognition', label: 'Reconhecer progressões com acorde de fora' }),
        AULA_ESC('harmonia-emprestimo-modal', 'Empréstimo modal: pegar acorde do menor paralelo',
          'Usar iv, ♭VI e ♭VII emprestados do menor de mesma tônica.',
          [
            'Empréstimo modal é pegar acordes do campo menor paralelo — mesma tônica, outro modo — e usar dentro da música maior. Em Dó maior, o paralelo é Dó menor, e os emprestados mais famosos são o iv (Fá menor), o ♭VI (Lá♭ maior) e o ♭VII (Si♭ maior).',
            'Cada um tem um efeito: o iv no lugar do IV escurece a abertura, clima de lamento bonito antes de voltar pra casa; o ♭VI eleva com peso, muito usado em ponte de louvor e refrão de rock; o ♭VII volta pra casa sem tensão de dominante, com passo largo e confiante.',
            'A pista pro ouvido é a nota rebaixada (Mi♭, Lá♭, Si♭ em Dó maior) aparecendo sem virar nova tonalidade: a música continua pousando no I maior. Empréstimo é visita, não mudança de endereço.',
            'Ouve I–iv–I e sente o escurecimento; depois I–♭VI–♭VII–I, a subida de peso que volta pra casa.',
          ],
          [
            EX_ESC('O iv emprestado', 'Dó – Fá menor – Dó: abertura que escurece.', { acordes: [[60, 64, 67], [53, 56, 60], [60, 64, 67]] }),
            EX_ESC('♭VI – ♭VII – I', 'Dó – Lá♭ – Si♭ – Dó: peso emprestado voltando pra casa.', { acordes: [[60, 64, 67], [56, 60, 63], [58, 62, 65], [60, 64, 67]] }),
            EX_ESC('IV normal pra comparar', 'Dó – Fá maior – Dó: a abertura clara de sempre.', { acordes: [[60, 64, 67], [53, 57, 60], [60, 64, 67]] }),
          ],
          'Não confunde empréstimo com dominante secundária: emprestado vem do menor paralelo e não resolve em quinta descendente; dominante secundária aponta pra um grau específico.',
          'Empréstimo modal pega iv, ♭VI, ♭VII do menor paralelo e escurece sem mudar de casa.',
          { type: 'function', label: 'Treinar função de acorde emprestado' }),
      ]},
      { titulo: 'Mudar de casa e cadências de gente grande', aulas: [
        AULA_ESC('harmonia-modulacao', 'Modulação: quando a casa muda de verdade',
          'Distinguir modulação de acorde de passagem e ouvir a nova tônica se firmar.',
          [
            'Modulação é a troca de tonalidade no meio da música: a casa muda de endereço e as frases passam a pousar na nova tônica. Não basta um acorde estranho aparecer — a nova casa precisa se confirmar, geralmente com o V dela resolvendo no novo I.',
            'Os jeitos clássicos: pelo acorde pivô (um acorde que existe nos dois campos faz a ponte), pelo V do novo tom entrando direto, e a modulação direta do culto — subir meio tom ou um tom no refrão final, sem preparação nenhuma, só elevação.',
            'Pra não se perder: quando sentir que o pouso mudou, canta a nova nota final e procura o novo V. A pergunta muda de “que grau é esse?” pra “onde é a casa agora?”. Quem acha a casa nova, acha todos os graus de novo.',
            'Ouve a frase em Dó maior virando Sol maior pelo Ré maior (V do novo tom), e depois a subida direta de meio tom.',
          ],
          [
            EX_ESC('De Dó pra Sol pelo V novo', 'Dó – Fá – Ré maior – Sol: o Ré vira dominante da casa nova.', { acordes: [[60, 64, 67], [53, 57, 60], [62, 66, 69], [59, 62, 67]] }),
            EX_ESC('Subida direta de meio tom', 'Ciclo em Sol e o mesmo ciclo em Lá♭.', { keyId: 'Ab', graus: [1, 5, 6, 4], instrumento: 'band', bpm: 88, beats: 2 }),
            EX_ESC('O ciclo antes da subida', 'I–V–vi–IV em Sol maior, pra comparar.', { keyId: 'G', graus: [1, 5, 6, 4], instrumento: 'band', bpm: 88, beats: 2 }),
          ],
          'Acorde estranho sozinho não é modulação: dominante secundária e empréstimo visitam e voltam. Modulação só se confirma quando a frase pousa na casa nova.',
          'Modulação = nova tônica confirmada pelo V dela. Acha a casa nova e os graus voltam a fazer sentido.',
          { type: 'modulacao', label: 'Treinar modulação: subiu quanto e pra onde?' }),
        AULA_ESC('harmonia-ii-v-i', 'ii–V–I com sétimas: a cadência de conservatório e bossa',
          'Ouvir ii7–V7–Imaj7 e o iiø–V7–i do menor como uma frase só.',
          [
            'Com sétimas, o ii–V–I vira a assinatura da bossa, do jazz e do arranjo caprichado: ii7 (menor com sétima menor), V7 (maior com sétima menor, o dominante com trítono) e Imaj7 (maior com sétima maior, repouso com brilho). Em Dó: Dm7 – G7 – Cmaj7.',
            'O motor é o baixo descendo em quintas (Ré–Sol–Dó) e as notas-guia descendo por semitom: a sétima de um acorde vira a terça do próximo. É uma frase única de preparação–tensão–resolução, não três acordes soltos — o ouvido aprende a ouvir o bloco inteiro.',
            'No menor, a versão é iiø7–V7–i: o ii é meio-diminuto (tríade diminuta com sétima menor), o V é maior com a sensível do harmônico e o pouso é no i menor, às vezes com sexta ou sétima maior pra dar o clima de filme. Em Lá menor: Bø7 – E7 – Am.',
            'Ouve o ii–V–I maior com sétimas e depois o do menor: mesma lógica, clima oposto.',
          ],
          [
            EX_ESC('ii7–V7–Imaj7 em Dó', 'Dm7 – G7 – Cmaj7, com violão em clima de bossa.', { acordes: [[62, 65, 69, 72], [55, 59, 62, 65], [60, 64, 67, 71]], instrumento: 'guitar', bpm: 84 }),
            EX_ESC('iiø7–V7–i em Lá menor', 'Bø7 – E7 – Am: a cadência do menor.', { acordes: [[59, 62, 65, 69], [52, 56, 59, 62], [57, 60, 64]] }),
            EX_ESC('ii–V–I seco pra comparar', 'Sem sétimas, em Fá maior: a mesma frase, roupa simples.', { keyId: 'F', graus: [2, 5, 1] }),
          ],
          'Não ouve cada acorde isolado: ouve o bloco. Se o baixo desceu em quintas e pousou com brilho, foi ii–V–I — mesmo sem nomear as sétimas.',
          'ii7–V7–Imaj7 é preparação–tensão–resolução num bloco só; no menor, iiø7–V7–i.',
          { type: 'cadence', label: 'Treinar cadências com sétimas' }),
        AULA_ESC('harmonia-substituto-tritonal', 'Substituto tritonal: o V que vem de meio tom acima',
          'Entender o subV7 (♭II7) que resolve no I descendo por semitom.',
          [
            'Dentro do V7 mora um trítono — em Sol7, as notas Si e Fá. Existe outro acorde dominante com o MESMO trítono, meio tom acima da tônica: Ré♭7 (Ré♭, Fá, Lá♭, Dó♭). Como o trítono é o motor da resolução, o Ré♭7 resolve no Dó tão bem quanto o Sol7 — só que o baixo desce por semitom (Ré♭ pra Dó) em vez de cair uma quinta.',
            'Esse é o substituto tritonal, escrito subV7 ou ♭II7. Ele troca o caminho do baixo: ii–V–I vira ii–subV–I, com o baixo descendo Ré–Ré♭–Dó, cromaticamente, degrau a degrau. É o som escorregadio e sofisticado da bossa e do jazz.',
            'A pista pro ouvido: tensão de dominante (trítono presente) com o baixo colado meio tom acima da casa. Se tensionou como V mas o baixo desceu por semitom pro I, era subV.',
            'Ouve G7–C e D♭7–C em seguida: mesma chegada, caminhos de baixo diferentes. Depois o ii–subV–I completo.',
          ],
          [
            EX_ESC('V7 normal resolvendo', 'Sol7 – Dó: o baixo cai uma quinta.', { acordes: [[55, 59, 62, 65], [60, 64, 67]] }),
            EX_ESC('SubV7 resolvendo', 'Ré♭7 – Dó: o baixo desce meio tom.', { acordes: [[61, 65, 68, 71], [60, 64, 67]] }),
            EX_ESC('ii–subV–I completo', 'Dm7 – Ré♭7 – Cmaj7: baixo Ré, Ré♭, Dó.', { acordes: [[62, 65, 69, 72], [61, 65, 68, 71], [60, 64, 67, 71]], instrumento: 'guitar', bpm: 84 }),
          ],
          'SubV não é “acorde errado” nem modulação: é dominante substituto, mesma função do V. O Dó♭ do Ré♭7 soa como Si — é o trítono disfarçado, e é ele que resolve.',
          'SubV7 fica meio tom acima da tônica, divide o trítono com o V7 e resolve descendo por semitom.',
          { type: 'cadence', label: 'Treinar cadência com substituto' }),
      ]},
    ],
  },
  {
    id: 'acordes-campo', ico: '▦', accent: '#ffb020', nivel: 'Escola',
    titulo: 'Acordes e campo harmônico completos',
    descricao: 'Como tríade e tétrade nascem empilhando terças, o que a inversão muda (e o que não muda) e os campos maior e menor inteiros, com sétimas.',
    modulos: [
      { titulo: 'Formação dos acordes', aulas: [
        AULA_ESC('acordes-triades-tetrades', 'Tríades e tétrades: empilhar terças',
          'Formar acorde maior, menor, diminuto e aumentado — e as cinco tétrades básicas.',
          [
            'Acorde nasce empilhando terças: fundamental, terça e quinta formam a tríade. O que muda a qualidade é o tamanho das terças. Maior = terça maior + terça menor (Dó-Mi-Sol). Menor = terça menor + terça maior (Dó-Mi♭-Sol). Diminuta = duas terças menores (Si-Ré-Fá). Aumentada = duas terças maiores (Dó-Mi-Sol#), instável e flutuante.',
            'Empilhando mais uma terça nasce a tétrade, o acorde com sétima. As cinco básicas: maior com sétima maior (Cmaj7: Dó Mi Sol Si, repouso com brilho), dominante (C7: Dó Mi Sol Si♭, tensão que pede resolução), menor com sétima (Cm7: Dó Mi♭ Sol Si♭), meio-diminuto (Cm7♭5: Dó Mi♭ Sol♭ Si♭) e diminuto com sétima (C°7: Dó Mi♭ Sol♭ Si𝄫, tensão máxima).',
            'Quem manda no caráter continua sendo a terça (maior ou menor) e, nas tétrades, a sétima: sétima maior brilha e repousa, sétima menor empurra pra frente. Por isso Cmaj7 descansa e C7 pede outro acorde.',
            'Ouve as quatro tríades sobre Dó e depois Cmaj7 contra C7: um semitom na sétima mudando o destino do acorde.',
          ],
          [
            EX_ESC('As quatro tríades em Dó', 'Maior, menor, diminuta e aumentada sobre a mesma fundamental.', { acordes: [[60, 64, 67], [60, 63, 67], [60, 63, 66], [60, 64, 68]] }),
            EX_ESC('Cmaj7 x C7', 'Sétima maior repousa com brilho; sétima menor tensiona.', { acordes: [[60, 64, 67, 71], [60, 64, 67, 70]] }),
            EX_ESC('Cm7 e Cm7♭5', 'Menor com sétima e meio-diminuto: o ii do menor.', { acordes: [[60, 63, 67, 70], [60, 63, 66, 70]] }),
          ],
          'Cifra “C7” não é “C com sétima maior”: 7 sozinho é sétima menor (dominante). Sétima maior se escreve maj7, 7M ou △. Confundir os dois muda a função do acorde.',
          'Tríade empilha duas terças; tétrade, três. Terça decide maior/menor, sétima decide repouso ou tensão.',
          { type: 'acordes', label: 'Treinar qualidade de tríades e tétrades' }),
        AULA_ESC('acordes-inversoes', 'Inversões: mesmo acorde, outro andar',
          'Reconhecer fundamental, primeira e segunda inversão pelo baixo.',
          [
            'Inversão é trocar qual nota do acorde fica no baixo, sem mudar as notas do acorde. Estado fundamental: baixo na fundamental (C com Dó no baixo). Primeira inversão: baixo na terça (C/E, Dó maior com Mi no baixo). Segunda inversão: baixo na quinta (C/G). A cifra com barra mostra exatamente isso: acorde / nota do baixo.',
            'O grau não muda — C/E continua sendo I em Dó maior — mas a sensação muda: primeira inversão suaviza e faz a linha do baixo andar por grau conjunto; segunda inversão é instável e pede resolução, muito usada na cadência I6/4–V–I do hino e da música clássica.',
            'Pra tirar de ouvido: se o acorde soa conhecido mas o baixo está “no meio do caminho”, suspeita inversão antes de inventar grau novo. Baixo descendo por degraus (Dó-Si-Lá-Sol) quase sempre é inversão costurando acordes.',
            'Ouve C, C/E e C/G em sequência: o acorde é o mesmo, o chão é que muda de andar.',
          ],
          [
            EX_ESC('Fundamental, 1ª e 2ª inversão', 'C – C/E – C/G – C: mesmo acorde, três baixos.', { acordes: [[60, 64, 67], [52, 60, 64, 67], [55, 60, 64, 67], [60, 64, 67]] }),
            EX_ESC('Baixo andando por inversão', 'C – C/E – F: o baixo sobe Dó, Mi, Fá sem saltar.', { acordes: [[60, 64, 67], [52, 60, 64, 67], [53, 57, 60, 65]] }),
            EX_ESC('Cadência com 2ª inversão', 'C/G – G – C: o I6/4 pedindo o V, final de hino.', { acordes: [[55, 60, 64, 67], [55, 59, 62, 67], [60, 64, 67]], instrumento: 'organ' }),
          ],
          'Baixo diferente não significa acorde diferente. Antes de declarar grau novo, confere se a nota do baixo pertence ao acorde que tu já conhecia.',
          'Inversão muda o baixo, não o grau: fundamental, terça (1ª) ou quinta (2ª) no chão.',
          { type: 'bass', label: 'Treinar ouvido de baixo e inversão' }),
      ]},
      { titulo: 'Os campos completos', aulas: [
        AULA_ESC('campo-maior-setimas', 'Campo maior completo, com sétimas',
          'Dominar os sete graus do maior como tétrades e a função de cada um.',
          [
            'Empilhando terças só com notas da escala maior, nascem as sete tétrades do campo: Imaj7, ii7, iii7, IVmaj7, V7, vi7 e viiø7 (meio-diminuto). Em Dó: Cmaj7, Dm7, Em7, Fmaj7, G7, Am7 e Bm7♭5. O desenho é o mesmo em qualquer tonalidade maior.',
            'Repara no padrão: só I e IV têm sétima maior (repouso e abertura com brilho); ii, iii e vi são menores com sétima menor; o V7 é o único dominante de verdade; e o viiø7 é o meio-diminuto, tensão sem chão. A qualidade da tétrade já entrega a função do grau.',
            'Na prática: hino raiz usa tríade limpa; bossa, jazz e louvor arranjado usam o campo com sétimas inteiro. Saber os dois é saber a mesma casa com roupa simples e roupa de festa.',
            'Ouve os sete graus com sétima em fila e depois uma progressão de bossa usando só tétrades do campo.',
          ],
          [
            EX_ESC('Sete tétrades em Dó maior', 'Cmaj7 Dm7 Em7 Fmaj7 G7 Am7 Bm7♭5.', { acordes: [[60, 64, 67, 71], [62, 65, 69, 72], [64, 67, 71, 74], [65, 69, 72, 76], [67, 71, 74, 77], [69, 72, 76, 79], [71, 74, 77, 81]], beats: 2 }),
            EX_ESC('Progressão só com tétrades', 'Imaj7–vi7–ii7–V7 em Dó, clima de bossa.', { keyId: 'C', graus: [1, 6, 2, 5], setima: true, instrumento: 'guitar', bpm: 84 }),
          ],
          'V7 é o único dominante do campo maior. Se outro acorde soar dominante (maior com sétima menor), ele veio de fora: é dominante secundária ou empréstimo.',
          'Campo maior com sétimas: Imaj7 ii7 iii7 IVmaj7 V7 vi7 viiø7. Desenho fixo em qualquer tom.',
          { type: 'acordes', label: 'Treinar tétrades do campo maior' }),
        AULA_ESC('campo-menor-completo', 'Campo menor completo: natural, harmônico e melódico',
          'Montar o campo menor inteiro e saber onde as variantes mudam o acorde.',
          [
            'Do menor natural nascem: i7, iiø7, IIImaj7, iv7, v7, VImaj7 e VII7. Em Lá menor: Am7, Bm7♭5, Cmaj7, Dm7, Em7, Fmaj7 e G7. Mas o campo menor de verdade é um campo com variantes: a sensível do harmônico troca o v7 por V7 (E7 em Lá menor) e o VII7 por vii°7 (Sol#°7), e a melódica ainda levanta a sexta, trocando iv7 por IV7 e iiø7 por ii7.',
            'Por isso música menor mistura: o refrão gira no natural (i–VI–III–VII), o final de frase aperta com o V7 do harmônico, e a melodia subindo usa notas da melódica. Não são três tonalidades: é um campo só, com a 6ª e a 7ª notas ajustáveis conforme a necessidade.',
            'O mapa de funções continua valendo: i repousa no escuro, iv e iiø preparam, V7 tensiona e resolve, III e VI respiram. Quem sabe o campo completo reconhece cada acorde menor pelo papel, não pela decoreba.',
            'Ouve as tétrades do menor natural em Lá e depois a cadência com o V7 do harmônico fechando no i.',
          ],
          [
            EX_ESC('Tétrades do menor natural', 'Am7 Bm7♭5 Cmaj7 Dm7 Em7 Fmaj7 G7.', { acordes: [[57, 60, 64, 67], [59, 62, 65, 69], [60, 64, 67, 71], [62, 65, 69, 72], [64, 67, 71, 74], [65, 69, 72, 76], [55, 59, 62, 65]], beats: 2 }),
            EX_ESC('Cadência do harmônico', 'iiø7–V7–i em Lá menor: Bm7♭5 – E7 – Am.', { acordes: [[59, 62, 65, 69], [52, 56, 59, 62], [57, 60, 64]] }),
            EX_ESC('Graus do menor em fila', 'i–ii°–III–iv–V–VI–VII em Lá menor, tríades.', { keyId: 'Am', graus: [1, 2, 3, 4, 5, 6, 7], menor: true, beats: 2 }),
          ],
          'Não trata menor natural, harmônico e melódico como três campos rivais: a 6ª e a 7ª sobem e descem dentro da mesma música, e o acorde muda junto.',
          'Menor completo: i7 iiø7 IIImaj7 iv7 V7 (harmônico) VImaj7 VII7, com 6ª/7ª ajustáveis.',
          { type: 'menor', label: 'Treinar campo menor completo' }),
      ]},
    ],
  },
  {
    id: 'cifras-culto', ico: '✦', accent: '#ffb020', nivel: 'Aplicado · culto',
    titulo: 'Cifras no culto: ler, transpor e servir a voz',
    descricao: 'Ler cifra sem travar, transpor pro tom do vocalista, usar capotraste com inteligência, pensar em graus e antecipar a subida de meio tom.',
    modulos: [
      { titulo: 'Lendo a cifra', aulas: [
        AULA_ESC('cifras-ler-cifra', 'Ler cifra: letra, qualidade e baixo em um olhar',
          'Decodificar qualquer cifra em fundamental, qualidade, sétima e baixo.',
          [
            'Cifra é o nome do acorde em código internacional: a letra é a fundamental (C = Dó, D = Ré, E = Mi, F = Fá, G = Sol, A = Lá, B = Si), # e ♭ alteram a fundamental, e o que vem depois diz a qualidade. Letra sozinha é maior (G); “m” é menor (Am); “°” ou “dim” é diminuto; “+” ou “aug” é aumentado.',
            'Os números são notas somadas: 7 é sétima menor (G7, dominante), 7M ou maj7 é sétima maior, 9, 11 e 13 são extensões de cor, sus4 troca a terça pela quarta, add9 soma a nona sem sétima. A barra mostra o baixo: G/B é Sol maior com Si no baixo, primeira inversão.',
            'Leitura rápida no culto é em camadas: primeiro a fundamental (onde a mão vai), depois maior ou menor (a cor), depois o resto se der tempo. Quem tenta ler “Cmaj7(9)” inteiro antes de tocar perde o compasso; quem lê C, maior, com brilho, toca no tempo e enfeita depois.',
            'Ouve os acordes que as cifras G, Am, G7 e G/B representam, e nomeia cada camada em voz alta.',
          ],
          [
            EX_ESC('G, Am, G7, G/B', 'Maior, menor, dominante e inversão em Sol.', { acordes: [[55, 59, 62], [57, 60, 64], [55, 59, 62, 65], [47, 55, 59, 62]] }),
            EX_ESC('C, Cmaj7, C7', 'A mesma fundamental: tríade, brilho e tensão.', { acordes: [[60, 64, 67], [60, 64, 67, 71], [60, 64, 67, 70]] }),
          ],
          '“B” na cifra é Si, não “bemol”: bemol é o sinal ♭ depois da letra, como em B♭ (Si bemol). E “H” não existe na cifra brasileira — Si é B mesmo.',
          'Cifra = fundamental + qualidade + extensões + baixo na barra. Lê em camadas e toca no tempo.',
          { type: 'ferramentas', label: 'Abrir ferramentas de cifra e transposição' }),
        AULA_ESC('cifras-transpor-capotraste', 'Transpor pra voz do vocalista (e o capotraste a teu favor)',
          'Mudar a música de tom sem reescrever tudo, com ou sem capotraste.',
          [
            'No culto, o tom serve à voz: se o hino em Sol ficou alto pra irmã, desce pra Fá ou Mi♭ sem discussão. Transpor é somar ou tirar o mesmo intervalo de todos os acordes: desceu um tom de Sol pra Fá, o C vira B♭, o D vira C, o Em vira Dm. A progressão continua a mesma — quem pensa em grau nem percebe a troca.',
            'O método seguro é converter pra graus uma vez (I–IV–V–vi) e depois montar os acordes no tom novo. Transpor acorde por acorde no susto, sem passar pelo grau, é onde nasce o acorde errado no meio do refrão.',
            'Capotraste é transposição mecânica pro violão: ele sobe o som sem mudar o desenho dos dedos. Capo na 2ª casa tocando desenho de Sol soa Lá; na 3ª, Si♭. A conta é: tom que soa = desenho + casas do capo. Capo não é muleta de quem não sabe acorde: é ferramenta pra manter o timbre das cordas soltas no tom da voz — mas quem só toca com capo num desenho só fica refém dele.',
            'Ouve o mesmo ciclo em Sol e em Fá (um tom abaixo): graus idênticos, endereço novo, voz confortável.',
          ],
          [
            EX_ESC('Ciclo em Sol maior', 'I–V–vi–IV no tom original.', { keyId: 'G', graus: [1, 5, 6, 4], instrumento: 'guitar', bpm: 84, beats: 2 }),
            EX_ESC('Transposto pra Fá maior', 'O mesmo ciclo um tom abaixo, pra voz descansar.', { keyId: 'F', graus: [1, 5, 6, 4], instrumento: 'guitar', bpm: 84, beats: 2 }),
            EX_ESC('Desenho de Sol com capo 2 = Lá', 'O ciclo soando em Lá maior, dedos em Sol.', { keyId: 'A', graus: [1, 5, 6, 4], instrumento: 'guitar', bpm: 84, beats: 2 }),
          ],
          'Avisa a banda do tom novo antes de começar e confirma o capo na casa certa: metade dos “desafinou tudo” do culto é capo uma casa fora do combinado.',
          'Transpor é mover todos os acordes pelo mesmo intervalo — via graus, sem erro. Capo soma casas ao desenho.',
          { type: 'ferramentas', label: 'Usar o transpositor de cifras' }),
      ]},
      { titulo: 'Graus na prática do culto', aulas: [
        AULA_ESC('cifras-graus-culto', 'Graus na prática: o mapa do culto sem cifra',
          'Acompanhar hino e corinho pensando em I, IV, V, vi em qualquer tom.',
          [
            'A cifra diz o nome do acorde naquele tom; o grau diz o papel dele em qualquer tom. No culto, quem manda é o grau: o vocalista troca o tom no ensaio, o dirigente pede “sobe um pouquinho”, e quem decorou nome de acorde fica pra trás. Quem aprendeu I–IV–V–vi acompanha em Dó, em Mi♭ ou em Si sem reescrever nada.',
            'O repertório se resume a poucos desenhos: hino é I–IV–V com vi e ii nos finais de frase e amém IV–I; corinho gira vi–IV–I–V; louvor congregacional gira I–V–vi–IV com ponte IV–V–iii–vi. Reconheceu o desenho, tu já sabe o próximo acorde antes dele tocar.',
            'Treino de culto de verdade: pega uma cifra conhecida, traduz pra graus em voz alta, depois toca o mesmo desenho em dois tons diferentes sem olhar. É o sistema de números que músico de igreja usa no mundo inteiro — e é exatamente o que este app treina.',
            'Ouve o desenho do corinho em dois tons seguidos e nomeia os graus, não os acordes.',
          ],
          [
            EX_ESC('Corinho em Sol: vi–IV–I–V', 'Em–C–G–D, o desenho de sempre.', { keyId: 'G', graus: [6, 4, 1, 5], instrumento: 'band', bpm: 88, beats: 2 }),
            EX_ESC('O mesmo desenho em Mi♭', 'Cm–A♭–E♭–B♭: mudou o nome, não o grau.', { keyId: 'Eb', graus: [6, 4, 1, 5], instrumento: 'band', bpm: 88, beats: 2 }),
            EX_ESC('Hino em Si♭: I–IV–V–I', 'Os três pilares com órgão.', { keyId: 'Bb', graus: [1, 4, 5, 1], instrumento: 'organ', bpm: 72, beats: 3 }),
          ],
          'Não anota a cifra do culto só com nome de acorde: anota o grau do lado. Na hora que o tom mudar — e ele vai mudar — o grau é o que te salva.',
          'Cifra é o nome no tom; grau é o papel em qualquer tom. No culto, pensa em grau.',
          { type: 'recognition', label: 'Reconhecer graus em tonalidades variadas' }),
        AULA_ESC('cifras-subida-meio-tom', 'A subida de meio tom: antecipar e subir junto',
          'Sentir a modulação do refrão final e trocar de tom sem ficar pra trás.',
          [
            'Tradição viva do culto: no refrão final, a banda sobe meio tom (às vezes um tom inteiro) e a igreja inteira sente a elevação. Não é erro nem desafinação — é modulação direta, combinada ou sentida, pra dar o último fôlego ao louvor.',
            'Os sinais vêm antes: a frase se repete, a bateria prepara a virada, o vocalista respira fundo e o dirigente levanta a mão. Harmonicamente, o último acorde antes da subida costuma funcionar como V do tom novo, ou a banda simplesmente entra meio tom acima no tempo 1 do refrão.',
            'A técnica é pensar em grau e só trocar o endereço: o desenho vi–IV–I–V continua idêntico, só a casa muda meio tom pra cima. Quem pensa em nome de acorde tem que recalcular tudo em um compasso; quem pensa em grau só desliza a mão.',
            'Ouve o ciclo em Sol e o mesmo ciclo meio tom acima, em Lá♭. Imagina a congregação levantando junto na segunda volta — e sobe com ela.',
          ],
          [
            EX_ESC('Refrão em Sol maior', 'I–V–vi–IV antes da subida.', { keyId: 'G', graus: [1, 5, 6, 4], instrumento: 'band', bpm: 88, beats: 2 }),
            EX_ESC('Subiu meio tom: Lá♭ maior', 'O mesmo desenho, casa nova: sente a elevação.', { keyId: 'Ab', graus: [1, 5, 6, 4], instrumento: 'band', bpm: 88, beats: 2 }),
          ],
          'Ficar um compasso no tom velho depois da subida é o erro mais audível do culto. Na dúvida, para de tocar por um tempo, acha a casa nova pelo baixo e reentra no tempo forte.',
          'Subida de meio tom é modulação de propósito: mesmo desenho de graus, endereço meio tom acima.',
          { type: 'modulacao', label: 'Treinar modulação: subiu quanto?' }),
      ]},
    ],
  },
];

// ---------- consultas (mesmo contrato de js/cursos.js) ----------
export const cursoEscolaById = id => CURSOS_ESCOLA.find(c => c.id === id) || null;
export function aulasDoCursoEscola(curso) {
  return curso ? curso.modulos.flatMap(m => m.aulas) : [];
}
export function localizarAulaEscola(cursoId, aulaId) {
  const curso = cursoEscolaById(cursoId);
  if (!curso) return null;
  const aulas = aulasDoCursoEscola(curso);
  const idx = aulas.findIndex(a => a.id === aulaId);
  if (idx < 0) return null;
  return { curso, aula: aulas[idx], idx, total: aulas.length,
           anterior: aulas[idx - 1] || null, proxima: aulas[idx + 1] || null };
}
export const totalAulasEscola = () =>
  CURSOS_ESCOLA.reduce((n, c) => n + aulasDoCursoEscola(c).length, 0);
