/**
 * A página que sai do servidor (28/12/2026, SEO).
 *
 * O site é uma SPA: o ficheiro index.html é igual para todas as páginas e vem vazio; o título, a descrição e o texto só
 * apareciam depois de o JavaScript correr e de a base de dados responder. Num dia lento, o Google lia «A carregar…» e
 * tratava artigos e imóveis verdadeiros como páginas vazias (no Search Console, «Soft 404»).
 *
 * Aqui juntam-se ao index.html, para toda a gente (pessoas e Google, sem diferenças):
 * - o título, a descrição, o canonical, os idiomas e os dados da empresa de cada página (os mesmos textos do site);
 * - os dados do artigo, do imóvel ou da página /vender, para a página abrir logo com o conteúdo (src/lib/dadosIniciais.ts);
 * - o início do carregamento da fotografia do topo;
 * e respondem-se com o estado certo: 301 para o endereço certo («/vender/», «/Vender», «/home»), sempre com o que vier a
 * seguir ao «?» (os QR codes e os links de recomendação), e 404 para páginas, artigos e imóveis que não existem.
 *
 * Se a base de dados não responder a tempo, a página sai como antes (o site pede os dados no navegador). Se alguma coisa
 * falhar aqui, sai o index.html de sempre. Os crawlers sociais continuam em og.ts.
 */
import { seo as seoPt, naoEncontrada as naoEncontradaPt } from '../src/i18n/locales/pt.json';
import { seo as seoEn, naoEncontrada as naoEncontradaEn } from '../src/i18n/locales/en.json';
import { DEFAULT_LANG, LANG_META, getLangFromPathname, pathForLang, stripLangPrefix, type Lang } from '../src/i18n/languages';
import { SITE_URL, dadosDaEmpresa, dadosDoArtigo, dadosDoServicoVender } from '../src/lib/empresa';
import { withMediaOrigin } from '../src/lib/mediaHost';
import { getPropertyCover } from '../src/lib/propertyImages';
import { PAGINAS_FIXAS, ROTA_SEO, alternativas, descricaoSeo, enderecoCanonico, normalizarCaminho, tituloSeo } from '../src/lib/seoPaginas';
import { descricaoDoImovel, tituloDoImovel, type ImovelSeo } from '../src/lib/seoImoveis';
import { translatedField, type Env, type Row } from './og';

export type AmbientePaginas = Env & { ASSETS: { fetch: (request: Request) => Promise<Response> } };

type Obj = Record<string, unknown>;
const ehObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);
const texto = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

// Quanto se espera pela base de dados: nos artigos e nos imóveis, a página não serve de nada sem eles
const ESPERA_CONTEUDO = 4000;
const ESPERA_VENDER = 1200;
// Há artigos com fotografias coladas dentro do texto (megabytes): acima disto, o texto não vai no HTML e pede-o o navegador
const MAXIMO_TEXTO = 220_000;
// (…e a base de dados demora a prepará-los: depois do título e do resumo, só se espera mais isto pelo texto)
const ESPERA_TEXTO = 700;

const IMAGEM = `${SITE_URL}/globalead-logo-background.png`;
const TIPOS_DE_SERVICO = ['Mediacao', 'Credito', 'Seguros', 'Certificacao'] as const;

type Cabeca = {
  titulo: string;
  descricao: string;
  canonico: string;
  imagem: string;
  tipo: 'website' | 'article';
  alternativas: { lang: Lang; url: string }[];
  semGoogle?: boolean;
  dados: Obj[];
  fotografia?: string;
};

// ---------- a base de dados (leitura pública, a mesma do site) ----------

