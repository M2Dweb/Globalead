import { DEFAULT_LANG, type Lang } from '../i18n/languages';
import { descricaoSeo, textoLimpo, tituloSeo } from './seoPaginas';

/**
 * Como cada imóvel aparece nos resultados do Google (28/12/2026, pedido do Carlos: «quero que a organização do google seja
 * feita de forma mais inteligente»). Nada disto se vê na página: são o <title> e a descrição, iguais no servidor
 * (server/pagina.ts) e no site (PropertyDetailPage).
 *
 * - Título: o do anúncio, mais o que lhe faltar e a ficha souber: a tipologia, se está à venda, a zona e o concelho.
 *   «Moradia c/ Piscina em Guimarães» → «Moradia T4 com Piscina à venda em Guimarães».
 * - Descrição: começa pelos factos (área, quartos, preço, ou se já está vendido) e segue com o texto do anúncio.
 * - Só entram dados da ficha: sem o dado, fica como o anúncio está escrito.
 *
 * `lang` é o idioma do texto que se mostra (um anúncio sem tradução aparece em português, também em /en).
 */
export type ImovelSeo = {
  type?: string | null;
  location?: string | null;
  availability_status?: string | null;
  bedrooms?: number | string | null;
  bathrooms?: number | string | null;
  area?: number | string | null;
  price?: number | string | null;
  property_types?: unknown;
};

/** Freguesias e o seu concelho, que é por onde muita gente pesquisa. Só entram nomes que não existem noutros concelhos. */
const CONCELHO_DE: Record<string, string> = {
  'Vila das Aves': 'Santo Tirso',
  'São Tomé de Negrelos': 'Santo Tirso',
  'Monte Córdova': 'Santo Tirso',
  'Água Longa': 'Santo Tirso',
  Bougado: 'Trofa',
  'São Martinho de Bougado': 'Trofa',
  'Santiago de Bougado': 'Trofa',
  Guidões: 'Trofa',
  'São Romão do Coronado': 'Trofa',
  'São Mamede do Coronado': 'Trofa',
};

/** «na Trofa», «no Porto»; as que não estão aqui levam «em» */
const NA = ['Trofa', 'Maia', 'Póvoa de Varzim', 'Póvoa de Lanhoso', 'Figueira da Foz', 'Guarda', 'Covilhã', 'Amadora', 'Nazaré', 'Foz do Douro'];
const NO = ['Porto', 'Algarve', 'Marco de Canaveses', 'Barreiro', 'Seixal', 'Montijo', 'Funchal', 'Gerês'];

