import { localDoImovel, semAcentos } from './locais';
import type { Imovel } from './imoveisLista';

/**
 * Onde cada imóvel aparece no mapa da listagem.
 *
 * O sítio vem do mapa que está na ficha do imóvel (o mesmo que a página do imóvel já mostra). Sem mapa na ficha, o imóvel fica no
 * centro da localidade, e o cartão do mapa diz isso mesmo. Sem uma coisa nem outra, não aparece no mapa (continua na lista).
 */
export type Ponto = { id: string; imovel: Imovel; lat: number; lon: number; /** no centro da localidade, por falta de mapa na ficha */ centro: string };

// centros das localidades: os concelhos dos distritos do Porto e de Braga e as freguesias que já apareceram sozinhas
const CENTROS: Record<string, [number, number]> = {
  amarante: [41.2715, -8.0825], baiao: [41.162, -8.035], felgueiras: [41.365, -8.198], gondomar: [41.144, -8.533], lousada: [41.278, -8.283],
  maia: [41.235, -8.62], 'marco de canaveses': [41.185, -8.149], matosinhos: [41.184, -8.689], 'pacos de ferreira': [41.277, -8.376],
  paredes: [41.206, -8.333], penafiel: [41.208, -8.283], porto: [41.15, -8.61], 'povoa de varzim': [41.383, -8.764],
  'santo tirso': [41.343, -8.477], trofa: [41.338, -8.56], valongo: [41.189, -8.498], 'vila do conde': [41.353, -8.744],
  'vila nova de gaia': [41.124, -8.612],
  amares: [41.631, -8.351], barcelos: [41.531, -8.618], braga: [41.55, -8.426], 'cabeceiras de basto': [41.514, -7.996],
  'celorico de basto': [41.389, -8.002], esposende: [41.532, -8.782], fafe: [41.451, -8.172], guimaraes: [41.443, -8.292],
  'povoa de lanhoso': [41.576, -8.27], 'terras de bouro': [41.719, -8.308], 'vieira do minho': [41.634, -8.143],
  'vila nova de famalicao': [41.408, -8.52], 'vila verde': [41.649, -8.436], vizela: [41.379, -8.309],
  'vila das aves': [41.37, -8.411], vilamoura: [37.079, -8.117]
};

/** As coordenadas que estão no mapa da ficha (o código de incorporação ou a ligação do Google Maps), só se forem de Portugal. */
export function coordenadasDoMapa(mapa: unknown): [number, number] | null {
  const m = String(mapa || '');
  const n = '(-?\\d{1,2}\\.\\d+)';
  const formas: [RegExp, boolean][] = [
    [new RegExp(`!3d${n}!4d${n}`), false], // o marcador
    [new RegExp(`!2d${n}!3d${n}`), true], // o centro do mapa (longitude primeiro)
    [new RegExp(`@${n},${n}`), false],
    [new RegExp(`[?&](?:q|ll|center|destination)=${n}(?:,|%2C)\\+?${n}`, 'i'), false]
  ];
  for (const [forma, trocado] of formas) {
    const r = forma.exec(m);
    if (!r) continue;
    const [a, b] = [Number(r[1]), Number(r[2])];
    const [lat, lon] = trocado ? [b, a] : [a, b];
    if (lat > 32 && lat < 42.3 && lon > -31.5 && lon < -6) return [lat, lon];
  }
  return null;
}

/** Os pontos do mapa e quantos imóveis ficaram de fora. Dois imóveis no mesmo centro ficam lado a lado, para se verem os dois. */
export function pontosDoMapa(imoveis: Imovel[]): { pontos: Ponto[]; semSitio: number } {
  const pontos: Ponto[] = [];
  const noCentro = new Map<string, number>();
  for (const imovel of imoveis) {
    const id = String(imovel.id);
    const exato = coordenadasDoMapa(imovel.map_url);
    if (exato) {
      pontos.push({ id, imovel, lat: exato[0], lon: exato[1], centro: '' });
      continue;
    }
    const { freguesia, concelho } = localDoImovel(imovel);
    const nome = [freguesia, concelho].find(x => x && CENTROS[semAcentos(x)]);
    if (!nome) continue;
    const [lat, lon] = CENTROS[semAcentos(nome)];
    const k = noCentro.get(nome) || 0;
    noCentro.set(nome, k + 1);
    const angulo = k * 2.4; // cada um noutra direção, a cerca de 500 m do anterior
    const raio = k ? 0.0045 : 0;
    pontos.push({ id, imovel, lat: lat + raio * Math.cos(angulo), lon: lon + (raio * Math.sin(angulo)) / 0.75, centro: nome });
  }
  return { pontos, semSitio: imoveis.length - pontos.length };
}

const REGIOES: [string, string[]][] = [
  ['norte', ['Porto', 'Braga', 'Viana do Castelo', 'Vila Real', 'Bragança']],
  ['centro', ['Aveiro', 'Viseu', 'Guarda', 'Coimbra', 'Castelo Branco', 'Leiria']],
  ['lisboa', ['Lisboa', 'Santarém', 'Setúbal']],
  ['alentejo', ['Évora', 'Beja', 'Portalegre']],
  ['algarve', ['Faro']]
];

/** Os pontos por região, da que tem mais imóveis para a que tem menos: o mapa abre na primeira. */
export function porRegiao(pontos: Ponto[]): { regiao: string; pontos: Ponto[] }[] {
  const grupos = new Map<string, Ponto[]>();
  for (const p of pontos) {
    const { distrito } = localDoImovel(p.imovel);
    const regiao = REGIOES.find(([, d]) => d.includes(distrito))?.[0] || 'outras';
    grupos.set(regiao, [...(grupos.get(regiao) || []), p]);
  }
  return [...grupos].map(([regiao, ps]) => ({ regiao, pontos: ps })).sort((a, b) => b.pontos.length - a.pontos.length);
}
