import { AREA_MAX, cumpreQuartos, PRECO_MAX, quartosDaFracao, temQuartos, type FiltrosImoveis } from './filtrosImoveis';
import { localDoImovel, semAcentos } from './locais';
import type { TranslatableRow } from './translations';
import { getPropertyImages } from './propertyImages';

/** Um imóvel, como vem da tabela `properties` (só os campos que a listagem usa). */
export interface Imovel extends TranslatableRow {
  id: string | number;
  ref?: string | null;
  type?: string | null;
  location?: string | null;
  price?: unknown;
  area?: unknown;
  bedrooms?: unknown;
  bathrooms?: unknown;
  state?: string | null;
  energy_class?: string | null;
  availability_status?: string | null;
  created_at?: string | null;
  garage?: unknown;
  year_built?: unknown;
  video_url?: string | null;
  map_url?: string | null;
  property_types?: { name?: unknown; price?: unknown; status?: unknown; area?: unknown }[] | null;
}

export const vendido = (i: Imovel) => i.availability_status === 'vendido';

const porVender = (i: Imovel) => (Array.isArray(i.property_types) ? i.property_types : []).filter(f => f?.status !== 'vendido');

/** O preço do cartão: o mais baixo das frações por vender ou, sem frações com preço, o do imóvel (0 = sob consulta). */
export function precoDoImovel(i: Imovel): number {
  const precos = porVender(i).map(f => Number(f?.price)).filter(p => p > 0);
  return precos.length ? Math.min(...precos) : Number(i.price) || 0;
}

/** As tipologias das frações por vender de um empreendimento: [1, 3] = T1 a T3. */
export function tipologiasDoImovel(i: Imovel): [number, number] | null {
  const n = porVender(i).map(quartosDaFracao).filter(Number.isFinite);
  return n.length ? [Math.min(...n), Math.max(...n)] : null;
}

/** As áreas dos apartamentos por vender de um empreendimento: [55, 132] = 55 a 132 m². As lojas não contam. */
export function areasDoImovel(i: Imovel): [number, number] | null {
  const n = porVender(i).filter(f => Number.isFinite(quartosDaFracao(f))).map(f => Number(f?.area)).filter(a => a > 0);
  return n.length ? [Math.min(...n), Math.max(...n)] : null;
}

/** Publicado nos últimos 30 dias: leva a etiqueta «Novidade». */
const DIAS_NOVIDADE = 30;
export const novidade = (i: Imovel) => Date.now() - new Date(i.created_at || 0).getTime() < DIAS_NOVIDADE * 86400000;

export const emConstrucao = (i: Imovel) => semAcentos(i.state) === 'em_construcao';

/** «Vilamoura, Loulé»; «Trofa, Porto»; «Porto». Sem concelho conhecido, o que estiver escrito na localização. */
export function ondeFica(i: Imovel): string {
  const { freguesia, concelho, distrito } = localDoImovel(i);
  if (freguesia && concelho) return `${freguesia}, ${concelho}`;
  if (concelho) return distrito && distrito !== concelho ? `${concelho}, ${distrito}` : concelho;
  return String(i.location || '').trim();
}

/**
 * A linha por baixo do preço: até dois dados da ficha do imóvel. Primeiro o ano previsto (em construção), os lugares de garagem
 * ou, sem garagem, o ano de construção; depois a classe energética. Devolve as chaves dos textos (src/i18n/locales, «lista»).
 */
export function informacaoDoImovel(i: Imovel): [string, Record<string, unknown>][] {
  const linha: [string, Record<string, unknown>][] = [];
  const ano = Number(i.year_built) || 0;
  const garagem = semAcentos(i.garage);
  const lugares = Number(garagem) || 0;
  if (emConstrucao(i) && ano >= new Date().getFullYear()) linha.push(['lista.conclusao', { ano }]);
  else if (lugares) linha.push([lugares === 1 ? 'lista.garagemUm' : 'lista.garagem', { n: lugares }]);
  else if (garagem === 'sim') linha.push(['lista.comGaragem', {}]);
  else if (ano > 1800) linha.push(['lista.construcao', { ano }]);
  const classe = String(i.energy_class || '').trim();
  if (classe) linha.push(['lista.etiquetaClasse', { n: classe }]);
  return linha;
}

/**
 * O começo da descrição, sem formatação, para o imóvel em destaque. Um título solto no início (curto, sem ponto final) não conta:
 * «Apartamento T1 na Flower Tower Magnólia | Leça da Palmeira».
 * Com `ate`, continua pelas frases seguintes enquanto couberem inteiras nesse número de letras.
 */
