/**
 * O sitemap do site: as páginas fixas, os imóveis e os artigos do blog, nos idiomas em que existem, e as suas fotografias.
 *
 * Usado em dois sítios (28/12/2026):
 * - server/worker.ts, em cada pedido a /sitemap.xml: um imóvel ou um artigo publicado no CRM entra logo, sem ser preciso
 *   publicar o site de novo;
 * - scripts/generate-sitemap.mjs, no fim da build: a cópia de reserva (dist/sitemap.xml), para quando a base de dados não
 *   responde.
 */
const SITE_URL = 'https://globalead.pt';

// Idiomas do site. O português vive na raiz, cada idioma extra num prefixo.
// Mantém-se alinhado com src/i18n/languages.ts.
const LANGUAGES = ['pt', 'en'];
const DEFAULT_LANG = 'pt';
const HREFLANG = { pt: 'pt-PT', en: 'en' };

const pathForLang = (lang, path) =>
  lang === DEFAULT_LANG ? path : path === '/' ? `/${lang}` : `/${lang}${path}`;

// Páginas cuja versão /en ainda mostra o texto em português: só entram em português.
// Mantém-se alinhado com SEM_INGLES em src/lib/seoPaginas.ts.
const SO_PORTUGUES = ['pt'];

const PAGINAS = [
  { loc: '/', changefreq: 'weekly', priority: '1.0' },
  { loc: '/vender', changefreq: 'monthly', priority: '0.9', langs: SO_PORTUGUES },
  { loc: '/imoveis', changefreq: 'weekly', priority: '0.9' },
  { loc: '/imoveis/lista', changefreq: 'daily', priority: '0.8' },
  { loc: '/credito', changefreq: 'monthly', priority: '0.9', langs: SO_PORTUGUES },
  { loc: '/certificacao', changefreq: 'monthly', priority: '0.7' },
  { loc: '/sobre', changefreq: 'monthly', priority: '0.7' },
  { loc: '/carlos-goncalves', changefreq: 'monthly', priority: '0.6' },
  { loc: '/blog', changefreq: 'weekly', priority: '0.7' },
  { loc: '/contactos', changefreq: 'yearly', priority: '0.6' },
  { loc: '/recrutamento', changefreq: 'monthly', priority: '0.7', langs: SO_PORTUGUES },
  { loc: '/termos-condicoes', changefreq: 'yearly', priority: '0.3' },
  { loc: '/politica-privacidade', changefreq: 'yearly', priority: '0.3' },
  { loc: '/resolucao-litigios', changefreq: 'yearly', priority: '0.3' },
];

/**
 * Um imóvel ou um artigo sem tradução continua a abrir em /en (com o texto português), mas não é declarado ao Google: pedir
 * a indexação de uma página inglesa cheia de português é pedir para ser tratado como conteúdo duplicado.
 * Pede-se só o título e o resumo traduzidos: o texto inteiro dos artigos chega aos megabytes.
 */
const temTexto = (v) => typeof v === 'string' && v.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim() !== '';
const idiomasDe = (linha) =>
  temTexto(linha.tr_title) || temTexto(linha.tr_texto) ? LANGUAGES : SO_PORTUGUES;

// As fotografias (Google Imagens): a capa e as primeiras de cada imóvel, e a de cada artigo. A base de dados guarda o endereço
// de testes do servidor das fotografias; o site mostra-as pelo domínio próprio (src/lib/mediaHost.ts) e é esse que se diz aqui.
const R2_DEV = 'https://pub-5f573f26090442adbdeb6739a1e97fa9.r2.dev';
const MEDIA = 'https://media.globalead.pt';
const FOTOS_POR_IMOVEL = 10;
const SINAIS = { '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&apos;', '"': '&quot;' };

