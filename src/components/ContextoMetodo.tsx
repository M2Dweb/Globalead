import React from 'react';
import { useTranslation } from 'react-i18next';
import { createLucideIcon, Handshake, type LucideIcon } from 'lucide-react';
import { motion } from 'framer-motion';
import { aparecer } from '../lib/aparecer';
import '../styles/VenderInteracao.css';

/**
 * O bloco de contexto da página inicial, antes do formulário (ponto H-02 do documento de 08/12): o título e seis
 * cartões, em duas colunas no computador e uma no telemóvel. Cada cartão tem um ícone azul de traço fino (em vez do número da
 * página /vender), a linha vertical fina, o título e o texto.
 *
 * Os ícones seguem os conceitos e a maquete do documento (diálogo, lupa com gráfico, alvo, lista de verificação, foguete e
 * aperto de mão, este do lucide), todos na mesma grelha de 24 × 24 e com o mesmo traço fino: 2 px em qualquer tamanho
 * (non-scaling-stroke), no computador e no telemóvel.
 */
const Dialogo = createLucideIcon('Dialogo', [
  ['path', { d: 'M9.3 3.6c-4 0-7.3 2.5-7.3 5.7 0 1.9 1.1 3.5 2.8 4.6l-.6 2.9 3.2-1.9c.6.1 1.2.2 1.9.2 4 0 7.3-2.6 7.3-5.8S13.3 3.6 9.3 3.6Z', key: 'a' }],
  ['path', { d: 'M18.9 8.4c1.9.9 3.1 2.5 3.1 4.4 0 1.5-.8 2.9-2.1 3.8l.5 2.6-2.8-1.6c-.5.1-1 .1-1.5.1-2 0-3.7-.7-4.9-1.8', key: 'b' }],
  ['circle', { cx: '6', cy: '9.4', r: '.35', fill: 'currentColor', key: 'c' }],
  ['circle', { cx: '9.3', cy: '9.4', r: '.35', fill: 'currentColor', key: 'd' }],
  ['circle', { cx: '12.6', cy: '9.4', r: '.35', fill: 'currentColor', key: 'e' }]
]);
const LupaGrafico = createLucideIcon('LupaGrafico', [
  ['circle', { cx: '10.5', cy: '10.5', r: '8', key: 'a' }],
  ['path', { d: 'm16.4 16.4 5.1 5.1', key: 'b' }],
  ['path', { d: 'M7.2 13.8v-2.4', key: 'c' }],
  ['path', { d: 'M10.5 13.8V6.9', key: 'd' }],
  ['path', { d: 'M13.8 13.8V9.2', key: 'e' }]
]);
const Alvo = createLucideIcon('Alvo', [
  ['path', { d: 'M19.4 10.6A8.9 8.9 0 1 1 13.4 4.6', key: 'a' }],
  ['path', { d: 'M15 11.7a4.6 4.6 0 1 1-2.7-2.7', key: 'b' }],
  ['path', { d: 'm10.7 13.3 7.3-7.3', key: 'c' }],
  ['path', { d: 'M18 6V3.4l2.2-2 .7 1.7 1.7.7-2 2.2H18Z', key: 'd' }]
]);
const ListaVerificacao = createLucideIcon('ListaVerificacao', [
  ['path', { d: 'M8 4H5.8A1.8 1.8 0 0 0 4 5.8v14.4A1.8 1.8 0 0 0 5.8 22h12.4a1.8 1.8 0 0 0 1.8-1.8V5.8A1.8 1.8 0 0 0 18.2 4H16', key: 'a' }],
  ['rect', { x: '8', y: '2', width: '8', height: '4', rx: '1', key: 'b' }],
  ['path', { d: 'm7.2 10.1.9.9 1.6-1.9', key: 'c' }],
  ['path', { d: 'M12.6 10.1h4', key: 'd' }],
  ['path', { d: 'm7.2 14.1.9.9 1.6-1.9', key: 'e' }],
  ['path', { d: 'M12.6 14.1h4', key: 'f' }],
  ['path', { d: 'm7.2 18.1.9.9 1.6-1.9', key: 'g' }],
  ['path', { d: 'M12.6 18.1h4', key: 'h' }]
]);

const Foguete = createLucideIcon('Foguete', [
  ['path', { d: 'M21.5 2.5C15.5 2.2 10.6 5.2 7.2 12l4.8 4.8c6.8-3.4 9.8-8.3 9.5-14.3Z', key: 'a' }],
  ['circle', { cx: '15.2', cy: '8.8', r: '1.8', key: 'b' }],
  ['path', { d: 'M9.8 7.9 6.2 8.2 2.6 12.4l4.6-.4', key: 'c' }],
  ['path', { d: 'm16.1 14.2-.3 3.6-4.2 3.6.4-4.6', key: 'd' }],
  ['path', { d: 'm4.9 15.6-2.3 2.3', key: 'e' }],
  ['path', { d: 'M6.8 17.2 3 21', key: 'f' }],
  ['path', { d: 'm8.4 19.1-2.3 2.3', key: 'g' }]
]);

const CARTOES: { id: string; icone: LucideIcon }[] = [
  { id: 'compreender', icone: Dialogo },
  { id: 'analisar', icone: LupaGrafico },
  { id: 'planear', icone: Alvo },
  { id: 'preparar', icone: ListaVerificacao },
  { id: 'executar', icone: Foguete },
  { id: 'acompanhar', icone: Handshake }
];

const ContextoMetodo: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { t } = useTranslation();
  return (
    <section className={`bg-white ${className}`} aria-labelledby="inicio-contexto">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.h2 id="inicio-contexto" className="text-balance text-center text-3xl font-bold leading-tight text-gray-900 md:text-4xl xl:text-[34px]" {...aparecer()}>
          {t('home.contexto.titulo')}
        </motion.h2>
        <ul className="mt-10 grid grid-cols-1 gap-4 sm:gap-5 md:mt-12 lg:auto-rows-fr lg:grid-cols-2 lg:gap-6">
          {/* 22/12: cada cartão aparece ao deslizar dentro de um invólucro (o cartão sobe ao passar o rato com transform no CSS:
              o efeito não pode ficar no próprio cartão); os da mesma fila um a seguir ao outro */}
          {CARTOES.map(({ id, icone: Icone }, indice) => (
            <motion.li key={id} className="grid" {...aparecer((indice % 2) * 0.12)}>
            <div className="vh-cartao flex items-center rounded-2xl border border-[#e2ebf3] bg-[#f7fafd] px-5 py-6 sm:px-7 sm:py-7 xl:px-8 xl:py-8">
              <Icone
                aria-hidden="true"
                className="vh-icone h-11 w-11 flex-none sm:h-14 sm:w-14 xl:h-[72px] xl:w-[72px] [&>*]:[vector-effect:non-scaling-stroke]"
                style={{ color: '#4a9fdc' }}
              />
              <span aria-hidden="true" className="mx-4 w-px flex-none self-stretch bg-[#d5e3f0] sm:mx-6 xl:mx-7" />
              <div className="min-w-0">
                <h3 className="text-[17px] font-semibold leading-snug text-gray-900 sm:text-[19px] xl:text-xl">{t(`home.contexto.${id}.titulo`)}</h3>
                <p className="mt-1.5 text-[15px] leading-relaxed text-gray-700 sm:text-base">{t(`home.contexto.${id}.texto`)}</p>
              </div>
            </div>
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default ContextoMetodo;
