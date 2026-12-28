import { DEFAULT_LANG, LANGUAGES, getLangFromPathname, pathForLang, stripLangPrefix, type Lang } from '../i18n/languages';
import { SITE_URL } from './empresa';

/**
 * O que cada página diz ao Google, num só sítio (28/12/2026): usam-no o site (App.tsx, SEOHead.tsx) e o servidor
 * (server/pagina.ts), para o que vem logo no HTML ser igual ao que o site escreve depois.
 *
 * Os textos estão nos ficheiros de tradução (secção «seo»); aqui fica só a ligação entre o endereço e o texto.
 */
export const ROTA_SEO: Record<string, string> = {
  '/sobre': 'sobre',
  '/imoveis': 'imoveis',
  '/imoveis/lista': 'imoveisLista',
  '/credito': 'credito',
  '/certificacao': 'certificacao',
  '/carlos-goncalves': 'carlos',
  '/blog': 'blog',
  '/contactos': 'contactos',
  '/vender': 'vender',
  '/recrutamento': 'recrutamento',
  '/termos-condicoes': 'termos',
  '/politica-privacidade': 'privacidade',
  '/resolucao-litigios': 'litigios',
};

/** As páginas fixas do site (as outras são /imoveis/:ref e /blog/:ref). Uma página nova no App.tsx entra também aqui. */
export const PAGINAS_FIXAS: readonly string[] = ['/', ...Object.keys(ROTA_SEO)];

/**
 * Páginas cuja versão /en ainda mostra (quase) todo o texto em português. Até serem traduzidas, o endereço inglês continua
 * a abrir, mas o canonical aponta para a versão portuguesa e não há hreflang: é a regra que o site já usa nos imóveis e nos
 * artigos sem tradução. Quando uma página for traduzida, sai desta lista (e volta a entrar no sitemap em inglês).
 * Atenção: scripts/sitemap.mjs tem a mesma lista (SO_PORTUGUES).
 */
export const SEM_INGLES: readonly string[] = ['/vender', '/credito', '/recrutamento'];

/** «/Vender/» e «/VENDER» são a página «/vender». As referências dos imóveis e dos artigos ficam como estão. */
export function normalizarCaminho(caminho: string): string {
  const semBarra = caminho.replace(/\/+$/, '') || '/';
  const minusculas = semBarra.toLowerCase();
  return PAGINAS_FIXAS.includes(minusculas) ? minusculas : semBarra;
}

/** O endereço que o Google deve usar para esta página (caminho sem o prefixo do idioma). */
export function enderecoCanonico(caminho: string, lang: Lang): string {
  const lingua = lang !== DEFAULT_LANG && SEM_INGLES.includes(caminho) ? DEFAULT_LANG : lang;
  return `${SITE_URL}${pathForLang(lingua, caminho)}`;
}

/** O mesmo, a partir de um endereço completo do site (o que as páginas passam ao SEOHead). */
export function canonicoDe(url: string): string {
  if (!url.startsWith(`${SITE_URL}/`)) return url;
  const caminho = url.slice(SITE_URL.length);
  return enderecoCanonico(normalizarCaminho(stripLangPrefix(caminho)), getLangFromPathname(caminho));
}

/** A mesma página nos outros idiomas (hreflang); vazio quando não há versão inglesa a sério. */
export function alternativas(caminho: string): { lang: Lang; url: string }[] {
  if (SEM_INGLES.includes(caminho)) return [];
  return LANGUAGES.map((code) => ({ lang: code, url: `${SITE_URL}${pathForLang(code, caminho)}` }));
}

const ENTIDADES: Record<string, string> = {
  '&nbsp;': ' ', '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&#039;': "'", '&ndash;': '–', '&mdash;': '—',
  '&hellip;': '…', '&laquo;': '«', '&raquo;': '»', '&euro;': '€', '&lsquo;': '‘', '&rsquo;': '’', '&ldquo;': '“', '&rdquo;': '”',
  '&sup2;': '²', '&sup3;': '³', '&ordm;': 'º', '&ordf;': 'ª', '&deg;': '°', '&bull;': '•', '&middot;': '·', '&frac12;': '½',
};
const ACENTOS: Record<string, string> = { acute: '\u0301', grave: '\u0300', circ: '\u0302', tilde: '\u0303', uml: '\u0308', cedil: '\u0327' };

/** «&rsquo;» → «’», «&#8217;» → «’», «&ccedil;» → «ç»; um código desconhecido dá um espaço */
function semCodigo(codigo: string): string {
  const conhecido = ENTIDADES[codigo.toLowerCase()];
  if (conhecido) return conhecido;
  const letra = /^&([a-z])(acute|grave|circ|tilde|uml|cedil);$/i.exec(codigo);
  if (letra) return (letra[1] + ACENTOS[letra[2].toLowerCase()]).normalize('NFC');
  const numero = /^&#(?:x([0-9a-f]+)|(\d+));$/i.exec(codigo);
  const n = numero ? parseInt(numero[1] || numero[2], numero[1] ? 16 : 10) : 0;
  return n > 31 && n < 0xd800 ? String.fromCharCode(n) : ' ';
}

/** Texto corrido, sem etiquetas HTML nem espaços a mais. */
export const textoLimpo = (html: string): string =>
  html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, semCodigo)
    .replace(/\s+([.,;:!?])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

/** A descrição para o Google: até `max` letras, sem cortar palavras a meio. */
export function descricaoSeo(html: string, max = 155): string {
  const t = textoLimpo(html);
  if (t.length <= max) return t;
  const corte = t.slice(0, max - 1);
  const fim = corte.lastIndexOf(' ');
  return `${corte.slice(0, fim > max * 0.6 ? fim : corte.length).replace(/[\s,;:.–—-]+$/, '')}…`;
}

/** «Título | Globalead Portugal»; num título já comprido, o nome da empresa sai (o Google cortava-o). */
export function tituloSeo(titulo: string): string {
  const t = titulo.trim();
  const completo = `${t} | Globalead Portugal`;
  return completo.length <= 70 ? completo : t;
}
