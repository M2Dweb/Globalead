import React, { useEffect } from 'react';
import {
  Hammer, Palette, Building, Users, Compass, Scale,
  MapPin, Camera, Globe, Paintbrush,
  Share2, Tag, Video} from 'lucide-react';
import { supabase } from '../lib/supabase';

import FeaturedProperties from '../components/FeaturedProperties';
import FeaturedEmpreendimentos from '../components/FeaturedEmpreendimentos';
import VideoPortfolioCarousel from '../components/VideoPortfolioCarousel';
import FaixaVenderImoveis from '../components/FaixaVenderImoveis';
import ImoveisContactForm from '../components/ImoveisContactForm';
import { useTranslation } from 'react-i18next';
import { motion, MotionConfig } from 'framer-motion';
import { aparecer } from '../lib/aparecer';
// efeitos ao passar o rato, como na /vender e na página inicial (15/12, pedido do Carlos): os da /vender e os desta página
import '../styles/VenderInteracao.css';
import '../styles/ImoveisInteracao.css';

const ImoveisPage: React.FC = () => {

  const { t } = useTranslation();
  useEffect(() => {
    const fetchProperties = async () => {
      try {
        const { error } = await supabase
          .from('properties')
          .select('*')
          .eq('is_published', true)
          .limit(12)
          .order('created_at', { ascending: false });
        
        if (error) {
          console.error('Erro ao carregar propriedades:', error);
          // Fallback data
          
        } 
      } catch (error) {
        console.error('Erro ao carregar propriedades:', error);
        
      }
      
    };

    const fetchSiteSettings = async () => {
      
    };

    fetchProperties();
    fetchSiteSettings();
  }, []);

  

  const services = [
    {
      icon: <Hammer className="vh-icone h-12 w-12 text-[#0d2233]" />,
      title: t('imoveis.obrasTitulo'),
      description: t('imoveis.obrasTexto')
    },
    {
      icon: <Palette className="vh-icone h-12 w-12 text-[#0d2233]" />,
      title: t('imoveis.designTitulo'),
      description: t('imoveis.designTexto')
    },
    {
      icon: <Building className="vh-icone h-12 w-12 text-[#0d2233]" />,
      title: t('imoveis.promotoraTitulo'),
      description: t('imoveis.promotoraTexto')
    },
    {
      icon: <Users className="vh-icone h-12 w-12 text-[#0d2233]" />,
      title: t('imoveis.relocationTitulo'),
      description: t('imoveis.relocationTexto')
    },
    {
      icon: <Compass className="vh-icone h-12 w-12 text-[#0d2233]" />,
      title: t('imoveis.arquiteturaTitulo'),
      description: t('imoveis.arquiteturaTexto')
    },
    {
      icon: <Scale className="vh-icone h-12 w-12 text-[#0d2233]" />,
      title: t('imoveis.juridicoTitulo'),
      description: t('imoveis.juridicoTexto')
    }
  ];

  const sellingSteps = [
  {
    text: t('vender.passo1'),
    icon: <Video className="vh-icone h-12 w-12 text-[#79b2e9]" />
  },
  {
    text: t('vender.passo2'),
    icon: <Share2 className="vh-icone h-12 w-12 text-[#79b2e9]" />
  },
  {
    text: t('vender.passo3'),
    icon: <Camera className="vh-icone h-12 w-12 text-[#79b2e9]" />
  },
  {
    text: t('vender.passo4'),
    icon: <Globe className="vh-icone h-12 w-12 text-[#79b2e9]" />
  },
  {
    text: t('vender.passo5'),
    icon: <MapPin className="vh-icone h-12 w-12 text-[#79b2e9]" />
  },
  {
    text: t('vender.passo6'),
    icon: <Tag className="vh-icone h-12 w-12 text-[#79b2e9]" />
  },
  {
    text: t('vender.passo7'),
    icon: <Users className="vh-icone h-12 w-12 text-[#79b2e9]" />
  },
  {
    text: t('vender.passo8'),
    icon: <Paintbrush className="vh-icone h-12 w-12 text-[#79b2e9]" />
  }
];

  // 22/12 (pedido do Carlos: «quero esse efeito em todas as paginas do site»): os blocos por baixo do topo aparecem ao deslizar,
  // como na /credito (src/lib/aparecer.ts); o topo fica parado. A faixa «Está a pensar vender o seu imóvel?» continua sem efeito
  // (decisão do Carlos, 15/12).
  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <section className="relative min-h-screen bg-gradient-to-br from-blue-900 to-[#79b2e9] text-white py-20 flex items-center overflow-hidden">
        <div className="absolute inset-0 bg-black opacity-40"></div>
        <video
          autoPlay
          muted
          loop
          playsInline
          className="absolute inset-0 w-full h-full object-cover opacity-30"
          poster="/fotos/ImoveisPage-foto.webp"
        >
          <source src="/videos/ImoveisPage-video(1).mp4" type="video/mp4" />
        </video>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center relative z-10">
            <h1 className="text-4xl md:text-6xl font-bold mb-6">
              {t('imoveis.heroLinha1')}<br />{t('imoveis.heroLinha2')}
            </h1>
            <p className="text-xl text-blue-100 max-w-4xl mx-auto">
             {t('imoveis.heroTexto')}
            </p>
          </div>
        </div>
        
      </section>

      {/* Featured Properties */}
      <FeaturedProperties />

      {/* Empreendimentos em destaque */}
      <FeaturedEmpreendimentos />

      {/* Faixa «Está a pensar vender o seu imóvel?» (15/12, pedido do Carlos): por baixo dos empreendimentos em destaque e por cima
          de «Simplificamos a venda do seu imóvel», no mesmo fundo cinzento dos empreendimentos (antes estava a meio dos imóveis) */}
      <div className="bg-gray-50 pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FaixaVenderImoveis idTitulo="imoveis-faixa-vender" />
        </div>
      </div>

      {/* Selling Process Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div className="text-center mb-16" {...aparecer()}>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              {t('vender.titulo')}
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* cada cartão dentro de um invólucro com o efeito (o cartão sobe ao passar o rato com transform no CSS) */}
            {sellingSteps.map((step, index) => (
              <motion.div key={index} className="grid" {...aparecer((index % 2) * 0.12)}>
              <div className="vh-cartao bg-gray-50 p-6 rounded-xl flex items-start border border-transparent">
                <div className=" text-white w-10 h-10 rounded-full flex items-center justify-center font-bold mr-4 flex-shrink-0">
                  {step.icon}
                </div>
                <p className="text-gray-700 leading-relaxed">
                  {step.text}
                </p>
              </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Portefólio em vídeo */}
      <VideoPortfolioCarousel />

      {/* Services Grid */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div className="text-center mb-16" {...aparecer()}>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              {t('imoveis.servicosTitulo')}
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {services.map((service, index) => (
              <motion.div key={index} className="grid" {...aparecer((index % 3) * 0.12)}>
              <div
                className="hover-card-effect im-servico"
              >
                <div className="flex flex-col flex-grow">
                  {/* Ícone sempre visível */}
                  <div className="flex items-center mb-4">
                    <div className="flex items-center justify-center w-14 h-14 text-[#0d2233] rounded-xl">
                      {service.icon}
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900 ml-3">
                      {service.title}
                    </h3>
                  </div>

                  {/* Texto curto no mobile, completo no desktop */}
                  <p className="text-gray-600 mb-6">
                    {service.description}
                  </p>
                </div>
              </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Fale connosco */}
      <ImoveisContactForm />
    </div>
    </MotionConfig>
  );
};

export default ImoveisPage;