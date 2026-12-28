import React from 'react';
import { Helmet } from 'react-helmet-async';
import { useTranslation } from 'react-i18next';
import { DEFAULT_LANG, LANG_META, type Lang } from '../i18n/languages';
import { SITE_URL, dadosDaEmpresa } from '../lib/empresa';
import { canonicoDe } from '../lib/seoPaginas';

interface SEOHeadProps {
  title?: string;
  description?: string;
  keywords?: string;
  image?: string;
  url?: string;
  type?: string;
  noindex?: boolean;
  /** Idioma da página. Define o <html lang>, o og:locale e o inLanguage. */
  lang?: Lang;
  /** Endereços da mesma página nos outros idiomas, para as etiquetas hreflang. */
  alternates?: { lang: Lang; url: string }[];
  /** Dados estruturados só desta página (um artigo, o serviço da /vender…). */
  dados?: Record<string, unknown>[];
}

const SEOHead: React.FC<SEOHeadProps> = ({
  title: titleProp,
  description: descriptionProp,
  keywords: keywordsProp,
  image = '/globalead-logo-background.png',
  url = SITE_URL,
  type = 'website',
  noindex = false,
  lang = DEFAULT_LANG,
  alternates = [],
  dados = [],
}) => {
  const { t } = useTranslation();
  const meta = LANG_META[lang];

  const title = titleProp || t('seo.default.title');
  const description = descriptionProp || t('seo.default.description');
  const keywords = keywordsProp || t('seo.default.keywords');
  const absoluteImage = image.startsWith('http') ? image : `${SITE_URL}${image}`;

  // A empresa e o site: sempre iguais (lib/empresa.ts), para não haver duas versões nas páginas com dois SEOHead.
  const empresa = dadosDaEmpresa(lang, meta.htmlLang, {
    descricao: t('seo.default.description'),
    servicos: ['Mediacao', 'Credito', 'Seguros', 'Certificacao'].map((s) => ({ nome: t(`seo.serv${s}`), descricao: t(`seo.serv${s}Desc`) })),
  });
  // Páginas ainda sem tradução: o canonical do /en aponta para a versão portuguesa (ver seoPaginas.ts)
  const canonical = canonicoDe(url);

  return (
    <Helmet>
      <html lang={meta.htmlLang} />
      <title>{title}</title>
      {/* uma página fora do Google (noindex) não aponta para outra */}
      {!noindex && <link rel="canonical" href={canonical} />}

      {/* hreflang: diz ao Google que estas páginas são a mesma coisa noutro
          idioma, em vez de conteúdo duplicado. O x-default aponta para o
          português, que é a versão da raiz. */}
      {alternates.map((alt) => (
        <link key={alt.lang} rel="alternate" hrefLang={LANG_META[alt.lang].htmlLang} href={alt.url} />
      ))}
      {alternates
        .filter((alt) => alt.lang === DEFAULT_LANG)
        .map((alt) => (
          <link key="x-default" rel="alternate" hrefLang="x-default" href={alt.url} />
        ))}
      <meta name="description" content={description} />
      <meta name="keywords" content={keywords} />
      <meta name="robots" content={noindex ? 'noindex, nofollow' : 'index, follow'} />
      <meta name="googlebot" content={noindex ? 'noindex, nofollow' : 'index, follow'} />
      <meta name="author" content="Globalead Portugal" />

      {/* Open Graph */}
      <meta property="og:type" content={type} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={absoluteImage} />
      <meta property="og:image:alt" content={title} />
      <meta property="og:url" content={canonical} />
      <meta property="og:site_name" content="Globalead Portugal" />
      <meta property="og:locale" content={meta.ogLocale} />

      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={absoluteImage} />

      {/* Structured Data */}
      <script type="application/ld+json">{JSON.stringify(empresa)}</script>
      {dados.map((d, i) => (
        <script key={i} type="application/ld+json">{JSON.stringify(d)}</script>
      ))}
    </Helmet>
  );
};

export default SEOHead;