/** Uma leitura com tempo e tamanho limitados: as linhas, ou null se não respondeu bem (falha, demora ou texto enorme). */
async function ler(env: Env, consulta: string, ms: number, maximo = 600_000): Promise<Row[] | null> {
  const base = env.VITE_SUPABASE_URL || env.SUPABASE_URL || '';
  const chave = env.VITE_SUPABASE_ANON_KEY || env.SUPABASE_ANON_KEY || '';
  if (!base || !chave) return null;
  const aborto = new AbortController();
  const relogio = setTimeout(() => aborto.abort(), ms);
  try {
    const r = await fetch(`${base}/rest/v1/${consulta}`, {
      headers: { apikey: chave, Authorization: `Bearer ${chave}` },
      signal: aborto.signal,
    });
    if (!r.ok || !r.body) return null;
    const leitor = r.body.getReader();
    const partes: Uint8Array[] = [];
    let total = 0;
    for (;;) {
      const { done, value } = await leitor.read();
      if (done) break;
      total += value.byteLength;
      if (total > maximo) {
        aborto.abort();
        return null;
      }
      partes.push(value);
    }
    const tudo = new Uint8Array(total);
    let onde = 0;
    for (const p of partes) {
      tudo.set(p, onde);
      onde += p.byteLength;
    }
    const linhas = JSON.parse(withMediaOrigin(new TextDecoder().decode(tudo)));
    return Array.isArray(linhas) ? (linhas as Row[]) : null;
  } catch {
    return null;
  } finally {
    clearTimeout(relogio);
  }
}

/** «tr_en_title» → translations.en.title (como src/lib/translations.ts, sem trazer o React para o servidor) */
function comTraducoes(linha: Row): Row {
  const out: Row = {};
  const en: Obj = {};
  for (const [k, v] of Object.entries(linha)) {
    if (k.startsWith('tr_en_')) {
      if (typeof v === 'string' && v) en[k.slice(6)] = v;
    } else out[k] = v;
  }
  out.translations = Object.keys(en).length ? { en } : {};
  return out;
}

const traduzida = (linha: Row, campos: readonly string[]) =>
  campos.some((c) => {
    const v = linha.translations?.en?.[c];
    return typeof v === 'string' && v.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim() !== '';
  });

// ---------- o que cada página diz ----------

const textosSeo = (lang: Lang) => ({ ...(seoPt as Obj), ...(lang === 'en' ? (seoEn as Obj) : {}) });

function textosDe(chave: string, lang: Lang): { title: string; description: string } {
  const t = textosSeo(lang)[chave];
  const pt = (seoPt as Obj)[chave];
  const de = (k: string) => (ehObj(t) && texto(t[k])) || (ehObj(pt) && texto(pt[k])) || '';
  const geral = textosSeo(lang).default as { title: string; description: string };
  return { title: de('title') || geral.title, description: de('description') || geral.description };
}

const empresaDe = (lang: Lang) => {
  const t = textosSeo(lang);
  return dadosDaEmpresa(lang, LANG_META[lang].htmlLang, {
    descricao: (t.default as { description: string }).description,
    servicos: TIPOS_DE_SERVICO.map((s) => ({ nome: texto(t[`serv${s}`]), descricao: texto(t[`serv${s}Desc`]) })),
  });
};

const imagemCompleta = (src: string) => (!src ? IMAGEM : /^https?:/i.test(src) ? src : `${SITE_URL}${src.startsWith('/') ? '' : '/'}${src}`);

/** O que se lê no CRM (tabela site_paginas) para cada página: a /vender inteira; da /recrutamento, só o título e a descrição. */
const DO_CRM: Record<string, string> = {
  '/': 'id=eq.vender&select=conteudo,translations,updated_at',
  '/vender': 'id=eq.vender&select=conteudo,translations,updated_at',
  '/recrutamento': 'id=eq.recrutamento&select=titulo:conteudo->google->>titulo,descricao:conteudo->google->>descricao',
};

