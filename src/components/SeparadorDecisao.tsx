import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { aparecer } from '../lib/aparecer';
import '../styles/VenderInteracao.css';

/**
 * Secção da página inicial por cima do formulário do estudo de mercado (pedido do Carlos a 12/12): à esquerda, a frase
 * principal; à direita, três razões curtas, cada uma na sua caixa. A letra, as caixas e o efeito ao passar o rato são os dos
 * seis cartões de «Mais do que vender casas…» (ContextoMetodo), para a secção ter o estilo do resto do site.
 * Ao passar o rato pela frase (o título e o texto), as letras passam ao azul-claro do site.
 * Abaixo de 1280 px, a frase passa para cima das caixas; no telemóvel, fica tudo numa coluna.
 *
 * Os textos são nossos (home.decisao). «Sem compromisso» repete o que as perguntas frequentes da /vender já dizem.
 */
const RAZOES = ['valor', 'tempo', 'compromisso'] as const;

const SeparadorDecisao: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { t } = useTranslation();
  return (
    <section className={`bg-white ${className}`} aria-labelledby="inicio-decisao">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 sm:px-6 md:gap-10 lg:px-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,2.6fr)] xl:items-center">
        {/* 22/12: aparece ao deslizar (a frase só muda de cor ao passar o rato; os cartões ficam dentro de um invólucro) */}
        <motion.div className="vh-frase w-fit" {...aparecer()}>
          <h2 id="inicio-decisao" className="text-balance text-3xl font-bold leading-tight text-gray-900 md:text-4xl xl:text-[34px]">
            {t('home.decisao.titulo')}
          </h2>
          <p className="mt-4 whitespace-pre-line text-base leading-relaxed text-gray-700 md:text-lg xl:text-base">{t('home.decisao.texto')}</p>
        </motion.div>
        <ul className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-3 lg:gap-6">
          {RAZOES.map((id, indice) => (
            <motion.li key={id} className="grid" {...aparecer((indice % 3) * 0.12)}>
            <div className="vh-cartao rounded-2xl border border-[#e2ebf3] bg-[#f7fafd] px-5 py-6 sm:px-7 sm:py-7 md:px-5 lg:px-6 xl:py-8">
              <h3 className="text-[17px] font-semibold leading-snug text-gray-900 lg:text-[19px] xl:text-xl">{t(`home.decisao.${id}.titulo`)}</h3>
              <p className="mt-2 text-pretty text-[15px] leading-relaxed text-gray-700 lg:text-base">{t(`home.decisao.${id}.texto`)}</p>
            </div>
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default SeparadorDecisao;
