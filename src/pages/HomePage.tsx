import React, { useState, useEffect } from 'react';
import { Calendar } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { supabase } from '../lib/supabase';
import { useTranslatedRow, translationSelect, withTranslations } from '../lib/translations';
import AvaliacoesGoogle from '../components/AvaliacoesGoogle';
import ContentRenderer from '../components/ContentRenderer';
import ContextoMetodo from '../components/ContextoMetodo';
import FeaturedProperties2 from '../components/FeaturedProperties2';
import FeaturedEmpreendimentos from '../components/FeaturedEmpreendimentos';
import NewsletterBanner from '../components/NewsletterBanner';
import PesquisaImoveis from '../components/PesquisaImoveis';
import SeccaoEstudoMercado from '../components/SeccaoEstudoMercado';
import SeparadorDecisao from '../components/SeparadorDecisao';
import VenderForm from '../components/VenderForm';
import { ORIGEM_INICIO, useConteudoVender } from '../lib/paginaVender';
import { DEFAULT_LANG, dateLocaleFor, type Lang } from '../i18n/languages';

// Página inicial. Ordem aprovada pelo Carlos (documento de 08/12): topo com a barra de pesquisa · imóveis · empreendimentos ·
// newsletter · bloco de contexto · formulário do estudo de mercado · «Pedir o estudo de mercado não é decidir vender.» (12/12) ·
// avaliações · três últimas notícias · rodapé.
// O formulário e as avaliações são os componentes da página /vender, com os conteúdos do CRM (Site globalead.pt › Vender).
const MARGENS = 'mx-auto max-w-7xl px-4 sm:px-6 lg:px-8';
const NOTICIAS = 3;

