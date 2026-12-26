// HARMONIC — música real: ouvir a gravação (YouTube embed ou arquivo do
// próprio aluno) e ir falando os graus/funções conforme o acorde troca.
// Nenhuma gravação comercial é embutida no app: o áudio vem do player
// oficial do YouTube ou de um arquivo que o aluno escolhe no aparelho.

const ID_RE = /^[A-Za-z0-9_-]{11}$/;

// Extrai o videoId de qualquer formato de link do YouTube (ou ID puro).
export function extrairYoutubeId(entrada) {
  if (typeof entrada !== 'string') return null;
  const s = entrada.trim();
  if (ID_RE.test(s)) return s;
  let url;
  try { url = new URL(s.startsWith('http') ? s : 'https://' + s); }
  catch (_) { return null; }
  const host = url.hostname.replace(/^www\.|^m\.|^music\./, '');
  if (host === 'youtu.be') {
    const id = url.pathname.split('/').filter(Boolean)[0];
    return ID_RE.test(id || '') ? id : null;
  }
  if (host !== 'youtube.com' && host !== 'youtube-nocookie.com') return null;
  const v = url.searchParams.get('v');
  if (ID_RE.test(v || '')) return v;
  const partes = url.pathname.split('/').filter(Boolean);
  if (['embed', 'shorts', 'live', 'v'].includes(partes[0]) && ID_RE.test(partes[1] || ''))
    return partes[1];
  return null;
}

export const buscaYoutubeUrl = (titulo, artista) =>
  'https://www.youtube.com/results?search_query=' +
  encodeURIComponent(`${titulo} ${artista} oficial`);

// Função harmônica do grau. Maior: I/iii/vi=T, ii/IV=S, V/vii°=D.
// Menor natural (graus 1..7 = i ii° III iv V VI VII): i/III/VI=T,
// ii°/iv=S, V/VII=D.
export function funcaoDoGrau(grau, menor = false) {
  if (menor) return [null, 'T', 'S', 'T', 'S', 'D', 'T', 'D'][grau] || null;
  return [null, 'T', 'S', 'T', 'S', 'D', 'T', 'D'][grau] || null;
}

export const FUNCOES = {
  T: { nome: 'Tônica', sensacao: 'repouso, casa' },
  S: { nome: 'Subdominante', sensacao: 'afasta e prepara' },
  D: { nome: 'Dominante', sensacao: 'tensão pedindo resolução' },
};

// Juiz da sequência: aluno toca conforme ouve a troca de acorde.
// - Repetir o grau que acabou de acertar (acorde ainda soando) não pune
//   nem avança: retorna { tipo:'repeticao' }.
// - Ao completar o ciclo, volta ao início (a progressão se repete na
//   música real) e conta uma volta completa.
// modo 'grau': resposta é 1..7. modo 'funcao': resposta é 'T'|'S'|'D'
// (acerta se a função do grau esperado bate — vários graus servem).
export function criarJuiz(graus, { menor = false } = {}) {
  const seq = (Array.isArray(graus) ? graus : []).filter(g => g >= 1 && g <= 7);
  let pos = 0, acertos = 0, erros = 0, voltas = 0, ultimoAcerto = null;
  return {
    get pos() { return pos; },
    get acertos() { return acertos; },
    get erros() { return erros; },
    get voltas() { return voltas; },
    get total() { return seq.length; },
    get esperado() { return seq.length ? seq[pos] : null; },
    responder(resposta, modo = 'grau') {
      if (!seq.length) return { tipo: 'vazio' };
      const esperado = seq[pos];
      const fnEsperada = funcaoDoGrau(esperado, menor);
      const acertou = modo === 'funcao'
        ? resposta === fnEsperada
        : resposta === esperado;
      if (!acertou && modo === 'grau' && resposta === ultimoAcerto && pos > 0)
        return { tipo: 'repeticao', esperado, funcao: fnEsperada };
      if (acertou) {
        acertos++; ultimoAcerto = esperado; pos++;
        let voltaCompleta = false;
        if (pos >= seq.length) { pos = 0; voltas++; voltaCompleta = true; }
        return { tipo: 'acerto', esperado, funcao: fnEsperada, voltaCompleta,
                 acertos, erros, voltas };
      }
      erros++;
      return { tipo: 'erro', esperado, funcao: fnEsperada, acertos, erros, voltas };
    },
    reiniciar() { pos = 0; acertos = 0; erros = 0; voltas = 0; ultimoAcerto = null; },
  };
}