const livre = (estado: unknown) => !estado || estado === 'disponivel';
const numero = (v: unknown) => Number(v) || 0;
const juntar = (l: string[], e: string) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} ${e} ${l[l.length - 1]}`);
const milhares = (n: number, separador: string) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, separador);
const euros = (n: number, en: boolean) => (en ? `€${milhares(n, ',')}` : `${milhares(n, ' ')} €`);

function lugar(zona: string, en: boolean): string {
  if (!zona) return '';
  const antes = en ? 'in' : NA.includes(zona) ? 'na' : NO.includes(zona) ? 'no' : 'em';
  return `${antes} ${zona}${CONCELHO_DE[zona] ? `, ${CONCELHO_DE[zona]}` : ''}`;
}

/** As tipologias de um empreendimento: as que ainda têm frações livres (ou todas, se já não houver nenhuma). */
function tipologias(p: ImovelSeo, en: boolean): string {
  const fracoes = (Array.isArray(p.property_types) ? p.property_types : []) as { name?: unknown; status?: unknown }[];
  const de = (l: typeof fracoes) =>
    [...new Set(l.map((f) => /^T(\d+)/i.exec(String(f?.name ?? '').trim())?.[1]).filter(Boolean).map(Number))].sort((a, b) => a - b);
  const livres = de(fracoes.filter((f) => livre(f?.status)));
  const t = livres.length ? livres : de(fracoes);
  if (!t.length) return '';
  const seguidas = t.length > 2 && t[t.length - 1] - t[0] === t.length - 1;
  if (en) return `${seguidas ? `${t[0]} to ${t[t.length - 1]}` : juntar(t.map(String), 'and')}-bedroom`;
  return seguidas ? `T${t[0]} a T${t[t.length - 1]}` : juntar(t.map((n) => `T${n}`), 'e');
}

export function tituloDoImovel(titulo: string, p: ImovelSeo, lang: Lang): string {
  const en = lang !== DEFAULT_LANG;
  let t = titulo.replace(/\s+/g, ' ').trim();
  if (!t) return '';
  const zona = String(p.location ?? '').trim();
  // um anúncio que já diga o negócio (venda, trespasse, arrendamento) fica com as suas palavras
  const venda = !livre(p.availability_status) || /\b(vend|trespass|arrend|alug|sale|sell|rent|lease)/i.test(t)
    ? ''
    : p.type === 'trespasse' ? (en ? '' : ' para trespasse') : en ? ' for sale' : ' à venda';

  // «Vila Jardim: apartamentos T2 e T3 à venda em Vila das Aves, Santo Tirso»
  if (p.type === 'empreendimento') {
    const tipos = tipologias(p, en);
    if (tipos && zona && !/\bT\d/.test(t)) {
      const nome = en ? t.replace(/\s+Development$/i, '') : t.replace(/^Empreendimento\s+(?=\p{Lu})/u, '');
      const casas = /moradia|house|villa/i.test(t);
      const oque = en ? `${tipos} ${casas ? 'houses' : 'apartments'}` : `${casas ? 'moradias' : 'apartamentos'} ${tipos}`;
      return tituloSeo(`${nome}: ${oque}${venda} ${lugar(zona, en)}`);
    }
  }

  if (!en) {
    t = t.replace(/\bc\/\s*/i, 'com ');
    const quartos = numero(p.bedrooms);
    if (quartos && (p.type === 'apartamento' || p.type === 'moradia') && !/\bT\d/i.test(t)) t = t.replace(/\b(apartamento|moradia)\b/i, (tipo) => `${tipo} T${quartos}`);
  }
  // onde o título já diz a zona («… em Vila das Aves»), «à venda» entra antes dela: primeiro procura-se a zona da ficha e,
  // se não estiver lá, o último «em/no/na» seguido de um nome («em banda» e «em construção» não são zonas)
  const antes = [...t.matchAll(en ? / in (?=\p{Lu})/gu : / (?:em|no|na|nos|nas) (?=\p{Lu})/gu)].map((m) => m.index ?? 0);
  const onde = antes.find((i) => zona && t.slice(i).replace(/^ \S+ /, '').startsWith(zona)) ?? antes[antes.length - 1];
  if (onde) {
    const concelho = CONCELHO_DE[zona];
    return tituloSeo(`${t.slice(0, onde)}${venda}${t.slice(onde)}${concelho && !t.includes(concelho) ? `, ${concelho}` : ''}`);
  }
  // «One-Bedroom Apartment, Lake Towers»: em inglês, «for sale» fica junto ao tipo de casa
  if (en && venda && t.includes(', ')) t = t.replace(', ', `${venda}, `);
  else t += venda;
  return tituloSeo(zona && !t.includes(zona) ? `${t} ${lugar(zona, en)}` : t);
}

export function descricaoDoImovel(descricao: string, p: ImovelSeo, lang: Lang): string {
  const en = lang !== DEFAULT_LANG;
  const preco = numero(p.price);
  const trespasse = p.type === 'trespasse';
  let factos = '';
  if (p.availability_status === 'vendido') {
    factos = trespasse ? (en ? 'Business already sold.' : 'Trespasse já concluído.') : en ? 'Already sold.' : 'Imóvel já vendido.';
  } else if (p.availability_status === 'reservado') {
    factos = en ? 'Currently reserved.' : 'Imóvel reservado.';
  } else if (livre(p.availability_status) && p.type === 'empreendimento') {
    const tipos = tipologias(p, en);
    if (tipos && preco) factos = en ? `${tipos} homes from ${euros(preco, en)}.` : `Tipologias ${tipos}, desde ${euros(preco, en)}.`;
  } else if (livre(p.availability_status)) {
    const [area, quartos, banhos] = [numero(p.area), numero(p.bedrooms), numero(p.bathrooms)];
    const l = trespasse || p.type === 'terreno' ? [] : [
      // numa moradia, a área da ficha pode ser a do terreno: só se diz nos apartamentos
      p.type === 'apartamento' && area ? `${milhares(area, en ? ',' : ' ')} m²` : '',
      quartos ? (en ? `${quartos} bedroom${quartos > 1 ? 's' : ''}` : `${quartos} quarto${quartos > 1 ? 's' : ''}`) : '',
      banhos ? (en ? `${banhos} bathroom${banhos > 1 ? 's' : ''}` : `${banhos} casa${banhos > 1 ? 's' : ''} de banho`) : '',
    ].filter(Boolean);
    const valor = preco ? (en ? `for ${euros(preco, en)}` : `por ${euros(preco, en)}`) : '';
    factos = l.length ? `${juntar(l, en ? 'and' : 'e')}${valor ? `, ${valor}` : ''}.` : preco ? `${en ? 'Price' : 'Preço'}: ${euros(preco, en)}.` : '';
  }
  return descricaoSeo([factos, textoLimpo(descricao)].filter(Boolean).join(' '));
}
