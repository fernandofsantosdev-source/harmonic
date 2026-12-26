# HARMONIC — sente a harmonia

Treinamento de percepção harmônica e reconhecimento auditivo de funções musicais.
O objetivo não é decorar nome de acorde: é **sentir** repouso, tensão, preparação
e resolução, e reconhecer graus e progressões pelo ouvido — em louvor, pop e
qualquer estilo, sem depender de partitura ou cifra.

**Usar agora:** https://fernandofsantosdev-source.github.io/harmonic/
(no celular: menu do navegador → "Adicionar à tela inicial" pra instalar como app)

## O que funciona

- **Cursos didáticos (Aprender)** — 7 cursos, 42 aulas que ENSINAM antes de
  exercitar: conceito simples → demonstração em áudio → o que prestar atenção →
  aluno tenta reconhecer → correção explicando o motivo → resumo → exercício.
  Fundamentos, graus um a um, funções e cadências, campo menor, ritmo/métrica,
  melodia/ditado e harmonia assembleiana. Caminho por dificuldade N1–N8
  (sensação → função → grau → progressão → antecipação → músicas reais) e
  progresso salvo por aula.
- **Biblioteca de músicas** — 205 músicas reais por estilo e dificuldade: ouve a
  progressão principal simplificada (só harmonia sintetizada, sem letra nem
  gravação) e responde grau por grau, com feedback por acorde.
- **Navegação em 5 áreas** — Início (próxima aula + resumo), Aprender, Treinar,
  Imersão e Progresso (evolução, confusões detectadas e recomendação de aula).

- **Trilha em 6 etapas** — graus um a um (sensação, comportamento, relação com a
  tônica), comparação auditiva, funções T/S/D, reconhecimento de graus,
  antecipação harmônica e aplicação em progressões de louvor/pop.
- **Motor de áudio sintetizado** (Web Audio, sem arquivos): piano, violão, órgão,
  cordas, pad, baixo e banda completa; acordes maiores/menores/diminutos, sétimas
  diatônicas, inversões e voicings abertos; 12 tonalidades.
- **Caminhos de Ouvido** — Ouvido Completo (principal), Assembleiano (modo raiz), Forró, Conservatório, Bossa & MPB, Pop e
  Sertanejo: cada estilo com progressões, timbre, andamento, tonalidades e graus
  de foco próprios, treino de reconhecimento no estilo e imersão configurada.
- **Exercícios**: comparação repouso/tensão/preparação, funções, reconhecimento de
  progressão grau a grau, antecipação (aceita respostas justificáveis e explica),
  intervalos, ouvido de baixo e cadências.
- **Treinamento adaptativo**: registra acertos por grau, confusões (ex.: IV×V),
  tempo de resposta, tonalidade e tipo de exercício; sorteia mais o que tu erra
  e monta treino focado no par mais confundido.
- **Modo Imersão**: sessões de 15–120 min ou duração livre, 6 perfis
  (familiarização, funções, graus, progressões, baixo, revisão), variação de
  tonalidade/timbre, com/sem baixo, narração opcional, silêncio configurável,
  temporizador e fade-out.
- **Modo Descanso**: progressões suaves, teto de volume, tela apagada e
  fade-out gradual. Ouvir durante o sono não tem eficácia de aprendizagem
  garantida — é exposição sonora experimental, não método comprovado.
- **Personalizado**: monta progressões (preset de louvor vi–IV–I–V), qualquer
  tonalidade/timbre/andamento, sétimas, loop, salvar e favoritar referências.
- **Dashboard**: meta diária, sequência de dias, acertos, grau forte/fraco,
  gráfico por grau, últimas sessões e recomendação de próximo passo.
- **Offline e privado**: progresso só no aparelho (localStorage), service worker
  pra funcionar sem internet após o primeiro carregamento.

## Base científica dos métodos

- **Grau em contexto tonal, não intervalo isolado** — a hierarquia tonal
  (Krumhansl) mostra que ouvimos notas pela estabilidade/função na tonalidade;
  Karpinski argumenta que identificar intervalos fora de contexto pouco transfere
  pra escuta tonal real. Por isso todo exercício sério do app estabelece a casa
  com cadência **I–IV–V–I** antes do alvo (método funcional de Alain Benbassat)
  e toca a **resolução até a tônica** depois da resposta.