function paginaFixa(caminho: string, lang: Lang, doCrm: Row | null): Cabeca {
  const t = textosDe(caminho === '/' ? 'default' : ROTA_SEO[caminho], lang);
  const cabeca: Cabeca = {
    titulo: t.title,
    descricao: t.description,
    canonico: enderecoCanonico(caminho, lang),
    imagem: IMAGEM,
    tipo: 'website',
    alternativas: alternativas(caminho),
    dados: [empresaDe(lang)],
  };
  if (caminho === '/') cabeca.fotografia = '/fotos/HomePage-foto.webp';
  if (caminho === '/vender') {
    // o título, a descrição e a imagem editados no CRM (Site globalead.pt › Vender)
    const conteudo = ehObj(doCrm?.conteudo) ? doCrm!.conteudo : {};
    const doIngles = ehObj(doCrm?.translations?.en) ? doCrm!.translations!.en : {};
    const pt = ehObj(conteudo.partilha) ? conteudo.partilha : {};
    const en = ehObj(doIngles.partilha) ? (doIngles.partilha as Obj) : {};
    const p = lang === 'en' ? en : pt;
    if (texto(p.titulo)) cabeca.titulo = texto(p.titulo);
    if (texto(p.descricao)) cabeca.descricao = texto(p.descricao);
    cabeca.imagem = imagemCompleta(texto(en.imagem) || texto(pt.imagem) || '/fotos/vender-partilha.jpg');
    const abertura = ehObj(conteudo.abertura) ? conteudo.abertura : {};
    cabeca.fotografia = texto(abertura.foto) || undefined;
    if (lang === DEFAULT_LANG) cabeca.dados.push(dadosDoServicoVender(cabeca.titulo.split(' | ')[0], cabeca.descricao));
  }
  if (caminho === '/recrutamento') {
    // os do editor (Site globalead.pt › Recrutamento), que a página também mostra em /en
    if (texto(doCrm?.titulo)) cabeca.titulo = texto(doCrm!.titulo);
    if (texto(doCrm?.descricao)) cabeca.descricao = texto(doCrm!.descricao);
  }
  return cabeca;
}

function paginaDeDetalhe(tipo: 'artigo' | 'imovel', ref: string, linha: Row, lang: Lang): Cabeca {
  const campos = tipo === 'artigo' ? (['title', 'excerpt', 'content'] as const) : (['title', 'description'] as const);
  const emIngles = traduzida(linha, campos);
  const caminho = `/${tipo === 'artigo' ? 'blog' : 'imoveis'}/${encodeURIComponent(ref)}`;
  const canonico = `${SITE_URL}${lang !== DEFAULT_LANG && emIngles ? pathForLang(lang, caminho) : caminho}`;
  const titulo = texto(translatedField(linha, 'title', lang));
  const resumo = translatedField(linha, tipo === 'artigo' ? 'excerpt' : 'description', lang);
  const linguaDoTexto = lang !== DEFAULT_LANG && emIngles ? lang : DEFAULT_LANG;
  const descricao = tipo === 'artigo' ? descricaoSeo(resumo) : descricaoDoImovel(resumo, linha as ImovelSeo, linguaDoTexto);
  const foto = tipo === 'artigo' ? texto(linha.image) : texto(getPropertyCover(linha));
  const geral = textosDe('default', lang);
  return {
    titulo: titulo ? (tipo === 'artigo' ? tituloSeo(titulo) : tituloDoImovel(titulo, linha as ImovelSeo, linguaDoTexto)) : geral.title,
    descricao: descricao || geral.description,
    canonico,
    imagem: imagemCompleta(foto),
    tipo: tipo === 'artigo' ? 'article' : 'website',
    alternativas: emIngles ? alternativas(caminho) : [],
    dados: [
      empresaDe(lang),
      ...(tipo === 'artigo'
        ? [dadosDoArtigo({
            titulo, descricao, imagem: foto ? imagemCompleta(foto) : undefined, data: texto(linha.date) || undefined, url: canonico,
            htmlLang: LANG_META[linguaDoTexto].htmlLang,
          })]
        : []),
    ],
    fotografia: foto || undefined,
  };
}

function paginaQueNaoExiste(caminho: string, lang: Lang): Cabeca {
  const t = lang === 'en' ? naoEncontradaEn : naoEncontradaPt;
  return {
    titulo: `${t.titulo} | Globalead Portugal`, descricao: t.texto, canonico: `${SITE_URL}${pathForLang(lang, caminho)}`,
    imagem: IMAGEM, tipo: 'website', alternativas: [], semGoogle: true, dados: [],
  };
}

// ---------- o HTML ----------

const escapar = (t: string) =>
  t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** JSON dentro de um <script>: sem «<», nada do texto consegue fechar a etiqueta */
const jsonSeguro = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c');

/**
 * As etiquetas levam data-rh="true": o react-helmet (SEOHead) reconhece-as e fica com elas ou troca-as, sem as repetir.
 */
