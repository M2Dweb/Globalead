import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Clock, Search } from 'lucide-react';
import { motion, MotionConfig } from 'framer-motion';
import { aparecer } from '../lib/aparecer';
import { supabase } from '../lib/supabase';
import { dateLocaleFor } from '../i18n/languages';
import FaixaVenderImoveis from '../components/FaixaVenderImoveis';
import { useTranslatedRow, translationSelect, withTranslations } from '../lib/translations';

/*
 * Página /blog (16/12/2026, pedido do Carlos, com uma imagem de referência):
 * - topo compacto com a fotografia do blog coberta por um gradiente azul (como na página inicial e no formulário da
 *   /imoveis), o título «Informação para decidir melhor» e a pesquisa à direita;
 * - o artigo mais recente em destaque e «Artigos mais recentes» em duas colunas, com «Carregar mais artigos». Sem os botões das
 *   categorias nem a newsletter «Fique a par das novidades» (o Carlos pediu para os retirar, 16/12; a subscrição continua no
 *   rodapé); cada artigo continua com a etiqueta da categoria;
 * - a faixa «Está a pensar vender o seu imóvel?» (a mesma da /imoveis) por baixo da notícia em destaque, antes de «Artigos mais
 *   recentes» (pedido do Carlos, 16/12).
 * Sem artigos de exemplo: se a leitura falhar, aparece a mensagem de nenhum artigo (antes mostrava artigos inventados).
 */

type Artigo = {
  id: number | string;
  ref?: string;
  image?: string;
  category?: string;
  date?: string;
  read_time?: string;
  [campo: string]: unknown;
};

// categoria guardada no artigo -> texto da etiqueta
const CATEGORIAS: [string, string][] = [
  ['imobiliario', 'blog.imobiliario'],
  ['financas', 'blog.financas'],
  ['seguros', 'blog.seguros'],
  ['ce', 'blog.certificacao'],
];

// artigos por baixo do destaque, e os que «Carregar mais artigos» acrescenta de cada vez
const POR_VEZ = 6;

// fotografia do topo (a do blog, já no site; só decoração; no telemóvel mostra-se o lado direito, sem as letras do jornal) e os
// gradientes azuis (no computador, o mesmo da página inicial)
const FOTO_TOPO = '/fotos/BlogPage-foto.webp';
const GRADIENTE_COMPUTADOR =
  'linear-gradient(100deg, #1d2c4a 0%, rgba(29,44,74,0.95) 32%, rgba(27,60,104,0.74) 58%, rgba(24,74,130,0.56) 100%)';
const GRADIENTE_TELEMOVEL = 'linear-gradient(180deg, rgba(29,44,74,0.9) 0%, rgba(24,74,130,0.82) 100%)';

// o resumo pode trazer marcação do editor: na lista mostra-se só o texto (o DOMParser não corre código nem carrega imagens)
const textoSimples = (html: string) => {
  if (!html) return '';
  try {
    return new DOMParser().parseFromString(html, 'text/html').body.textContent?.replace(/\s+/g, ' ').trim() || '';
  } catch {
    return html;
  }
};

const BlogPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  // Artigos no idioma da página, com recurso ao português.
  const tRow = useTranslatedRow();
  const [pesquisa, setPesquisa] = useState('');
  const [artigos, setArtigos] = useState<Artigo[]>([]);
  const [aCarregar, setACarregar] = useState(true);
  const [quantos, setQuantos] = useState(POR_VEZ);

  useEffect(() => {
    let ativo = true;
    (async () => {
      try {
        // Só os campos que a listagem mostra. `content` fica de fora de propósito: com as imagens coladas no editor,
        // esta consulta chegava a trazer megabytes para uma página que nem sequer mostra o artigo.
        const CAMPOS = 'id, ref, title, excerpt, image, category, date, author, read_time';
        const consulta = (select: string) =>
          supabase.from('blog_posts').select(select).order('date', { ascending: false });

        // Sem a coluna `translations` (migração por correr), repete sem ela.
        let { data, error } = await consulta(`${CAMPOS}, ${translationSelect(['title', 'excerpt'])}`);
        if (error) ({ data, error } = await consulta(CAMPOS));
        if (error) console.error('Erro ao carregar artigos:', error);
        if (ativo) setArtigos(error ? [] : (withTranslations(data as Record<string, unknown>[] | null) as Artigo[]));
      } catch (erro) {
        console.error('Erro ao carregar artigos:', erro);
        if (ativo) setArtigos([]);
      } finally {
        if (ativo) setACarregar(false);
      }
    })();
    return () => {
      ativo = false;
    };
  }, []);

  // outra pesquisa: volta a mostrar só os primeiros
  useEffect(() => {
    setQuantos(POR_VEZ);
  }, [pesquisa]);

  const nomeCategoria = (id?: string) => {
    const c = CATEGORIAS.find(([chave]) => chave === id);
    return c ? t(c[1]) : '';
  };
  const titulo = (a: Artigo) => String(tRow(a, 'title') || '');
  const resumo = (a: Artigo) => textoSimples(String(tRow(a, 'excerpt') || ''));
  const endereco = (a: Artigo) => `/blog/${a.ref || a.id}`;

  const termo = pesquisa.trim().toLowerCase();
  const filtrados = artigos.filter(a => {
    if (!termo) return true;
    return titulo(a).toLowerCase().includes(termo) || resumo(a).toLowerCase().includes(termo);
  });
  const destaque = filtrados[0];
  const restantes = filtrados.slice(1);
  const visiveis = restantes.slice(0, quantos);

  const etiqueta = (a: Artigo) => {
    const nome = nomeCategoria(a.category);
    return nome ? (
      <span className="inline-block rounded-[5px] bg-[#2a78d4] px-2.5 py-[5px] text-[12px] font-semibold leading-none text-white">
        {nome}
      </span>
    ) : null;
  };

  const detalhes = (a: Artigo, classe: string) => (
    <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-[#697a86] ${classe}`}>
      {a.date && (
        <span className="inline-flex items-center gap-1.5">
          <Calendar className="h-4 w-4 flex-none" aria-hidden="true" />
          {new Date(a.date).toLocaleDateString(dateLocaleFor(i18n.language))}
        </span>
      )}
      {a.date && a.read_time && <span aria-hidden="true" className="h-3.5 w-px bg-[#d3dce2]" />}
      {a.read_time && (
        <span className="inline-flex items-center gap-1.5">
          <Clock className="h-4 w-4 flex-none" aria-hidden="true" />
          {t('blog.leitura', { tempo: a.read_time })}
        </span>
      )}
    </div>
  );

  // 22/12 (pedido do Carlos: «quero esse efeito em todas as paginas do site»): o artigo em destaque, o título «mais recentes», os
  // artigos e o botão aparecem ao deslizar, como na /credito (src/lib/aparecer.ts). O topo fica parado e a faixa «Está a pensar
  // vender o seu imóvel?» continua sem efeito (decisão do Carlos, 15/12).
  return (
    // o cabeçalho do site é branco nesta página (como na «Sobre nós»): tudo começa por baixo dele (72 px)
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen bg-white pt-[72px]">
      {/* Topo: fotografia do blog com o gradiente azul, título e pesquisa */}
      <section className="relative isolate overflow-hidden bg-[#1d2c4a] text-white" aria-labelledby="blog-titulo">
        <img
          src={FOTO_TOPO}
          alt=""
          aria-hidden="true"
          decoding="async"
          className="absolute inset-0 -z-20 h-full w-full object-cover object-[85%_50%] lg:object-center"
        />
        <span
          aria-hidden="true"
          className="absolute inset-0 -z-10 lg:hidden"
          style={{ backgroundImage: GRADIENTE_TELEMOVEL }}
        />
        <span
          aria-hidden="true"
          className="absolute inset-0 -z-10 hidden lg:block"
          style={{ backgroundImage: GRADIENTE_COMPUTADOR }}
        />
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,500px)] lg:items-center lg:gap-16 lg:px-8 lg:py-16">
          <div>
            <h1 id="blog-titulo" className="text-[32px] font-bold leading-[1.15] tracking-[-0.02em] md:text-[42px]">
              {t('blog.heroTitulo')}
            </h1>
            <p className="mt-4 max-w-[640px] text-[16px] leading-[1.6] text-white/80 md:text-[17px]">{t('blog.heroTexto')}</p>
          </div>
          <div role="search">
            <label htmlFor="blog-pesquisa" className="sr-only">
              {t('blog.pesquisar')}
            </label>
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#697a86]"
              />
              <input
                id="blog-pesquisa"
                type="search"
                value={pesquisa}
                onChange={e => setPesquisa(e.target.value)}
                placeholder={t('blog.pesquisar')}
                className="h-[56px] w-full rounded-[10px] border border-white/60 bg-white pl-12 pr-4 text-[16px] text-[#102535] placeholder-[#8b979e] shadow-[0_12px_32px_rgba(4,20,38,0.25)] focus:outline-none focus:ring-[3px] focus:ring-[#79b2e9]/70"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white pb-16 pt-12 md:pb-20 md:pt-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {aCarregar ? (
            <p className="min-h-screen py-10 text-center text-[#697a86]">{t('blog.aCarregarArtigos')}</p>
          ) : !destaque ? (
            <div className="py-6 text-center text-[#697a86]">
              <Search className="mx-auto mb-4 h-10 w-10" aria-hidden="true" />
              <p className="text-lg text-[#243b4c]">{t('blog.nenhumArtigo')}</p>
              <p className="mt-1 text-sm">{t('blog.ajustarFiltros')}</p>
            </div>
          ) : (
            /* Em destaque: o artigo mais recente (ou o primeiro da pesquisa) */
            <motion.article className="group grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center lg:gap-12" {...aparecer()}>
              <Link
                to={endereco(destaque)}
                tabIndex={-1}
                aria-hidden="true"
                className="block overflow-hidden rounded-[14px] bg-[#eef2f6] shadow-[0_10px_30px_rgba(13,34,51,0.12)]"
              >
                <img
                  src={destaque.image}
                  alt={titulo(destaque)}
                  decoding="async"
                  className="aspect-[16/10] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] lg:aspect-[16/9]"
                />
              </Link>
              <div>
                {etiqueta(destaque)}
                <h2 className="mt-4 text-[26px] font-bold leading-[1.2] tracking-[-0.01em] text-[#0d2233] md:text-[32px]">
                  <Link to={endereco(destaque)} className="transition-colors hover:text-[#1f5d99]">
                    {titulo(destaque)}
                  </Link>
                </h2>
                <p className="mt-4 line-clamp-3 text-[15px] leading-[1.7] text-[#4b5b67] md:text-[16px]">{resumo(destaque)}</p>
                <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                  {detalhes(destaque, 'text-[14px]')}
                  <Link
                    to={endereco(destaque)}
                    className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-[#1f5d99] transition-[gap] duration-200 hover:gap-2.5"
                  >
                    {t('blog.lerArtigo')}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </motion.article>
          )}

          {/* «Está a pensar vender o seu imóvel?» por baixo da notícia em destaque (pedido do Carlos, 16/12): a mesma faixa da /imoveis */}
          <div className="mt-12 md:mt-14">
            <FaixaVenderImoveis idTitulo="blog-faixa-vender" />
          </div>

          {/* Artigos mais recentes, em duas colunas no computador */}
          {visiveis.length > 0 && (
            <>
              <motion.h2 className="mt-12 text-[26px] font-bold tracking-[-0.01em] text-[#0d2233] md:mt-14 md:text-[32px]" {...aparecer()}>
                {t('blog.maisRecentes')}
              </motion.h2>
              <div className="mt-4 grid md:grid-cols-2 md:gap-x-10 lg:gap-x-12">
                {/* os artigos da mesma linha um a seguir ao outro; os que entram com «Carregar mais» aparecem da mesma forma */}
                {visiveis.map((a, i) => (
                  <motion.article
                    key={a.id}
                    {...aparecer((i % 2) * 0.12)}
                    className="group grid grid-cols-[112px_minmax(0,1fr)] items-start gap-4 border-t border-[#e3e8eb] py-6 first:border-t-0 sm:grid-cols-[168px_minmax(0,1fr)] md:[&:nth-child(2)]:border-t-0 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)] lg:gap-5"
                  >
                    <Link
                      to={endereco(a)}
                      tabIndex={-1}
                      aria-hidden="true"
                      className="block overflow-hidden rounded-[10px] bg-[#eef2f6]"
                    >
                      <img
                        src={a.image}
                        alt={titulo(a)}
                        loading="lazy"
                        decoding="async"
                        className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </Link>
                    <div className="min-w-0">
                      {etiqueta(a)}
                      <h3 className="mt-2 line-clamp-3 text-[16px] font-bold leading-[1.3] text-[#0d2233] lg:text-[18px]">
                        <Link to={endereco(a)} className="transition-colors hover:text-[#1f5d99]">
                          {titulo(a)}
                        </Link>
                      </h3>
                      <p className="mt-2 hidden text-[13px] leading-[1.6] text-[#5b6b77] sm:line-clamp-3">{resumo(a)}</p>
                      {detalhes(a, 'mt-3 text-[12.5px]')}
                    </div>
                  </motion.article>
                ))}
              </div>

              {restantes.length > quantos && (
                <motion.div className="mt-10 flex justify-center" {...aparecer()}>
                  <button
                    type="button"
                    onClick={() => setQuantos(q => q + POR_VEZ)}
                    className="min-h-[52px] min-w-[260px] rounded-[10px] bg-[#1f5d99] px-8 text-[15px] font-semibold text-white transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-[#184c7e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1f5d99]"
                  >
                    {t('blog.carregarMais')}
                  </button>
                </motion.div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
    </MotionConfig>
  );
};

export default BlogPage;