- **Cantar junto** — percepção e produção de altura compartilham infraestrutura
  (acoplamento sensório-motor, linha de pesquisa de Pfordresher). O exercício
  "Canta a fundamental" mede a voz pelo microfone e compara com o grau.
- **Misturar e espaçar** — prática interleaved com feedback melhora retenção e
  transferência vs. blocos; sessões curtas frequentes vencem maratonas; critério
  de domínio (8/10) antes de avançar e revisão espaçada dos graus dominados.
- **Por estilo** — assembleiano/pop/sertanejo usam o sistema de números de Nashville
  (pensar em grau e transpor); conservatório segue a progressão clássica tipo
  ABRSM (eco melódico → cadências → ditado, solfejo com dó móvel); bossa/jazz
  treina ii–V–I como bloco com sétimas; forró treina os ciclos reais do gênero
  nas tonalidades e no andamento dele.
- **Honestidade** — nenhum método garante ouvido absoluto nem aprendizado
  dormindo; o app promete o que a evidência sustenta: percepção funcional
  treinável com prática deliberada e feedback.

Fontes consultadas: Karpinski (MTO 27.2, 2021) sobre inferência da tônica;
revisão de pedagogia auditiva (Journal of Music Theory Pedagogy, 2022);
método funcional de Benbassat; literatura de acoplamento sensório-motor
(Pfordresher); contextual interference + feedback em aprendizagem auditiva;
sistema de números de Nashville; currículo auditivo ABRSM.

## Arquitetura

```
index.html          shell + navegação
css/app.css         identidade visual (preto/grafite, laranja, verde-água)
js/theory.js        motor de teoria puro e testável (graus, funções, progressões)
js/audio.js         síntese Web Audio (timbres, sequências, fade, reverb gerado)
js/store.js         persistência local + adaptativo (pesos, confusões, recomendação)
js/app.js           telas e exercícios
tests/              testes do motor de teoria: node tests/theory.test.mjs
sw.js               offline
```

Sem dependências e sem build: qualquer servidor estático roda. A mesma base
empacota pra Android/iOS com Capacitor e pra Windows com Electron — o motor de
áudio e a teoria não mudam.

## Rodar local

```bash
python3 -m http.server 8000
# abre http://localhost:8000
node tests/theory.test.mjs
```

## Pendente / próximos passos honestos

- APK Android assinado (Capacitor) e reprodução em segundo plano garantida pelo
  sistema — no navegador, o áudio pode pausar com a tela bloqueada em alguns
  aparelhos; o app avisa e permite retomar.
- Campo menor (harmônico/melódico), dominantes secundárias e empréstimo modal.
- Sincronização de progresso entre aparelhos (hoje é local por design).
- Amostras reais de piano/violão como alternativa à síntese.

Feito por Fernando Fernandes Santos.

## Evolução pós-2.0

- **Áudio**: condução de vozes suave automática nas progressões (Viterbi em
  `theory.js`: notas comuns paradas, baixo na fundamental com movimento curto),
  volume equilibrado entre timbres e por nº de notas, `stopAll` com fade de
  ~80 ms (sem clique), MediaSession na imersão/ensaio quando a plataforma permite.
  Onde a inversão é o conteúdo (reconhecimento de inversões, exemplos com
  voicing explícita), a condução é desligada de propósito.
- **Professor adaptativo** (`js/professor.js`, namespace `PR` no bundle):
  plano do dia (revisão espaçada → confusão principal → próxima aula → música →
  adaptativo), explicação por outro ângulo após 2 erros seguidos (baixo, nota
  comum, sensação, comparação A/B), nível de dificuldade 1–5 com parâmetros
  progressivos, evolução por grau a partir do log real de respostas.
- **Ensaio e progressões** (`js/ensaio.js`, namespace `EN`): preparação pra
  ensaio/culto por tonalidade (roteiro assembleiano, subida de meio tom,
  tirar música de ouvido em 5 passos) e biblioteca de 24 progressões nomeadas
  pra ouvir, nomear e revelar.
- **Acabamento**: contraste WCAG nos textos e botões primários, foco visível,
  alvos ≥44 px, `prefers-reduced-motion`, celular ≤380 px sem corte, skip link,
  `aria-current` nas abas, migração de estado robusta com log de evolução
  (data local, capado) e service worker v13 offline com todos os módulos.

## Escola completa, jornal, videoaulas e design

