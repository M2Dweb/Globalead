/**
 * Gera dist/sitemap.xml com as páginas estáticas + imóveis + artigos do blog, obtidos do Supabase no momento do build.
 *
 * Corre no fim do build: `tsc && vite build && node scripts/generate-sitemap.mjs`.
 * Se as credenciais do Supabase não estiverem disponíveis (ou houver erro de rede), gera na mesma um sitemap só com as
 * páginas estáticas — nunca falha o build.
 *
 * 28/12/2026: o sitemap que o Google lê passa a ser o do servidor, sempre atual (server/worker.ts); este ficheiro é a cópia
 * de reserva. A lista das páginas está em scripts/sitemap.mjs.
 */
import dotenv from 'dotenv';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { gerarSitemap } from './sitemap.mjs';

// Como o vite: o .env local primeiro e depois o .env.production (o único que
// existe na build da Cloudflare). O dotenv não substitui o que já está definido.
dotenv.config();
dotenv.config({ path: '.env.production' });

async function run() {
  const { xml, completo } = await gerarSitemap({
    url: process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '',
    chave: process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '',
  });
  const out = resolve('dist', 'sitemap.xml');
  writeFileSync(out, xml, 'utf8');
  const total = (xml.match(/<loc>/g) || []).length;
  console.log(`[sitemap] ${total} URLs escritas em ${out}${completo ? '' : ' (sem os imóveis ou os artigos: a base de dados não respondeu)'}`);
}

run().catch((err) => {
  // Nunca falhar o build por causa do sitemap.
  console.warn('[sitemap] Aviso: não foi possível gerar o sitemap dinâmico:', err?.message || err);
});
