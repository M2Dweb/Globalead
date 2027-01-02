import type { Lang } from '../i18n/languages';

/**
 * Os dados da Globalead Portugal para o Google (dados estruturados, Schema.org), num só sítio: usa-os o site (SEOHead) e o
 * servidor (server/pagina.ts). Têm de ser iguais aos que se veem no rodapé, na página Contactos e no Perfil da Empresa no
 * Google. (28/12/2026: antes só diziam «Portugal» como morada e apontavam para perfis que não são os da Globalead.)
 *
 * - O escritório é só um, na Trofa; os outros concelhos são zonas onde a Globalead também trabalha (areaServed).
 * - HORARIO: por preencher de propósito. O site diz 09:00–19:00 e o perfil do Google 08:30–19:00 (e sábado); entra aqui
 *   quando o Carlos confirmar qual é o certo.
 * - Não leva a classificação das avaliações: o Google não aceita que uma empresa publique a sua própria classificação.
 */
export const SITE_URL = 'https://globalead.pt';
export const ID_EMPRESA = `${SITE_URL}/#organization`;

export const EMPRESA = {
  nome: 'Globalead Portugal',
  // como muita gente a procura no Google
  nomeCurto: 'Globalead',
  telefone: '+351910647620',
  email: 'geral@globalead.pt',
  rua: 'Rua Dom Pedro V, 1070, Sala 1',
  codigoPostal: '4785-308',
  localidade: 'Trofa',
  nif: '519632583',
  // o ponto do mapa da página Contactos (OfficeLocation.tsx)
  latitude: 41.3351826,
  longitude: -8.562159,
  mapa: 'https://maps.google.com/?cid=18374502860305258894',
  // os mesmos do rodapé (Footer.tsx, REDES), sem o WhatsApp
  perfis: [
    'https://www.facebook.com/globalead.pt',
    'https://www.instagram.com/globalead.pt/',
    'https://www.tiktok.com/@globalead.pt',
    'https://www.youtube.com/channel/UCL2Dk6vnNF6HngFlc4enKDQ',
  ],
  // as zonas do Perfil da Empresa no Google, por concelho
  concelhos: ['Trofa', 'Santo Tirso', 'Vila Nova de Famalicão', 'Maia', 'Valongo', 'Gondomar', 'Porto', 'Guimarães'],
} as const;

/** dias e horas, por exemplo [{ dias: ['Monday', …], abre: '09:00', fecha: '19:00' }]; vazio = não se diz nada ao Google */
const HORARIO: { dias: string[]; abre: string; fecha: string }[] = [];

/** A Globalead como autora, editora ou prestadora do serviço (liga à empresa descrita em dadosDaEmpresa) */
const GLOBALEAD = { '@type': 'Organization', '@id': ID_EMPRESA, name: EMPRESA.nome, url: `${SITE_URL}/` } as const;

type Textos = {
  descricao: string;
  servicos: { nome: string; descricao: string }[];
};

/** A empresa e o site, iguais em todas as páginas de cada idioma. */
export function dadosDaEmpresa(lang: Lang, htmlLang: string, textos: Textos): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'RealEstateAgent',
        '@id': ID_EMPRESA,
        name: EMPRESA.nome,
        alternateName: EMPRESA.nomeCurto,
        url: `${SITE_URL}/`,
        logo: `${SITE_URL}/globalead-logo-background.png`,
        image: `${SITE_URL}/globalead-logo-background.png`,
        description: textos.descricao,
        telephone: EMPRESA.telefone,
        vatID: `PT${EMPRESA.nif}`,
        address: {
          '@type': 'PostalAddress',
          streetAddress: EMPRESA.rua,
          postalCode: EMPRESA.codigoPostal,
          addressLocality: EMPRESA.localidade,
          addressRegion: 'Porto',
          addressCountry: 'PT',
        },
        geo: { '@type': 'GeoCoordinates', latitude: EMPRESA.latitude, longitude: EMPRESA.longitude },
        hasMap: EMPRESA.mapa,
        ...(HORARIO.length
          ? {
              openingHoursSpecification: HORARIO.map((h) => ({
                '@type': 'OpeningHoursSpecification', dayOfWeek: h.dias, opens: h.abre, closes: h.fecha,
              })),
            }
          : {}),
        areaServed: [
          ...EMPRESA.concelhos.map((name) => ({ '@type': 'AdministrativeArea', name })),
          { '@type': 'Country', name: 'Portugal' },
        ],
        sameAs: [...EMPRESA.perfis],
        knowsLanguage: ['pt-PT', 'en'],
        makesOffer: textos.servicos.map((s) => ({
          '@type': 'Offer',
          itemOffered: { '@type': 'Service', name: s.nome, description: s.descricao },
        })),
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: lang === 'pt' ? `${SITE_URL}/` : `${SITE_URL}/${lang}`,
        name: EMPRESA.nome,
        alternateName: EMPRESA.nomeCurto,
        inLanguage: htmlLang,
        publisher: { '@id': ID_EMPRESA },
      },
    ],
  };
}

/** O serviço da página /vender: quem o presta (a Globalead, com escritório na Trofa) e onde. */
export function dadosDoServicoVender(nome: string, descricao: string): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${SITE_URL}/vender#servico`,
    name: nome,
    description: descricao,
    serviceType: 'Mediação imobiliária para proprietários',
    url: `${SITE_URL}/vender`,
    provider: GLOBALEAD,
    areaServed: [
      { '@type': 'AdministrativeArea', name: 'Trofa' },
      { '@type': 'AdministrativeArea', name: 'Santo Tirso' },
    ],
  };
}

type Artigo = { titulo: string; descricao: string; imagem?: string; data?: string; url: string; htmlLang: string };

/** Um artigo do blog: o título, a data, quem o publica e onde está no site (Blog › artigo). */
export function dadosDoArtigo(a: Artigo): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting',
        headline: a.titulo,
        description: a.descricao,
        ...(a.imagem ? { image: [a.imagem] } : {}),
        ...(a.data ? { datePublished: a.data } : {}),
        inLanguage: a.htmlLang,
        mainEntityOfPage: a.url,
        author: GLOBALEAD,
        publisher: GLOBALEAD,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Blog', item: a.url.replace(/\/blog\/.*$/, '/blog') },
          { '@type': 'ListItem', position: 2, name: a.titulo },
        ],
      },
    ],
  };
}