- **Microfone** (`js/ouvido-mic.js`, namespace `MIC`): nota e acorde que o
  aluno toca (autocorrelação normalizada + chroma/template matching),
  afinador cromático com cents e exercício "toque o grau" conferido pelo
  microfone. Limite honesto na tela: ambiente silencioso, um instrumento.
- **Escola** (`js/escola.js`, namespace `ESC`): ditado melódico completo
  (4–8 notas, trecho, pauta SVG), leitura rítmica com figuras/compasso e
  correção em ms, transpositor de cifra, campo harmônico maior/menor,
  metrônomo (compasso/subdivisão/tap tempo), tom de referência, piano de
  duas oitavas e trilha Escola Completa em 6 níveis.
- **Cursos da escola** (`js/cursos-escola.js`, namespace `CU2`): leitura de
  partitura, intervalos/escalas/modos, harmonia avançada, acordes/campo
  harmônico e cifras pro culto — 5 cursos, 23 aulas no mesmo formato
  conceito → demonstração → atenção → verificação.
- **Jornal** (`js/jornal.js`, namespace `JR`): 6ª aba com 26 artigos de
  curiosidades (harmonia negativa com espelho calculado, série harmônica,
  temperamento, Nashville…), demonstração sonora/A-B, busca, artigo do
  dia determinístico, favoritos/lidos locais e "treinar isso".
- **Videoaulas com o Tom** (`js/videoaulas.js` namespace `VA` +
  `js/videoaulas-longas-a.js` `VALA` + `js/videoaulas-longas-b.js` `VALB`):
  Tom é o maestro de fraque preto, cabeça redonda laranja com equalizador
  no rosto que pulsa, gravata borboleta prata e batuta que rege —
  SVG próprio animável, sem imagem embutida. 6 aulas curtas + 10 longas de
  10–15 min em capítulos (1.422–1.859 palavras faladas cada: fundamentos/
  graus, I–IV–V e funções, ouvido assembleiano/tirar louvor, antecipação/
  progressões), narração speechSynthesis pt-BR com a melhor voz pt
  disponível + legenda sempre visível e mudo opcional, exemplos sonoros
  sincronizados, pausas pra responder, capítulos navegáveis, progresso
  salvo pra continuar depois e verificação no fim. Aula longa nova: mesmo
  formato `{capitulos:[{titulo,cenas}]}` num arquivo de longas + import —
  o player achata capítulos em cenas sozinho.
- **Design anti-IA**: sem emoji na interface (ícones SVG de traço), sem
  gradientes/glow/blur, microcopy direto.
- **Identidade da logo oficial v2** (H prata, faixa laranja, preto
  profundo; "Percepção • Harmonia • Evolução"): preto/prata/laranja de
  ação no app inteiro, tipografia espaçada nos títulos, logo no topo e
  na home, plano do dia em destaque laranja com o Tom.
- **Jornal-revista** (`js/capas.js`, namespace `CP`): masthead, manchete
  do dia e grade de capas — cada um dos 26 artigos tem arte SVG própria
  gerada por código ligada ao tema (espelho, triângulo do trítono,
  círculo de quintas, diapasão 440…), cor chapada da identidade. Cursos
  também ganham capa própria com progresso.
- **Videoaula e vídeo do artigo em cena de vídeo** (`js/cena-videoaula.js`,
  namespace `CV`): Tom grande apresentando, teclado de duas oitavas com
  teclas acendendo sincronizadas ao exemplo (via `onChord` do
  `playSequence`), graus e pauta na tela, legenda, play grande,
  play/pause, progresso por capítulo/cena, capítulos clicáveis e tela
  cheia (Fullscreen API com aviso honesto quando o aparelho não deixa).
  Todo artigo do Jornal vira vídeo do Tom: roteiro gerado do conteúdo
  (`roteiroArtigo` em `jornal.js` — abertura, explicação, demonstração
  A/B ou simples, fechamento convidando pra treinar) além do texto.
- **Navegação simples** (usuário novo sabe o que fazer em 5 s): home
  enxuta com plano do dia, continuar de onde parou e 4 atalhos grandes
  (Aprender/Treinar/Jornal/Videoaulas); o resto atrás de "Ver tudo".
  Busca global no topo (aula, exercício, música, artigo, videoaula,
  ferramenta — sem acento, agrupada), botão Voltar consistente em toda
  tela interna, treinar agrupado por objetivo (avançado atrás de
  "Ver tudo"), cursos com níveis/resto recolhidos e ferramentas
  agrupadas (No ensaio / Estudar e transpor).
