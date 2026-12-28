import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { MotionConfig } from 'framer-motion';
import ContextoMetodo from '../components/ContextoMetodo';
import FeaturedProperties2 from '../components/FeaturedProperties2';
import FeaturedEmpreendimentos from '../components/FeaturedEmpreendimentos';
import NewsletterBanner from '../components/NewsletterBanner';
import PainelEstudoMercado from '../components/PainelEstudoMercado';
import SeparadorDecisao from '../components/SeparadorDecisao';
import VenderForm from '../components/VenderForm';
import { ORIGEM_INICIO, useConteudoVender } from '../lib/paginaVender';
import { DEFAULT_LANG } from '../i18n/languages';

// Página inicial. Ordem aprovada pelo Carlos (documento de 08/12): topo · imóveis · empreendimentos · newsletter · bloco de
// contexto · «Pedir o estudo de mercado não é decidir vender.» (12/12, por cima do formulário) · formulário do estudo de
// mercado · rodapé.
// 17/12 (pedido do Carlos): saíram a barra de pesquisa por baixo do topo, as avaliações («O que dizem os nossos clientes») e
// as três últimas notícias; o formulário passou a ocupar a largura toda da página, como o da página /imoveis.
// O formulário é o componente da página /vender, com os conteúdos do CRM (Site globalead.pt › Vender).
// 22/12 (pedido do Carlos: «quero esse efeito em todas as paginas do site»): os blocos por baixo do topo aparecem ao deslizar,
// como na /credito (src/lib/aparecer.ts, nos componentes); o topo fica parado. Quem pediu ao sistema menos movimento vê só o
// esbater (MotionConfig).

// O vídeo do topo tem 34 MB. 28/12: só começa depois de a página estar toda carregada (até lá vê-se a fotografia do costume),
// para não atrasar os textos e as fotografias.
const VIDEO_TOPO = `${import.meta.env.VITE_R2_PUBLIC_BASE_URL}/videos/Cidade_do_Porto_-_www.globalead.pt_1_kzfzqg.mp4`;
function useVideoDepoisDaPagina() {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    let espera = 0;
    const comecar = () => {
      espera = window.setTimeout(() => {
        const v = video.current;
        if (!v || v.src) return;
        v.src = VIDEO_TOPO;
        v.play().catch(() => undefined); // o browser pode não deixar: fica a fotografia
      }, 1200);
    };
    if (document.readyState === 'complete') comecar();
    else window.addEventListener('load', comecar, { once: true });
    return () => {
      window.clearTimeout(espera);
      window.removeEventListener('load', comecar);
    };
  }, []);
  return video;
}

const HomePage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const video = useVideoDepoisDaPagina();
  const { c, versao, pronto } = useConteudoVender();
  // Em português, o título e o texto do formulário são os do CRM (os mesmos da página /vender)
  const emPortugues = (i18n.language || DEFAULT_LANG).slice(0, 2) === DEFAULT_LANG;

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen bg-white">
      {/* Hero Section: mais baixa do que o ecrã (era para se ver a barra de pesquisa, retirada a 17/12; a altura ficou igual),
          no telemóvel com a letra um pouco mais pequena e o título em duas linhas */}
      <section className="relative flex min-h-[calc(100svh-380px)] items-center overflow-hidden bg-gradient-to-br from-blue-900 to-[#79b2e9] pb-[84px] pt-[88px] text-white sm:min-h-[calc(100svh-200px)] sm:pb-28 sm:pt-28 lg:min-h-[calc(100vh-150px)] lg:py-20">
        <div className="absolute inset-0 bg-black opacity-40"></div>
        <video
          ref={video}
          muted
          loop
          playsInline
          preload="none"
          className="absolute inset-0 w-full h-full object-cover opacity-30"
          poster="/fotos/HomePage-foto.webp"
        />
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

      {/* Featured Properties */}
      <FeaturedProperties2 />

      {/* Empreendimentos em destaque */}
      <FeaturedEmpreendimentos />

      {/* Newsletter */}
      <NewsletterBanner source="homepage" />

      {/* Bloco de contexto: como trabalhamos */}
      <ContextoMetodo className="pb-10 pt-20 md:pb-12 md:pt-24" />

      {/* Pedir o estudo não é decidir vender (pedido do Carlos a 12/12), por cima do formulário */}
      <SeparadorDecisao className="py-12 md:py-16 lg:py-20" />

      {/* Formulário do estudo de mercado, a toda a largura (à espera dos conteúdos do CRM, no máximo 3 s) */}
      {pronto && (
        <PainelEstudoMercado
          idTitulo="inicio-estudo"
          titulo={emPortugues ? c.intermedio.titulo : t('home.estudo.titulo')}
          texto={emPortugues ? c.intermedio.texto : t('home.estudo.texto')}
          formulario={
            <VenderForm textos={c.formulario} versao={versao} prefixo="ini" idFormulario="estudo-mercado" origem={ORIGEM_INICIO} disposicao="painel" />
          }
        />
      )}
    </div>
    </MotionConfig>
  );
};

export default HomePage;