const HomePage: React.FC = () => {
  const { t, i18n } = useTranslation();
  // Artigos no idioma da página, com recurso ao português.
  const tRow = useTranslatedRow();
  const dateLocale = dateLocaleFor(i18n.language as Lang);
  const [latestPosts, setLatestPosts] = useState<any[]>([]);
  const { c, versao, pronto, publicado } = useConteudoVender();
  // Em português, o título e o texto do formulário são os do CRM (os mesmos da página /vender)
  const emPortugues = (i18n.language || DEFAULT_LANG).slice(0, 2) === DEFAULT_LANG;
  // Noutro idioma, só se traduzem os rótulos da caixa: o que cada cliente escreveu fica tal como o escreveu
  const avaliacoes = emPortugues
    ? c.testemunhos
    : { ...c.testemunhos, ...(t('home.avaliacoes', { returnObjects: true }) as Partial<typeof c.testemunhos>) };

  useEffect(() => {
    const fetchLatestPosts = async () => {
      try {
        // Só os campos que a listagem mostra. `content` fica de fora de
        // propósito: com as imagens coladas no editor, esta consulta chegava a
        // trazer megabytes para uma página que nem sequer mostra o artigo.
        const CAMPOS = 'id, ref, title, excerpt, image, category, date, author, read_time';
        // As três publicadas mais recentes (os rascunhos não estão nesta tabela; uma data futura só aparece no seu dia).
        const hoje = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Lisbon' });
        const consulta = (select: string) =>
          supabase
            .from('blog_posts')
            .select(select)
            .lte('date', hoje)
            .order('date', { ascending: false })
            .order('created_at', { ascending: false })
            .limit(NOTICIAS);

        // Sem a coluna `translations` (migração por correr), repete sem ela.
        let { data, error } = await consulta(`${CAMPOS}, ${translationSelect(['title', 'excerpt'])}`);
        if (error) ({ data, error } = await consulta(CAMPOS));

        if (error) {
          console.error('Erro ao carregar posts:', error);
          setLatestPosts([]);
        } else {
          setLatestPosts(withTranslations(data as Record<string, unknown>[] | null));
        }
      } catch (error) {
        console.error('Erro ao carregar posts:', error);
        setLatestPosts([]);
      }
    };

    fetchLatestPosts();
  }, []);

  // Os nomes das categorias, como no blog (na base de dados estão sem acentos)
  const categoria = (valor: string) => {
    const chaves: Record<string, string> = { imobiliario: 'blog.imobiliario', financas: 'blog.financas', seguros: 'blog.seguros' };
    return chaves[valor] ? t(chaves[valor]) : valor.charAt(0).toUpperCase() + valor.slice(1);
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section: mais baixa do que o ecrã, para a barra de pesquisa se ver inteira ao abrir a página, por cima do aviso
          dos cookies (no telemóvel, com a letra um pouco mais pequena e o título em duas linhas) */}
      <section className="relative flex min-h-[calc(100svh-380px)] items-center overflow-hidden bg-gradient-to-br from-blue-900 to-[#79b2e9] pb-[84px] pt-[88px] text-white sm:min-h-[calc(100svh-200px)] sm:pb-28 sm:pt-28 lg:min-h-[calc(100vh-150px)] lg:py-20">
        <div className="absolute inset-0 bg-black opacity-40"></div>
        <video
          autoPlay
          muted
          loop
          playsInline
          className="absolute inset-0 w-full h-full object-cover opacity-30"
          poster="/fotos/HomePage-foto.webp"
        >
          <source src={`${import.meta.env.VITE_R2_PUBLIC_BASE_URL}/videos/Cidade_do_Porto_-_www.globalead.pt_1_kzfzqg.mp4`} type="video/mp4" />
        </video>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center relative z-10">
            <h1 className="mb-4 text-[32px] font-bold leading-[38px] sm:mb-6 sm:text-4xl md:text-6xl">
              {t('home.heroLinha1')}<br />{t('home.heroLinha2')}
            </h1>
            <p className="text-pretty text-lg sm:text-xl text-gray-100 max-w-4xl mx-auto">
{t('home.heroTexto')}
            </p>
          </div>
        </div>
      </section>

      {/* Pesquisa de imóveis, por cima do limite inferior do topo */}
      <div className="relative z-20 -mt-16 lg:-mt-12">
        <div className={MARGENS}>
          <PesquisaImoveis />
        </div>
      </div>

      {/* Featured Properties */}
      <FeaturedProperties2 />

      {/* Empreendimentos em destaque */}
      <FeaturedEmpreendimentos />

      {/* Newsletter */}
      <NewsletterBanner source="homepage" />

      {/* Bloco de contexto: como trabalhamos, imediatamente antes do formulário */}
      <ContextoMetodo className="pb-10 pt-20 md:pb-12 md:pt-24" />

      {/* Formulário do estudo de mercado e avaliações (à espera dos conteúdos do CRM, no máximo 3 s) */}
      {pronto && (
        <>
          <SeccaoEstudoMercado
            idTitulo="inicio-estudo"
            f={{
              titulo: emPortugues ? c.intermedio.titulo : t('home.estudo.titulo'),
              texto: emPortugues ? c.intermedio.texto : t('home.estudo.texto')
            }}
            espaco="py-10 md:py-12"
            formulario={
              <VenderForm textos={c.formulario} versao={versao} prefixo="ini" idFormulario="estudo-mercado" origem={ORIGEM_INICIO} disposicao="faixa" />
            }
          />

          {/* Pedir o estudo não é decidir vender (pedido do Carlos a 12/12), por baixo do formulário */}
          <SeparadorDecisao className="py-12 md:py-16 lg:py-20" />

          <section className="bg-white py-10 md:py-12" aria-labelledby="inicio-avaliacoes">
            <div className={MARGENS}>
              <h2 id="inicio-avaliacoes" className="text-center text-3xl font-bold text-gray-900 md:text-4xl">{t('home.avaliacoesTitulo')}</h2>
              <AvaliacoesGoogle textos={avaliacoes} escritoNoCrm={publicado} className="mt-10 md:mt-12" />
            </div>
          </section>
        </>
      )}

      {/* As três últimas notícias */}
      <section className="bg-white pb-20 pt-10 md:pt-12" aria-labelledby="inicio-noticias">
        <div className={MARGENS}>
          <h2 id="inicio-noticias" className="mb-10 text-center text-3xl font-bold text-gray-900 md:mb-12 md:text-4xl">
            {t('home.noticiasTitulo')}
          </h2>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-6 lg:gap-8">
            {latestPosts.map(post => (
              <Link
                key={post.id}
                to={`/blog/${post.ref || post.id}`}
                className="flex flex-col bg-white rounded-2xl shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300 group border border-gray-100"
              >
                <div className="relative overflow-hidden">
                  <img
                    src={post.image}
                    alt={tRow(post, 'title')}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute top-4 left-4 bg-[#0d2233] text-white px-3 py-1 rounded-full text-sm font-medium">
                    {categoria(post.category || '')}
                  </div>
                  <div className="absolute top-4 right-4 bg-black bg-opacity-50 text-white px-2 py-1 rounded text-sm">
                    {post.read_time}
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-6 md:p-5 lg:p-6">
                  <div className="flex flex-wrap items-center text-sm text-gray-500 mb-3">
                    <Calendar className="h-4 w-4 mr-1" />
                    <span>{new Date(post.date).toLocaleDateString(dateLocale)}</span>
                    <span className="mx-2 md:hidden xl:inline">•</span>
                    <span>{t('home.por', { autor: post.author })}</span>
                  </div>

                  <h3 className="text-xl md:text-lg lg:text-xl font-bold text-gray-900 mb-3 line-clamp-2 md:line-clamp-3 xl:line-clamp-2 group-hover:text-[#0d2233] transition-colors">
                    {tRow(post, 'title')}
                  </h3>

                  <div className="text-gray-600 text-sm mb-4 line-clamp-3">
                    <ContentRenderer content={tRow(post, 'excerpt')} className="line-clamp-3" />
                  </div>

                  <div className="mt-auto w-full bg-white text-[#0d2233] border border-[#0d2233] py-2 px-4 rounded-lg group-hover:bg-[#79b2e9] group-hover:text-white group-hover:border-[#79b2e9] transition-colors text-center">
                    {t('home.lerMais')}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