- **Áudio limpo e leve** (`js/audio.js`, harness
  `tests/audio-leve.test.mjs`): ruído era clipping por soma de ganhos
  sem headroom (master 0,8, reverb amplificado por chute, caudas
  somando) — agora master com teto 0,58, highpass 28 Hz, compressor
  gentil + limiter de verdade (−3 dB, ratio 20), reverb normalizado e
  ganho por contagem mais forte; pico teórico de todo timbre < 0,95
  antes do limiter. Travamento era CPU (convolver + até 25
  osciladores/55 nós por acorde no organ) — modo leve automático
  detecta aparelho fraco (núcleos/memória/móvel/sampleRate) e degrada
  em tempo real se o scheduler atrasar: sem convolver, metade dos
  osciladores, teto de vozes 16 (banda leve: 9 osc/23 nós).
- **Amostras "piano real"/"violão real"** (`samples/`, 18 OGG, ~348 KB;
  gerador em `tools/gerar-amostras.mjs`): honestamente, NÃO são
  gravações de instrumento nem amostras de terceiros — são amostras
  renderizadas por síntese física (piano modal inarmônico + tampo;
  violão Karplus-Strong estendido + corpo), raízes a cada 6 semitons
  transpostas no máximo ±3. Decodificação preguiçosa, 1 fonte por nota
  (mais leve que o sintetizado), offline no service worker e fallback
  sintetizado imediato se a amostra ainda não carregou.
- **10 videoaulas longas do Tom**: +6 em `js/videoaulas-longas-c.js`
  (namespace `VALC` — campo menor, cadências completas, ritmo/métrica/
  groove, melodia/ditado/intervalos, harmonia avançada, tirar música
  de ouvido), mesmo padrão 10–15 min, 5 capítulos × 30 cenas,
  ~1.330 palavras faladas cada, teclado/pauta sincronizados.
- **Sincronização sem nuvem** (`js/sincronizacao.js`, namespace `SN`):
  exportar/importar todo o progresso por código copiável
  (`HARMONIC1.…` com checksum) ou arquivo JSON compartilhável em
  Ajustes. Limite honesto, declarado no app: não há nuvem, conta nem
  servidor — o código/arquivo vai por WhatsApp/e-mail e importa no
  outro aparelho substituindo o progresso (com confirmação e resumo).
- Bundle Android: ordem …musica-real→ouvido-mic (`MIC`)→escola (`ESC`)→
  cursos-escola (`CU2`)→jornal (`JR`)→capas (`CP`)→videoaulas (`VA`)→
  videoaulas-longas-a (`VALA`)→videoaulas-longas-b (`VALB`)→
  videoaulas-longas-c (`VALC`)→cena-videoaula (`CV`)→
  sincronizacao (`SN`)→voz (`VOZ`)→app. Service worker v17 com os módulos novos,
  as logos e as 18 amostras offline.


## Voz do Tom — ponte nativa Android (`window.HarmonicTTS`)

A `speechSynthesis` da WebView não sai som em alguns aparelhos. Por isso
o app Android deve expor uma ponte `TextToSpeech` nativo, que o JS
(`js/voz.js`, namespace `VOZ`) usa com **prioridade** sobre a WebView.
Sem ponte pronta, cai pra `speechSynthesis`; sem nenhum dos dois, a
legenda segura as aulas. Interface exata esperada:

```java
// addJavascriptInterface(new HarmonicTTS(), "HarmonicTTS")
@JavascriptInterface public boolean isReady()  // TTS inicializado, pt-BR ok
@JavascriptInterface public boolean speak(String texto, String id)
    // fala UMA frase; retorna false se recusar. Ao terminar, chamar no JS:
    //   window.__harmonicTtsDone(id)
    // Em erro:
    //   window.__harmonicTtsError(id, "mensagem")
@JavascriptInterface public void stop()        // para a fala e limpa a fila
@JavascriptInterface public String vozes()     // JSON: '["nome (pt-BR)", ...]'
```

Contrato do lado JS: quebra o texto em frases ≤180 caracteres e chama
`speak(frase, id)` uma por vez, esperando `__harmonicTtsDone(id)` (com
watchdog por tempo estimado — callback perdido não trava a cena).
Cancelamento chama `stop()`. O botão **Ajustes → Testar voz do Tom**
reporta o caminho ativo: `nativo`, `web` ou `sem-voz`.
