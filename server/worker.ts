/**
 * Worker do site (Cloudflare). Corre nos caminhos de run_worker_first do
 * wrangler.jsonc — as páginas, o sitemap e a /api. Os ficheiros (assets, fotos,
 * vídeos) são servidos diretamente do dist/.
 *
 * - /api/newsletter-subscribe e /api/r2-list: as funções do site. Os
 *   endereços antigos da Netlify (/.netlify/functions/...) continuam a
 *   responder, para um separador aberto com o site antigo não falhar a
 *   subscrição da newsletter.
 * - /api/avaliacoes-google: as avaliações do Google da página /vender, lidas
 *   no servidor com a API oficial do Google (server/avaliacoes-google.ts).
 * - Crawlers sociais (WhatsApp, Facebook, LinkedIn, ...) recebem a página com
 *   as meta tags certas (server/og.ts).
 * - /sitemap.xml: as páginas, os imóveis e os artigos publicados neste momento
 *   (scripts/sitemap.mjs); sem resposta da base de dados, o ficheiro da build.
 * - Tudo o resto é uma página do site: sai com o título, a descrição e os dados
 *   já no HTML (server/pagina.ts, 28/12).
 */
import { ogResponse, type Env } from './og';
import { newsletterSubscribe } from './newsletter';
import { r2List, type R2Bucket } from './r2-list';
import { avaliacoesGoogle } from './avaliacoes-google';
import { paginaResponse } from './pagina';
import { gerarSitemap } from '../scripts/sitemap.mjs';

type WorkerEnv = Env & {
  ASSETS: { fetch: (request: Request) => Promise<Response> };
  R2?: R2Bucket;
};

/** O sitemap com o que está publicado agora; null se a base de dados não respondeu a tudo. */
async function sitemapAtual(env: WorkerEnv): Promise<Response | null> {
  const { xml, completo } = await gerarSitemap({
    url: env.VITE_SUPABASE_URL || env.SUPABASE_URL || '',
    chave: env.VITE_SUPABASE_ANON_KEY || env.SUPABASE_ANON_KEY || '',
    espera: 4000,
  });
  return completo
    ? new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } })
    : null;
}

export default {
  async fetch(request: Request, env: WorkerEnv, ctx?: { waitUntil(promessa: Promise<unknown>): void }): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    // A página Seguros saiu do site (07/12): o endereço antigo vai para a página inicial do mesmo idioma.
    if (pathname === '/seguros' || pathname === '/seguros/' || pathname === '/en/seguros' || pathname === '/en/seguros/') {
      return Response.redirect(`${url.origin}${pathname.startsWith('/en/') ? '/en' : '/'}`, 301);
    }

    if (pathname === '/api/newsletter-subscribe' || pathname === '/.netlify/functions/newsletter-subscribe') {
      return newsletterSubscribe(request, env);
    }
    if (pathname === '/api/r2-list' || pathname === '/.netlify/functions/r2-list') {
      return r2List(request, env);
    }
    if (pathname === '/api/avaliacoes-google') {
      return avaliacoesGoogle(request, env, ctx);
    }

    if (pathname === '/sitemap.xml') {
      return (await sitemapAtual(env).catch(() => null)) || env.ASSETS.fetch(request);
    }

    const social = await ogResponse(request, env);
    if (social) return social;

    try {
      return await paginaResponse(request, env);
    } catch (erro) {
      // nunca deixar o site em baixo por causa disto: sai o index.html de sempre
      console.error('[pagina] Erro a montar a página:', erro);
      return env.ASSETS.fetch(request);
    }
  },
};
