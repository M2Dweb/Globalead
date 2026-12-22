import { useTranslation } from 'react-i18next';
import { dateLocaleFor } from '../i18n/languages';
import React, { useState, useEffect } from 'react';
import { Calendar } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { motion, MotionConfig } from 'framer-motion';
import { aparecer, aparecerAlto } from '../lib/aparecer';
import { supabase, getBlogPostByRef } from '../lib/supabase';
import ContentRenderer from '../components/ContentRenderer';
import NewsletterBanner from '../components/NewsletterBanner';
import { useTranslatedRow, hasTranslation, TRANSLATABLE_FIELDS } from '../lib/translations';
import { pathForLang, type Lang } from '../i18n/languages';
import SEOHead from '../components/SEOHead';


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
  const [post, setPost] = useState<any>(null);
  const [otherPosts, setOtherPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPost = async () => {
      try {
        const { data: postData } = await getBlogPostByRef(ref || '');

        const { data: otherData } = await supabase
          .from('blog_posts')
          .select('*')
          .neq('ref', ref)
          .order('date', { ascending: false })
          .limit(5);

        setPost(postData);
        setOtherPosts(otherData || []);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    fetchPost();
  }, [ref]);

  if (loading) return <p className="text-center py-20">{t('comum.aCarregar')}</p>;
  if (!post) return <p className="text-center py-20">{t('blog.artigoNaoEncontrado')}</p>;

  const postTitle: string = tRow(post, 'title') || '';
  const postExcerpt: string = tRow(post, 'excerpt') || '';

  // Artigo sem tradução: /en mostra o texto português, por isso o canonical
  // aponta para a versão portuguesa em vez de criar um duplicado.
  const caminhoPt = `/blog/${ref}`;
  const canonicalUrl = `https://globalead.pt${
    hasTranslation(post, i18n.language, TRANSLATABLE_FIELDS.blog_posts)
      ? pathForLang(i18n.language as Lang, caminhoPt)
      : caminhoPt
  }`;

  // 22/12 (pedido do Carlos: «quero esse efeito em todas as paginas do site»): o artigo, as outras notícias e o botão aparecem ao
  // deslizar, como na /credito (src/lib/aparecer.ts); a fotografia do topo fica parada. O artigo usa a variante para blocos altos
  // (começa assim que entra no ecrã: um artigo comprido nunca chegaria a ter um quinto à vista).
  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen bg-white">
      <SEOHead
        title={`${postTitle} | Globalead Portugal`}
        description={postExcerpt ? postExcerpt.replace(/<[^>]*>/g, '').substring(0, 200) : undefined}
        image={post.image?.startsWith('http') ? post.image : `https://globalead.pt${post.image}`}
        url={canonicalUrl}
        type="article"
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
        {/* Não usamos h1 aqui — o título é o H1 dentro do conteúdo do artigo (sem duplicação para SEO) */}
        <div className="text-3xl mt-10 font-bold relative z-10 text-center px-4 text-white">{postTitle}</div>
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

          <ContentRenderer content={tRow(post, 'content')} className="prose-headings:text-gray-900 prose-p:text-gray-700" />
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