function etiquetas(c: Cabeca, lang: Lang): string {
  const robots = c.semGoogle ? 'noindex, nofollow' : 'index, follow';
  const outroServidor = /^https:\/\/[^/?#]+/i.exec(c.fotografia || '')?.[0];
  const meta = (k: string, v: string, a: 'name' | 'property' = 'name') => `<meta ${a}="${k}" content="${escapar(v)}" data-rh="true" />`;
  return [
    c.semGoogle ? '' : `<link rel="canonical" href="${escapar(c.canonico)}" data-rh="true" />`,
    ...c.alternativas.map((a) => `<link rel="alternate" hreflang="${LANG_META[a.lang].htmlLang}" href="${escapar(a.url)}" data-rh="true" />`),
    ...c.alternativas.filter((a) => a.lang === DEFAULT_LANG)
      .map((a) => `<link rel="alternate" hreflang="x-default" href="${escapar(a.url)}" data-rh="true" />`),
    meta('description', c.descricao),
    meta('robots', robots),
    meta('googlebot', robots),
    meta('og:type', c.tipo, 'property'),
    meta('og:title', c.titulo, 'property'),
    meta('og:description', c.descricao, 'property'),
    meta('og:image', c.imagem, 'property'),
    meta('og:url', c.canonico, 'property'),
    meta('og:site_name', 'Globalead Portugal', 'property'),
    meta('og:locale', LANG_META[lang].ogLocale, 'property'),
    meta('twitter:card', 'summary_large_image'),
    meta('twitter:title', c.titulo),
    meta('twitter:description', c.descricao),
    meta('twitter:image', c.imagem),
    ...c.dados.map((d) => `<script type="application/ld+json" data-rh="true">${jsonSeguro(d)}</script>`),
    // a ligação ao servidor das fotografias abre já; a fotografia do topo é pedida pelo main.tsx, logo a seguir ao programa
    // (pedida aqui, disputava a ligação com ele e o primeiro texto aparecia mais tarde no telemóvel)
    outroServidor ? `<link rel="preconnect" href="${escapar(outroServidor)}" />` : '',
  ].filter(Boolean).map((l) => `    ${l}`).join('\n');
}

function montar(casca: string, c: Cabeca, lang: Lang, pacote: Obj | null): string {
  // as trocas usam funções: um «$» num título não pode ser lido como um comando de substituição
  let html = casca
    .replace(/<html lang="[^"]*"/, () => `<html lang="${LANG_META[lang].htmlLang}"`)
    .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${escapar(c.titulo)}</title>`)
    .replace('</head>', () => `${etiquetas(c, lang)}\n  </head>`);
  if (pacote) {
    html = html.replace('<div id="root"></div>', (raiz) => `${raiz}\n    <script type="application/json" id="globalead-dados">${jsonSeguro(pacote)}</script>`);
  }
  return html;
}

// ---------- o pedido ----------

const semEscape = (p: string) => {
  try {
    return decodeURIComponent(p);
  } catch {
    return p;
  }
};

/** /blog/:ref e /imoveis/:ref (menos /imoveis/lista, que é uma página) */
function detalhe(caminho: string): { tipo: 'artigo' | 'imovel'; ref: string } | null {
  const m = /^\/(blog|imoveis)\/([^/]+)$/.exec(caminho);
  return m && !PAGINAS_FIXAS.includes(caminho) ? { tipo: m[1] === 'blog' ? 'artigo' : 'imovel', ref: semEscape(m[2]) } : null;
}

/** O index.html da versão publicada, pedido sem os cabeçalhos do visitante (um «304» viria sem texto). */
async function casca(env: AmbientePaginas, origem: string): Promise<string | null> {
  const r = await env.ASSETS.fetch(new Request(`${origem}/`));
  if (!r.ok) return null;
  const html = await r.text();
  return html.includes('<div id="root"></div>') && html.includes('</head>') ? html : null;
}

/** O artigo ou o imóvel: a linha, «nao» quando a base de dados respondeu que não existe, ou null quando não respondeu. */
async function lerDetalhe(env: Env, tipo: 'artigo' | 'imovel', ref: string, lang: Lang): Promise<Row | 'nao' | null> {
  const por = `ref=eq.${encodeURIComponent(ref)}&limit=1`;
  if (tipo === 'imovel') {
    const linhas = await ler(env, `properties?${por}&is_published=eq.true&select=*`, ESPERA_CONTEUDO);
    return linhas && (linhas[0] || 'nao');
  }
  const pedidoTexto = ler(env, `blog_posts?${por}&select=content${lang === 'en' ? ',tr_en_content:translations->en->>content' : ''}`, ESPERA_CONTEUDO, MAXIMO_TEXTO);
  const linhas = await ler(env, `blog_posts?${por}&select=id,ref,title,excerpt,category,date,author,image,read_time,created_at,tr_en_title:translations->en->>title,tr_en_excerpt:translations->en->>excerpt`, ESPERA_CONTEUDO);
  if (!linhas) return null;
  const conteudo = linhas[0] ? await Promise.race([pedidoTexto, new Promise<null>((ok) => setTimeout(() => ok(null), ESPERA_TEXTO))]) : null;
  return linhas[0] ? comTraducoes({ ...linhas[0], ...(conteudo?.[0] || {}) }) : 'nao';
}

export async function paginaResponse(request: Request, env: AmbientePaginas): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') return env.ASSETS.fetch(request);

  const url = new URL(request.url);
  const lang = getLangFromPathname(url.pathname);
  let caminho = normalizarCaminho(stripLangPrefix(url.pathname));
  if (['/home', '/index.html'].includes(caminho.toLowerCase())) caminho = '/';
  const fixa = PAGINAS_FIXAS.includes(caminho);
  const um = fixa ? null : detalhe(caminho);

  // «/contactos/», «/Vender», «/home» → o endereço certo, com tudo o que vier a seguir ao «?»
  const certo = pathForLang(lang, caminho);
  if ((fixa || um) && certo !== url.pathname) {
    return new Response(null, { status: 301, headers: { Location: `${url.origin}${certo}${url.search}` } });
  }

  // Não é uma página do site: pode ser um ficheiro (logótipo, manifest, …); se não for, a página não existe
  if (!fixa && !um) {
    const ficheiro = await env.ASSETS.fetch(request);
    if (ficheiro.status !== 200 || !(ficheiro.headers.get('content-type') || '').includes('text/html')) return ficheiro;
  }

  const [html, doCrm, linha] = await Promise.all([
    casca(env, url.origin),
    fixa && DO_CRM[caminho] ? ler(env, `site_paginas?${DO_CRM[caminho]}&limit=1`, ESPERA_VENDER) : null,
    um ? lerDetalhe(env, um.tipo, um.ref, lang) : null,
  ]);
  if (!html) return env.ASSETS.fetch(request);

  let cabeca: Cabeca;
  let dados: Obj | null = null;
  let estado = 200;
  if (fixa) {
    cabeca = paginaFixa(caminho, lang, doCrm?.[0] || null);
    if (doCrm?.[0] && caminho !== '/recrutamento') dados = { vender: doCrm[0] };
  } else if (um && linha && linha !== 'nao') {
    cabeca = paginaDeDetalhe(um.tipo, um.ref, linha, lang);
    dados = { [um.tipo]: linha, cabeca: { title: cabeca.titulo, description: cabeca.descricao } };
  } else if (um && !linha) {
    // a base de dados não respondeu: a página sai como antes e é o navegador que pede os dados
    const t = textosDe('default', lang);
    cabeca = {
      titulo: t.title, descricao: t.description, canonico: enderecoCanonico(caminho, lang), imagem: IMAGEM, tipo: 'website', alternativas: [],
      dados: [empresaDe(lang)],
    };
  } else {
    cabeca = paginaQueNaoExiste(caminho, lang);
    estado = 404;
  }

  if (cabeca.fotografia) dados = { ...dados, fotografia: cabeca.fotografia };
  const corpo = montar(html, cabeca, lang, dados && { caminho: semEscape(url.pathname), dados });
  return new Response(request.method === 'HEAD' ? null : corpo, {
    status: estado,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=0, must-revalidate' },
  });
}
