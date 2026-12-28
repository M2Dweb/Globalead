import { distritoComNome } from './locais';

/**
 * Os filtros da listagem de imóveis (/imoveis/lista): as opções, os intervalos e o endereço. O endereço guarda os filtros (pode
 * copiar-se, partilhar-se e voltar atrás):
 * /imoveis/lista?distrito=Porto&quartos=2&preco_min=200000&preco_max=350000&ordem=price-asc   (?tipo=… já existia)
 */
export const PRECO_MIN = 0;
export const PRECO_MAX = 5000000; // o limite de cima quer dizer «sem máximo»
export const AREA_MIN = 0;
export const AREA_MAX = 2000; // idem

/** Os valores das listas «De» e «Até». */
export const PRECOS = [
  50000, 100000, 150000, 200000, 250000, 300000, 350000, 400000, 450000, 500000, 600000, 750000, 1000000, 1500000, 2000000, 3000000
];
export const AREAS = [50, 75, 100, 125, 150, 200, 250, 300, 500, 1000];

/** As opções de quartos/tipologia e de casas de banho; '4' quer dizer quatro ou mais. */
export const QUARTOS = ['1', '2', '3', '4'] as const;
export const rotuloQuartos = (q: string) => (q === '4' ? '4+' : q);

/** O estado do imóvel (valor guardado -> texto) e as classes energéticas. */
export const ESTADOS: [string, string][] = [
  ['novo', 'filtros.novo'],
  ['usado', 'filtros.usado'],
  ['em_construcao', 'filtros.emConstrucao'],
  ['para_remodelar', 'filtros.paraRemodelar']
];
export const CLASSES = ['A+', 'A', 'B', 'B-', 'C', 'D', 'E', 'F'];

/** A ordem da lista (a primeira é a de origem). */
export const ORDENS: [string, string][] = [
  ['newest', 'imovel.ordMaisRecentes'],
  ['price-asc', 'imovel.ordPrecoAsc'],
  ['price-desc', 'imovel.ordPrecoDesc'],
  ['area-asc', 'imovel.ordAreaAsc'],
  ['area-desc', 'imovel.ordAreaDesc']
];

export type FiltrosImoveis = {
  /** texto livre: freguesia, concelho, título ou referência */
  local: string;
  distrito: string;
  tipo: string;
  quartos: string;
  preco: [number, number];
  wc: string;
  area: [number, number];
  estado: string;
  classe: string;
  ordem: string;
};

export const SEM_FILTROS: FiltrosImoveis = {
  local: '', distrito: 'all', tipo: 'all', quartos: 'all', preco: [PRECO_MIN, PRECO_MAX],
  wc: 'all', area: [AREA_MIN, AREA_MAX], estado: 'all', classe: 'all', ordem: 'newest'
};

const CHAVES = [
  'local', 'distrito', 'tipo', 'quartos', 'preco_min', 'preco_max', 'wc', 'area_min', 'area_max', 'estado', 'classe', 'ordem'
] as const;

export function lerFiltros(q: URLSearchParams): FiltrosImoveis {
  const numero = (chave: string, omissao: number, max: number) => {
    const v = (q.get(chave) || '').trim();
    const n = v === '' ? NaN : Number(v);
    return Number.isFinite(n) ? Math.min(max, Math.max(0, n)) : omissao;
  };
  const intervalo = (chave: string, max: number): [number, number] => {
    const a = numero(`${chave}_min`, 0, max), b = numero(`${chave}_max`, max, max);
    return [Math.min(a, b), Math.max(a, b)];
  };
  const umDe = (chave: string, opcoes: readonly string[], omissao: string) => {
    const v = (q.get(chave) || '').trim().toLowerCase();
    return opcoes.find(o => o.toLowerCase() === v) || omissao;
  };
  return {
    local: (q.get('local') || '').trim(),
    distrito: distritoComNome(q.get('distrito')) || 'all',
    tipo: (q.get('tipo') || '').trim().toLowerCase() || 'all',
    quartos: umDe('quartos', QUARTOS, 'all'),
    preco: intervalo('preco', PRECO_MAX),
    wc: umDe('wc', QUARTOS, 'all'),
    area: intervalo('area', AREA_MAX),
    estado: umDe('estado', ESTADOS.map(e => e[0]), 'all'),
    classe: umDe('classe', CLASSES, 'all'),
    ordem: umDe('ordem', ORDENS.map(o => o[0]), 'newest')
  };
}

/** O endereço com estes filtros; o que não é filtro (por exemplo, a origem da visita) fica como estava. */
export function escreverFiltros(f: FiltrosImoveis, atual?: URLSearchParams): URLSearchParams {
  const q = new URLSearchParams(atual);
  const escolhido = (v: string) => (v === 'all' ? '' : v);
  const valores: Record<(typeof CHAVES)[number], string> = {
    local: f.local.trim(),
    distrito: escolhido(f.distrito),
    tipo: escolhido(f.tipo),
    quartos: escolhido(f.quartos),
    preco_min: f.preco[0] > PRECO_MIN ? String(f.preco[0]) : '',
    preco_max: f.preco[1] < PRECO_MAX ? String(f.preco[1]) : '',
    wc: escolhido(f.wc),
    area_min: f.area[0] > AREA_MIN ? String(f.area[0]) : '',
    area_max: f.area[1] < AREA_MAX ? String(f.area[1]) : '',
    estado: escolhido(f.estado),
    classe: escolhido(f.classe),
    ordem: f.ordem === 'newest' ? '' : f.ordem
  };
  for (const chave of CHAVES) {
    if (valores[chave]) q.set(chave, valores[chave]);
    else q.delete(chave);
  }
  return q;
}

/** Os quartos de uma fração («T2» → 2; uma loja → NaN). */
export const quartosDaFracao = (f: { name?: unknown } | null | undefined): number =>
  Number(/T\s*(\d+)/i.exec(String(f?.name ?? ''))?.[1] ?? NaN);

/** N quartos cumprem a escolha? ('4' quer dizer quatro ou mais) */
export const cumpreQuartos = (n: number, quartos: string) => (quartos === '4' ? n >= 4 : n === Number(quartos));

/**
 * O imóvel tem esta tipologia? Num empreendimento conta qualquer das frações por vender (T1, T2…). Sem quartos indicados (um
 * terreno, uma loja), o imóvel não é excluído, como já acontecia na listagem.
 */
export function temQuartos(imovel: { bedrooms?: unknown; property_types?: unknown }, quartos: string): boolean {
  if (quartos === 'all') return true;
  const fracoes = (Array.isArray(imovel.property_types) ? imovel.property_types : [])
    .filter(f => f?.status !== 'vendido')
    .map(quartosDaFracao)
    .filter(Number.isFinite);
  if (fracoes.length) return fracoes.some(n => cumpreQuartos(n, quartos));
  return !imovel.bedrooms || cumpreQuartos(Number(imovel.bedrooms), quartos);
}

export const formatarPreco = (valor: number) =>
  new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(valor);
