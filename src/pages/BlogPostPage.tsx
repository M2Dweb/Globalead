import { useTranslation } from 'react-i18next';
import { dateLocaleFor } from '../i18n/languages';
import React, { useState, useEffect } from 'react';
import { Calendar } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { motion, MotionConfig } from 'framer-motion';
import { aparecer, aparecerAlto } from '../lib/aparecer';
import { supabase, comRepeticao, getBlogPostByRef, naoExiste } from '../lib/supabase';
import { dadosIniciais } from '../lib/dadosIniciais';
import { SITE_URL, dadosDoArtigo } from '../lib/empresa';
import { alternativas, descricaoSeo, tituloSeo } from '../lib/seoPaginas';
import ContentRenderer from '../components/ContentRenderer';
import NewsletterBanner from '../components/NewsletterBanner';
import { useTranslatedRow, hasTranslation, translationSelect, withTranslations, TRANSLATABLE_FIELDS } from '../lib/translations';
import { DEFAULT_LANG, LANG_META, pathForLang, type Lang } from '../i18n/languages';
import SEOHead from '../components/SEOHead';

// «Outras notícias»: só o que os cartões mostram. Antes vinha também o texto inteiro de cada uma (alguns têm megabytes, por
// causa das fotografias coladas no texto) e o artigo ficava à espera.
const CAMPOS_CARTAO = `id, ref, title, excerpt, image, category, read_time, ${translationSelect(['title', 'excerpt'])}`;

// Cada artigo tem um só H1: o título do topo, a não ser que o texto já traga o seu (três artigos). O aspeto não muda.
const temH1 = (html: string) => /<h1[\s>]/i.test(html);

const categories = [
  { id: 'imobiliario', name: 'Imobiliário' },
  { id: 'financas', name: 'Finanças' },
  { id: 'seguros', name: 'Seguros' },
  { id: 'ce', name: 'Certificação energetica'},
  //{ id: 'energia', name: 'Energia' },
  //{ id: 'telecom', name: 'Telecomunicações' },
  //{ id: 'alarmes', name: 'Alarmes' },
];

const BlogPostPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  // Artigo no idioma da página, com recurso ao português.
  const tRow = useTranslatedRow();
  const { ref } = useParams<{ ref: string }>();
  // 28/12: quem entra diretamente num artigo já o recebe no HTML (server/pagina.ts); o Google deixou de poder encontrar a
  // página em «A carregar…» quando a base de dados demora
  const doServidor = () => {
    const a = dadosIniciais<any>('artigo');
    return a && a.ref === ref ? a : null;
  };
  const [post, setPost] = useState<any>(doServidor);
  const [otherPosts, setOtherPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(() => !doServidor());
  const [semArtigo, setSemArtigo] = useState(false);

  useEffect(() => {
    let ativo = true;
    // o texto só falta no HTML quando é enorme (fotografias coladas): nesse caso, pede-se aqui
    if (!doServidor()?.content) {
      comRepeticao(() => getBlogPostByRef(ref || '')).then(
        ({ data, error }) => {
          if (!ativo) return;
          if (error) console.error(error);
          setPost((atual: any) => data || (atual?.ref === ref ? atual : null));
          setSemArtigo(naoExiste(error));
          setLoading(false);
        },
        () => ativo && setLoading(false)
      );
    }
    // as outras notícias vêm à parte: não atrasam o artigo
    supabase
      .from('blog_posts')
      .select(CAMPOS_CARTAO)
      .neq('ref', ref)
      .order('date', { ascending: false })
      .limit(5)
      .then(({ data }) => { if (ativo) setOtherPosts(withTranslations(data as unknown as Record<string, unknown>[] | null)); });
    return () => { ativo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref]);

  // a espera ocupa o ecrã inteiro, para o rodapé não aparecer primeiro e saltar depois
  if (loading) return <p className="min-h-screen text-center py-20">{t('comum.aCarregar')}</p>;
  if (!post) {
    return (
      <>
        {/* só quando o artigo não existe mesmo: uma falha da base de dados não tira a página do Google */}
        {semArtigo && <SEOHead title={`${t('naoEncontrada.titulo')} | Globalead Portugal`} noindex lang={i18n.language as Lang} />}
        <p className="text-center py-20">{t('blog.artigoNaoEncontrado')}</p>
      </>
    );
  }

  const postTitle: string = tRow(post, 'title') || '';
  const postExcerpt: string = tRow(post, 'excerpt') || '';

  // Artigo sem tradução: /en mostra o texto português, por isso o canonical
  // aponta para a versão portuguesa em vez de criar um duplicado.
  const caminhoPt = `/blog/${encodeURIComponent(ref || '')}`;
  const emIngles = hasTranslation(post, 'en', TRANSLATABLE_FIELDS.blog_posts);
  const lingua = i18n.language as Lang;
  const traduzido = lingua !== DEFAULT_LANG && emIngles;
  const canonicalUrl = `${SITE_URL}${traduzido ? pathForLang(lingua, caminhoPt) : caminhoPt}`;
  const descricao = descricaoSeo(postExcerpt);
  const imagem = post.image?.startsWith('http') ? post.image : `${SITE_URL}${post.image}`;
  const postContent: string = tRow(post, 'content') || '';
  const TituloDoTopo = temH1(postContent) ? 'div' : 'h1';

  // 22/12 (pedido do Carlos: «quero esse efeito em todas as paginas do site»): o artigo, as outras notícias e o botão aparecem ao
  // deslizar, como na /credito (src/lib/aparecer.ts); a fotografia do topo fica parada. O artigo usa a variante para blocos altos
  // (começa assim que entra no ecrã: um artigo comprido nunca chegaria a ter um quinto à vista).
  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen bg-white">
      <SEOHead
        title={tituloSeo(postTitle)}
        description={descricao || undefined}
        image={imagem}
        url={canonicalUrl}
        type="article"
        lang={lingua}
        alternates={emIngles ? alternativas(caminhoPt) : []}
        dados={[dadosDoArtigo({
          titulo: postTitle, descricao, imagem, data: post.date || undefined, url: canonicalUrl,
          htmlLang: LANG_META[traduzido ? lingua : DEFAULT_LANG].htmlLang,
        })]}
      />
      {/* Banner */}
      <section
        className="relative h-72 flex items-center justify-center text-white"
        style={{
          backgroundImage: `url(${post.image})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="absolute inset-0 bg-black opacity-50"></div>
        {/* 28/12: o título é o H1 da página (era sempre um <div>, e quase nenhum artigo tinha um H1 no texto) */}
        <TituloDoTopo className="text-3xl mt-10 font-bold relative z-10 text-center px-4 text-white">{postTitle}</TituloDoTopo>
      </section>

      {/* Conteúdo + Sidebar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* Artigo */}
        <motion.article className="lg:col-span-2 space-y-6" {...aparecerAlto()}>
          <div className="flex items-center text-sm text-gray-500 space-x-4">
            <span><Calendar className="inline mr-1" /> {new Date(post.date).toLocaleDateString(dateLocaleFor(i18n.language))}</span>
            <span>•</span>
            <span>{t('home.por', { autor: post.author })}</span>
          </div>

          {postContent
            ? <ContentRenderer content={postContent} className="prose-headings:text-gray-900 prose-p:text-gray-700" />
            : <p className="text-gray-500">{t('comum.aCarregar')}</p>}
        </motion.article>

        {/* Sidebar com outras notícias */}
        <aside className="space-y-6">
          <motion.h3 className="text-lg font-semibold mb-4" {...aparecer()}>{t('blog.outrasNoticias')}</motion.h3>
          <div className="grid grid-cols-1 gap-6">
            {otherPosts.map((op, i) => (
              <motion.div key={op.id} {...aparecer(Math.min(i, 2) * 0.1)}>
              <Link
                to={`/blog/${op.ref || op.id}`}
                className="group block bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden hover:shadow-lg transition-shadow duration-300"
              >
                <div className="relative h-32">
                  <img
                    src={op.image}
                    alt={tRow(op, 'title')}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute top-2 left-2 bg-[#79b2e9] text-white px-2 py-0.5 rounded text-xs font-medium">
                    {categories.find(cat => cat.id === op.category)?.name}
                  </div>
                  <div className="absolute top-2 right-2 bg-black bg-opacity-50 text-white px-2 py-0.5 rounded text-xs">
                    {op.read_time}
                  </div>
                </div>
                <div className="p-4">
                  <h4 className="font-semibold text-gray-900 line-clamp-2 group-hover:text-blue-700 transition-colors">
                    {tRow(op, 'title')}
                  </h4>
                  <div className="text-gray-600 text-sm line-clamp-2 mt-1">
                    <ContentRenderer content={tRow(op, 'excerpt')} />
                  </div>
                  <div className="w-full bg-white text-[#0d2233] border border-[#0d2233] py-2 px-4 rounded-lg hover:bg-[#79b2e9] hover:text-white hover:border-[#79b2e9] transition-colors text-center inline-block font-medium mt-2">
                    {t('home.saberMais')}
                  </div>
                </div>
              </Link>
              </motion.div>
            ))}
          </div>

          <motion.div className="mt-6 flex justify-center" {...aparecer()}>
            <Link
              to="/blog"
              className="bg-white text-[#0d2233] border border-[#0d2233] py-2 px-6 rounded-lg hover:bg-[#79b2e9] hover:text-white hover:border-[#79b2e9] transition-colors text-center font-medium inline-block"
            >
              Ver mais →
            </Link>
          </motion.div>
        </aside>
      </div>

      {/* Newsletter */}
      <NewsletterBanner source="artigo" />
    </div>
    </MotionConfig>
  );
};

export default BlogPostPage;