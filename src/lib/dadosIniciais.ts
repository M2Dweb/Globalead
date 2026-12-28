/**
 * Os dados da página que já vêm no HTML (28/12/2026).
 *
 * Antes, o site abria vazio e só depois pedia o texto à base de dados. Num dia lento, o Google lia «A carregar…» e tratava
 * artigos e imóveis verdadeiros como páginas vazias. Agora o servidor (server/pagina.ts) junta esses dados ao HTML, num
 * <script type="application/json" id="globalead-dados">, e a página aparece logo com o conteúdo.
 *
 * - Só servem para a página em que a visita começou (o caminho tem de ser o mesmo): ao navegar no site, tudo continua a ser
 *   pedido à base de dados, como até aqui.
 * - Sem eles (servidor antigo, base de dados lenta, `npm run dev`), a página funciona como antes.
 */
type Pacote = { caminho?: string; dados?: Record<string, unknown> };

let pacote: Pacote | null | undefined;

function ler(): Pacote | null {
  if (pacote !== undefined) return pacote;
  pacote = null;
  try {
    const texto = typeof document === 'undefined' ? '' : document.getElementById('globalead-dados')?.textContent || '';
    const lido = texto ? (JSON.parse(texto) as Pacote) : null;
    // o caminho em que a página abriu (lido no arranque, antes de qualquer navegação)
    if (lido?.dados && lido.caminho === CAMINHO_DE_ENTRADA) pacote = lido;
  } catch {
    pacote = null;
  }
  return pacote;
}

const semEscape = (p: string) => {
  try {
    return decodeURIComponent(p);
  } catch {
    return p;
  }
};
const CAMINHO_DE_ENTRADA = typeof window === 'undefined' ? '' : semEscape(window.location.pathname);

// Quem volta a esta página mais tarde, na mesma visita, já recebe o que estiver publicado nesse momento
const VALIDADE_MS = 2 * 60 * 1000;

/** Os dados com este nome, se a página aberta agora for a mesma em que a visita começou (há pouco); senão, null. */
export function dadosIniciais<T>(nome: string): T | null {
  if (typeof window === 'undefined' || performance.now() > VALIDADE_MS) return null;
  if (semEscape(window.location.pathname) !== CAMINHO_DE_ENTRADA) return null;
  const v = ler()?.dados?.[nome];
  return v === undefined ? null : (v as T);
}
