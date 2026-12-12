import { distritoComNome } from './locais';

/**
 * Os filtros dos imóveis que a barra de pesquisa da página inicial e a listagem (/imoveis/lista) partilham: as mesmas opções,
 * os mesmos intervalos e o mesmo endereço. O endereço guarda os filtros (pode copiar-se, partilhar-se e voltar atrás):
 * /imoveis/lista?distrito=Porto&quartos=2&preco_min=200000&preco_max=350000   (?tipo=… já existia)
 */
export const PRECO_MIN = 0;
export const PRECO_MAX = 5000000;
export const PRECO_PASSO = 10000;

/** As opções de quartos/tipologia; '4' quer dizer quatro ou mais. */
export const QUARTOS = ['1', '2', '3', '4'] as const;
export const rotuloQuartos = (q: string) => (q === '4' ? '4+' : q);

export type FiltrosImoveis = {
  /** texto livre: freguesia, concelho ou título */
  local: string;
  distrito: string;
  tipo: string;
  quartos: string;
  preco: [number, number];
};

export const SEM_FILTROS: FiltrosImoveis = { local: '', distrito: 'all', tipo: 'all', quartos: 'all', preco: [PRECO_MIN, PRECO_MAX] };

const CHAVES = ['local', 'distrito', 'tipo', 'quartos', 'preco_min', 'preco_max'] as const;

export function lerFiltros(q: URLSearchParams): FiltrosImoveis {
  const preco = (chave: string, omissao: number) => {
    const v = (q.get(chave) || '').trim();
    const n = v === '' ? NaN : Number(v);
    return Number.isFinite(n) ? Math.min(PRECO_MAX, Math.max(PRECO_MIN, n)) : omissao;
  };
  const a = preco('preco_min', PRECO_MIN), b = preco('preco_max', PRECO_MAX);
  const quartos = (q.get('quartos') || '').trim();
  return {
    local: (q.get('local') || '').trim(),
    distrito: distritoComNome(q.get('distrito')) || 'all',
    tipo: (q.get('tipo') || '').trim().toLowerCase() || 'all',
    quartos: (QUARTOS as readonly string[]).includes(quartos) ? quartos : 'all',
    preco: [Math.min(a, b), Math.max(a, b)]
  };
}

/** O endereço com estes filtros; o que não é filtro (por exemplo, a origem da visita) fica como estava. */
export function escreverFiltros(f: FiltrosImoveis, atual?: URLSearchParams): URLSearchParams {
  const q = new URLSearchParams(atual);
  const valores: Record<(typeof CHAVES)[number], string> = {
    local: f.local.trim(),
    distrito: f.distrito === 'all' ? '' : f.distrito,
    tipo: f.tipo === 'all' ? '' : f.tipo,
    quartos: f.quartos === 'all' ? '' : f.quartos,
    preco_min: f.preco[0] > PRECO_MIN ? String(f.preco[0]) : '',
    preco_max: f.preco[1] < PRECO_MAX ? String(f.preco[1]) : ''
  };
  for (const chave of CHAVES) {
    if (valores[chave]) q.set(chave, valores[chave]);
    else q.delete(chave);
  }
  return q;
}

export const enderecoDaListagem = (f: FiltrosImoveis) => {
  const q = escreverFiltros(f).toString();
  return `/imoveis/lista${q ? `?${q}` : ''}`;
};

/**
 * O imóvel tem esta tipologia? Num empreendimento conta qualquer das frações (T1, T2…). Sem quartos indicados (um terreno, uma
 * loja), o imóvel não é excluído, como já acontecia na listagem.
 */
export function temQuartos(imovel: { bedrooms?: unknown; property_types?: unknown }, quartos: string): boolean {
  if (quartos === 'all') return true;
  const cumpre = (n: number) => (quartos === '4' ? n >= 4 : n === Number(quartos));
  const fracoes = (Array.isArray(imovel.property_types) ? imovel.property_types : [])
    .map(f => Number(/T\s*(\d+)/i.exec(String(f?.name ?? ''))?.[1] ?? NaN))
    .filter(Number.isFinite);
  if (fracoes.length) return fracoes.some(cumpre);
  return !imovel.bedrooms || cumpre(Number(imovel.bedrooms));
}

export const formatarPreco = (valor: number) =>
  new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(valor);
