// HARMONIC — exportar/importar progresso (código ou arquivo).
// Namespace no bundle Android: SN (depois de cena-videoaula CV, antes do app).
// Honestidade: NÃO há nuvem — sem conta e sem servidor próprio não existe
// sincronização automática. O que existe é levar o progresso de um
// aparelho pro outro com um código (copiar/colar) ou arquivo JSON
// compartilhável (WhatsApp, e-mail, drive do próprio usuário).
// Funções puras: recebem/devolvem objetos, quem lê/grava localStorage é a UI.

export const CHAVES_PROGRESSO = [
  'harmonic-v1', 'harmonic-jornal', 'harmonic-trilha',
  'harmonic-videoaulas', 'harmonic-videoaula-progresso',
];

const checksum = texto => {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
};

/** Monta o pacote de exportação a partir de um mapa chave->string (localStorage). */
export function montarPacote(dadosBrutos, agora = new Date()) {
  const dados = {};
  for (const chave of CHAVES_PROGRESSO) {
    const v = dadosBrutos ? dadosBrutos[chave] : null;
    if (typeof v === 'string' && v) dados[chave] = v;
  }
  return {
    app: 'HARMONIC', tipo: 'progresso', versao: 1,
    exportadoEm: agora.toISOString(), dados,
  };
}

/** Pacote -> código copiável (base64url do JSON + checksum no fim). */
export function pacoteParaCodigo(pacote) {
  const json = JSON.stringify(pacote);
  const b64 = btoa(unescape(encodeURIComponent(json)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `HARMONIC1.${b64}.${checksum(json)}`;
}

/**
 * Código -> pacote validado, ou null se inválido/adulterado.
 * Aceita também o JSON puro do arquivo de backup (formato antigo com
 * settings, ou pacote novo) pra importação por arquivo usar o mesmo caminho.
 */
export function codigoParaPacote(texto) {
  if (typeof texto !== 'string' || !texto.trim()) return null;
  const limpo = texto.trim();
  try {
    if (limpo.startsWith('{')) {
      const obj = JSON.parse(limpo);
      if (obj && obj.app === 'HARMONIC' && obj.dados) return validarPacote(obj);
      if (obj && obj.settings) // backup antigo: só harmonic-v1
        return validarPacote(montarPacote({ 'harmonic-v1': limpo }));
      return null;
    }
    const partes = limpo.split('.');
    if (partes.length !== 3 || partes[0] !== 'HARMONIC1') return null;
    const b64 = partes[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(escape(atob(b64)));
    if (checksum(json) !== partes[2]) return null;
    return validarPacote(JSON.parse(json));
  } catch (_) { return null; }
}

function validarPacote(pacote) {
  if (!pacote || pacote.app !== 'HARMONIC' || pacote.tipo !== 'progresso'
      || !pacote.dados || typeof pacote.dados !== 'object') return null;
  const dados = {};
  for (const chave of CHAVES_PROGRESSO) {
    const v = pacote.dados[chave];
    if (typeof v !== 'string' || !v) continue;
    try { JSON.parse(v); } catch (_) { return null; } // dado corrompido: recusa tudo
    dados[chave] = v;
  }
  if (!dados['harmonic-v1']) return null; // sem o progresso principal não importa
  return { ...pacote, dados };
}

/** Resumo legível do pacote p/ tela de confirmação. */
export function resumoPacote(pacote) {
  if (!pacote) return null;
  let aulas = 0, sessoes = 0;
  try {
    const v1 = JSON.parse(pacote.dados['harmonic-v1'] || '{}');
    aulas = Object.values(v1.aulas || {}).filter(a => a && a.done).length;
    sessoes = (v1.sessions || []).length;
  } catch (_) {}
  return {
    exportadoEm: pacote.exportadoEm || null,
    chaves: Object.keys(pacote.dados),
    aulasConcluidas: aulas, sessoes,
  };
}