function fotografias(lista) {
  const vistas = new Set();
  for (const f of lista) {
    if (typeof f !== 'string' || !/^(https:\/\/|\/)/.test(f.trim())) continue; // nem vazias nem coladas no texto (data:)
    try {
      vistas.add(new URL(f.trim().replace(R2_DEV, MEDIA), SITE_URL).href.replace(/[&<>'"]/g, (s) => SINAIS[s]));
    } catch { /* um endereço estragado fica de fora */ }
  }
  return [...vistas].slice(0, FOTOS_POR_IMOVEL);
}

function toDate(value) {
  if (!value) return '';
  const d = new Date(value);
  return isNaN(d.getTime()) ? '' : d.toISOString().split('T')[0];
}

/**
 * Uma entrada por idioma, cada uma a declarar as alternativas via hreflang (só quando há mais do que um idioma). É assim que
 * o Google percebe que /imoveis e /en/imoveis são a mesma página noutra língua, em vez de conteúdo duplicado.
 */
function urlEntries({ loc, lastmod, changefreq, priority, langs = LANGUAGES, fotos = [] }) {
  const alternates = langs.length < 2 ? [] : langs
    .map((lang) => `    <xhtml:link rel="alternate" hreflang="${HREFLANG[lang]}" href="${SITE_URL}${pathForLang(lang, loc)}" />`)
    .concat(`    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE_URL}${pathForLang(DEFAULT_LANG, loc)}" />`);

  return langs.map((lang) => [
    '  <url>',
    `    <loc>${SITE_URL}${pathForLang(lang, loc)}</loc>`,
    lastmod ? `    <lastmod>${lastmod}</lastmod>` : '',
    changefreq ? `    <changefreq>${changefreq}</changefreq>` : '',
    priority ? `    <priority>${priority}</priority>` : '',
    ...alternates,
    ...(lang === DEFAULT_LANG ? fotos.map((f) => `    <image:image><image:loc>${f}</image:loc></image:image>`) : []),
    '  </url>',
  ].filter(Boolean).join('\n')).join('\n');
}

/**
 * @param {{ url: string, chave: string, espera?: number }} base o endereço e a chave pública do Supabase
 * @returns {Promise<{ xml: string, completo: boolean }>} completo: a base de dados respondeu a tudo
 */
export async function gerarSitemap({ url, chave, espera = 8000 }) {
  const ler = async (consulta) => {
    if (!url || !chave) return null;
    try {
      const r = await fetch(`${url}/rest/v1/${consulta}`, {
        headers: { apikey: chave, Authorization: `Bearer ${chave}` },
        signal: AbortSignal.timeout(espera),
      });
      return r.ok ? await r.json() : null;
    } catch {
      return null;
    }
  };
  // Anúncios escondidos ficam fora do sitemap: o endereço deles responde «Imóvel não encontrado».
  const [imoveis, artigos, paginas] = await Promise.all([
    ler('properties?select=ref,id,created_at,tr_title:translations->en->>title,tr_texto:translations->en->>description,cover_image,images&is_published=eq.true&order=created_at.desc'),
    ler('blog_posts?select=ref,id,created_at,tr_title:translations->en->>title,tr_texto:translations->en->>excerpt,image&order=created_at.desc'),
    ler('site_paginas?select=id,updated_at'),
  ]);
  // a data da última publicação no CRM (as páginas /vender e /recrutamento)
  const publicada = Object.fromEntries((paginas || []).map((p) => [`/${p.id}`, toDate(p.updated_at)]));
  const detalhe = (linhas, pasta, changefreq, priority) =>
    (linhas || []).filter((l) => l.ref || l.id).map((l) => urlEntries({
      loc: `/${pasta}/${encodeURIComponent(l.ref || l.id)}`, lastmod: toDate(l.created_at), changefreq, priority, langs: idiomasDe(l),
      fotos: fotografias([l.cover_image, l.image, ...(Array.isArray(l.images) ? l.images : [])]),
    }));
  const entradas = [
    ...PAGINAS.map((p) => urlEntries({ ...p, lastmod: publicada[p.loc] })),
    ...detalhe(imoveis, 'imoveis', 'weekly', '0.8'),
    ...detalhe(artigos, 'blog', 'monthly', '0.6'),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entradas.join('\n')}
</urlset>
`;
  return { xml, completo: !!imoveis && !!artigos };
}
