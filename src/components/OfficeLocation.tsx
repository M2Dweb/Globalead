import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { aparecer } from '../lib/aparecer';
import { Navigation } from 'lucide-react';

const MAP_EMBED_URL = 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2243.9630794867862!2d-8.562158927422459!3d41.33518258268864!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0xd245e9a78dfb4b1%3A0xaae8cc0ebff3e01!2sR.%20Dom%20Pedro%20V%201070%2C%204785-308%20Trofa!5e0!3m2!1spt-PT!2spt!4v1792106277704!5m2!1spt-PT!2spt';
const DIRECTIONS_URL = 'https://www.google.com/maps/dir/?api=1&destination=Rua%20Dom%20Pedro%20V%201070%2C%204785-308%20Trofa';

/*
 * «Venha conhecer-nos na Trofa» (só na página /contactos). Desde 16/12/2026, como na imagem de referência do Carlos: fundo azul
 * claro, título e texto por cima, o mapa à esquerda e, à direita, separados por uma linha, o nome, a morada e «Obter direções».
 */
const OfficeLocation: React.FC = () => {
  const { t } = useTranslation();

  return (
    <section id="globalead-office-location" aria-labelledby="globalead-office-title" className="bg-[#dcebf8] py-14 md:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* 22/12: o título, o mapa e a morada aparecem ao deslizar, um a seguir ao outro */}
        <motion.div {...aparecer()}>
          <h2 id="globalead-office-title" className="text-[28px] font-bold leading-tight tracking-[-0.01em] text-[#0d2233] md:text-[34px]">
            {t('contactos.escritorio.titulo')}
          </h2>
          <p className="mt-2 max-w-3xl text-[16px] leading-[1.6] text-[#243b4c] md:text-[17px]">{t('contactos.escritorio.intro')}</p>
        </motion.div>
        <div className="mt-7 grid items-center gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-0">
          <motion.div className="overflow-hidden rounded-[14px] border border-white bg-white shadow-[0_10px_30px_rgba(13,34,51,0.12)]" {...aparecer(0.1)}>
            <iframe
              src={MAP_EMBED_URL}
              title={t('contactos.escritorio.mapaTitulo')}
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
              className="block h-[240px] w-full md:h-[280px]"
            />
          </motion.div>
          <motion.div className="lg:ml-10 lg:border-l lg:border-[#a9c7e0] lg:py-6 lg:pl-10" {...aparecer(0.2)}>
            <h3 className="text-[24px] font-bold text-[#0d2233] md:text-[28px]">Globalead Portugal</h3>
            <address className="mt-2 text-[17px] not-italic leading-[1.6] text-[#243b4c] md:text-[19px]">
              Rua Dom Pedro V, 1070, Sala 1
              <br />
              4785-308 Trofa
            </address>
            <a
              href={DIRECTIONS_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t('contactos.escritorio.direcoesAria')}
              className="mt-5 inline-flex h-[48px] items-center gap-2.5 rounded-[8px] bg-[#8cc4ee] px-6 text-[15px] font-semibold text-[#0d2233] transition-colors hover:bg-[#79b2e9]"
            >
              <Navigation className="h-[18px] w-[18px]" aria-hidden="true" />
              {t('contactos.escritorio.direcoes')}
            </a>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default OfficeLocation;