export function resumoDoImovel(descricao: unknown, ate = 0): string {
  const blocos = String(descricao || '')
    .split(/<\/(?:p|div|li|h[1-6])>|<br\s*\/?>|\n+/i)
    .map(b => (new DOMParser().parseFromString(b, 'text/html').body.textContent || '').replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  const inicio = blocos.findIndex(b => b.length > 90 || /[.!?…]$/.test(b));
  if (inicio < 0) return '';
  let texto = blocos[inicio];
  for (const frase of blocos.slice(inicio + 1).flatMap(b => b.match(/[^.!?…]+[.!?…]+(?=\s|$)|\S.*$/g) || [])) {
    if (texto.length + frase.trim().length >= ate) break;
    texto += ` ${frase.trim()}`;
  }
  return texto;
}

const soLetrasENumeros = (v: unknown) => semAcentos(v).replace(/[^a-z0-9]/g, '');

/** Os empreendimentos têm uma parte só deles na página, antes das casas vendidas (28/12, pedido do Carlos). */
export const ehEmpreendimento = (i: Imovel) => semAcentos(i.type) === 'empreendimento';
/** Uma casa: nem um terreno, nem uma loja ou um restaurante. */
export const ehCasa = (i: Imovel) => ['apartamento', 'moradia', 'quinta'].includes(semAcentos(i.type));

/** O empreendimento em destaque na lista (escolha do Carlos, 28/12). Se deixar de estar à venda no site, fica o mais recente. */
const EMPREENDIMENTO_EM_DESTAQUE = 'Vila-Jardim';
/** A capa dele nesta lista: fotografia real da obra, enviada pelo Carlos. Uma «Foto de Capa» posta no CRM passa à frente. */
const CAPA_DO_DESTAQUE = '/fotos/vila-jardim-obra.webp';
export const fotosDoCartao = (i: Imovel): string[] => {
  const fotos = getPropertyImages(i);
  return i.ref === EMPREENDIMENTO_EM_DESTAQUE && !String(i.cover_image || '').trim() ? [CAPA_DO_DESTAQUE, ...fotos] : fotos;
};
export const comDestaquePrimeiro = (lista: Imovel[]): Imovel[] => {
  const i = lista.findIndex(x => x.ref === EMPREENDIMENTO_EM_DESTAQUE);
  return i > 0 ? [lista[i], ...lista.slice(0, i), ...lista.slice(i + 1)] : lista;
};

/**
 * Os imóveis que cumprem os filtros. A pesquisa procura no título, na localização, no concelho, na freguesia e na referência
 * (GL-016), com ou sem acentos. Muitos imóveis só têm o concelho na localização e a freguesia na descrição: sem nenhum
 * resultado, procura também aí.
 */
export function filtrarImoveis(
  todos: Imovel[],
  f: FiltrosImoveis,
  texto: { titulo: (i: Imovel) => unknown; descricao: (i: Imovel) => unknown }
): Imovel[] {
  const termo = semAcentos(f.local);
  const termoRef = soLetrasENumeros(f.local);
  const naFicha = (i: Imovel) => {
    const { concelho, freguesia } = localDoImovel(i);
    return (
      [texto.titulo(i), i.location, concelho, freguesia].some(v => semAcentos(v).includes(termo)) ||
      (termoRef.length > 2 && soLetrasENumeros(i.ref).includes(termoRef))
    );
  };
  const naDescricao = (i: Imovel) => semAcentos(texto.descricao(i)).includes(termo);
  const noTexto = !termo ? () => true : todos.some(naFicha) ? naFicha : naDescricao;

  // sem valor no imóvel, não é excluído; o limite de cima quer dizer «sem máximo»
  const dentro = (valor: number, [min, max]: [number, number], limite: number) =>
    !valor || (valor >= min && (max >= limite || valor <= max));
  // num empreendimento contam os preços das frações por vender com a tipologia escolhida: com «T3 até 250 000 €», um prédio com
  // T1 a 248 000 € e T3 a partir de 336 000 € não aparece
  const noPreco = (i: Imovel) => {
    const precos = porVender(i)
      .filter(x => f.quartos === 'all' || cumpreQuartos(quartosDaFracao(x), f.quartos))
      .map(x => Number(x?.price))
      .filter(p => p > 0);
    return precos.length ? precos.some(p => dentro(p, f.preco, PRECO_MAX)) : dentro(Number(i.price) || 0, f.preco, PRECO_MAX);
  };
  const wc = (n: number) => f.wc === 'all' || !n || (f.wc === '4' ? n >= 4 : n === Number(f.wc));

  return todos.filter(
    i =>
      noTexto(i) &&
      (f.tipo === 'all' || semAcentos(i.type) === f.tipo) &&
      (f.distrito === 'all' || localDoImovel(i).distrito === f.distrito) &&
      temQuartos(i, f.quartos) &&
      noPreco(i) &&
      dentro(Number(i.area) || 0, f.area, AREA_MAX) &&
      wc(Number(i.bathrooms) || 0) &&
      (f.estado === 'all' || semAcentos(i.state) === f.estado) &&
      (f.classe === 'all' || semAcentos(i.energy_class) === f.classe.toLowerCase())
  );
}

/** Pela ordem escolhida. Sem preço ou sem área, o imóvel fica no fim. */
export function ordenarImoveis(imoveis: Imovel[], ordem: string): Imovel[] {
  const data = (i: Imovel) => new Date(i.created_at || 0).getTime();
  const [campo, sentido] = ordem.split('-');
  const valor = (i: Imovel) => (campo === 'price' ? precoDoImovel(i) : Number(i.area) || 0);
  return [...imoveis].sort((a, b) => {
    if (ordem === 'newest') return data(b) - data(a);
    const x = valor(a), y = valor(b);
    if (!x || !y) return (x ? 0 : 1) - (y ? 0 : 1) || data(b) - data(a);
    return (sentido === 'desc' ? y - x : x - y) || data(b) - data(a);
  });
}
