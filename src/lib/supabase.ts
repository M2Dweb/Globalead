import { createClient } from '@supabase/supabase-js';
import { R2_DEV_ORIGIN, withMediaOrigin } from './mediaHost';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

// As fotos gravadas na base de dados apontam para o r2.dev: troca-se pelo
// domínio próprio em todas as respostas, para não ter de mexer em cada página
// (ver lib/mediaHost.ts).
const fetchWithMediaOrigin: typeof fetch = async (input, init) => {
  const res = await fetch(input, init);
  if (!(res.headers.get('content-type') || '').includes('json') || res.status === 204 || res.status === 304) {
    return res;
  }
  const text = await res.text();
  const body = text.includes(R2_DEV_ORIGIN) ? withMediaOrigin(text) : text;
  return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
};

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  global: { fetch: fetchWithMediaOrigin }
});

export interface Property {
  id: string;
  ref: string;
  created_at: string;
  title: string;
  description: string;
  price: number;
  bedrooms: number;
  bathrooms: number;
  area: number;
  location: string;
  type: string;
  energy_class: string;
  year_built: number;
  features: string[];
  images: string[];
  state?: string;
  /** Estado de venda. Vendidos e reservados continuam no site, com etiqueta. */
  availability_status?: 'disponivel' | 'reservado' | 'vendido' | 'indisponivel';
  /** false = escondido do site público, mas continua no /admin. */
  is_published?: boolean;
}

export interface BlogPost {
  id: string;
  ref: string;
  created_at: string;
  title: string;
  content: string;
  excerpt: string;
  category: string;
  date: string;
  author: string;
  image: string;
  read_time: string;
}

// Função para gerar referência única
export const generateRef = (prefix: string = ''): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = prefix;
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

/** A base de dados respondeu que a linha não existe (em vez de ter falhado ou demorado). */
export const naoExiste = (erro: { code?: string } | null | undefined): boolean => erro?.code === 'PGRST116';

/**
 * Repete uma leitura que falhou (rede ou base de dados lenta), no máximo `vezes`. «Não existe» é uma resposta: não se repete.
 * 28/12: antes, uma falha de um instante mostrava «não encontrado» num artigo ou num imóvel que existe.
 */
export async function comRepeticao<T extends { error: { code?: string } | null }>(pedir: () => PromiseLike<T>, vezes = 3): Promise<T> {
  let r = await pedir();
  for (let i = 1; i < vezes && r.error && !naoExiste(r.error); i++) {
    await new Promise((ok) => setTimeout(ok, 700 * i));
    r = await pedir();
  }
  return r;
}

// Função para buscar por referência
// Nota: filtra por is_published para que um anúncio escondido também não
// possa ser aberto por URL direto — a página de detalhe mostra então
// "Imóvel não encontrado", como para uma referência inexistente.
export const getPropertyByRef = async (ref: string) => {
  const { data, error } = await supabase
    .from('properties')
    .select('*')
    .eq('ref', ref)
    .eq('is_published', true)
    .single();

  return { data, error };
};

export const getBlogPostByRef = async (ref: string) => {
  const { data, error } = await supabase
    .from('blog_posts')
    .select('*')
    .eq('ref', ref)
    .single();
  
  return { data, error };
};