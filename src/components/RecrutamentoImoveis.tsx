import React from 'react';
import { motion } from 'framer-motion';
import { MapPin, Send } from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';
import { onImageCdnError } from '../lib/imageUrl';
import { ehCasa, ehEmpreendimento, ondeFica, type Imovel } from '../lib/imoveisLista';
import { fotoPequena } from '../lib/carteiraRecrutamento';
import { useTranslatedRow } from '../lib/translations';
import { aparecer } from '../lib/aparecer';
import { PopUp } from './RecrutamentoCrm';

/** /recrutamento, a carteira de imóveis: ao lado do texto, a lista dos imóveis disponíveis no site, como o consultor a usa (lib/carteiraRecrutamento). */
export type Carteira = { etiqueta: string; titulo: string; texto: string };

/** A fotografia principal de um imóvel, a mesma da página inicial (no Vila Jardim é a imagem 3D) */
export const Foto: React.FC<{ i?: Imovel; className?: string }> = ({ i, className = '' }) =>
  i ? <img src={fotoPequena(i)} onError={onImageCdnError} alt="" loading="lazy" decoding="async" className={`object-cover ${className}`} /> : <span className={`block bg-[#dfe8ef] ${className}`} />;

/** A carteira como o consultor a usa: a lista dos imóveis disponíveis (os do site) e um deles pronto a enviar a um cliente */
const ListaCarteira: React.FC<{ imoveis: Imovel[] }> = ({ imoveis }) => {
  const tr = useTranslatedRow();
  const nome = (i: Imovel) => String(tr(i, 'title') || '').replace(/\s+/g, ' ').trim();
  const empreend = imoveis.filter(ehEmpreendimento), casas = imoveis.filter(ehCasa);
  const l = [empreend[0], casas[0], empreend[1], casas[1]].filter(Boolean) as Imovel[];
  const linhas: (Imovel | null)[] = l.length ? l : [null, null, null, null];
  return (
    <figure>
      <div aria-hidden="true" className="relative mx-auto max-w-[605px] select-none pb-[134px] sm:pr-8">
        <div className="overflow-hidden rounded-2xl border border-[#dfe7ee] bg-white shadow-[0_30px_60px_-30px_rgba(13,34,51,0.35)]">
          <p className="flex items-center justify-between gap-3 border-b border-[#edf1f5] bg-[#f7f9fb] px-4 py-4 text-[17px] font-bold leading-tight text-[#0d2233] sm:px-5">Carteira Globalead<span className="flex-none rounded-full bg-[#e2f0fa] px-3 py-1.5 text-[13.5px] font-semibold leading-tight text-[#19639f]">Disponível para si</span></p>
          <ul className="divide-y divide-[#e3eaf0]">
            {linhas.map((i, k) => (
              <motion.li key={i ? String(i.id) : k} className="rc-imovel flex items-center gap-3.5 px-4 py-3.5 sm:gap-5 sm:px-5" initial={{ opacity: 0, x: -16 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.4 }} transition={{ duration: 0.45, ease: 'easeOut', delay: 0.1 + k * 0.14 }}>
                <Foto i={i || undefined} className="h-[70px] w-[92px] flex-none rounded-lg sm:h-[84px] sm:w-[124px]" />
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-bold leading-snug text-[#0d2233] [text-wrap:balance] sm:text-[17.5px]">{i ? nome(i) : ' '}</span>
                  <span className="mt-1.5 flex items-center gap-1.5 text-[14px] text-[#50626f] sm:text-[15px]">{i && <><MapPin className="h-4 w-4 flex-none text-[#1f6fb2]" /><span className="min-w-0 leading-snug">{ondeFica(i)}</span></>}</span>
                </span>
                <span className="rc-imovel-enviar flex h-10 w-10 flex-none items-center justify-center rounded-full bg-[#e2f0fa] text-[#19639f] max-[400px]:hidden sm:h-11 sm:w-11"><Send className="h-5 w-5" /></span>
              </motion.li>
            ))}
          </ul>
        </div>
        <PopUp atraso={0.75} className="absolute bottom-0 right-0 w-[306px]">
          <p className="flex items-center gap-2 whitespace-nowrap text-[15px] font-bold text-[#0d2233]"><FaWhatsapp className="h-[18px] w-[18px] flex-none text-[#1f9a52]" />Pronto a enviar ao seu cliente</p>
          <p className="mt-2.5 rounded-xl rounded-tl-sm bg-[#e3f5ea] px-3 py-2.5 text-[14px] leading-snug text-[#1d3f31]">Bom dia. Tenho um imóvel que corresponde ao que procura. Quer que marque uma visita?</p>
        </PopUp>
      </div>
      <figcaption className="sr-only">Exemplo da carteira da Globalead Portugal: imóveis disponíveis no site, prontos a apresentar a um cliente.</figcaption>
    </figure>
  );
};

const RecrutamentoImoveis: React.FC<{ c: Carteira; imoveis: Imovel[] }> = ({ c, imoveis }) => (
  <section id="carteira" className="scroll-mt-20 overflow-x-clip bg-[#f5f8fb] py-16 md:py-20" aria-labelledby="rc-carteira">
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-16">
        <motion.div {...aparecer()}>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#479fd0]">{c.etiqueta}</p>
          <h2 id="rc-carteira" className="mt-4 text-3xl font-bold leading-tight text-gray-900 [text-wrap:balance] md:text-4xl">{c.titulo}</h2>
          <p className="mt-4 text-lg leading-relaxed text-gray-600">{c.texto}</p>
        </motion.div>
        <ListaCarteira imoveis={imoveis} />
      </div>
    </div>
  </section>
);

export default RecrutamentoImoveis;
