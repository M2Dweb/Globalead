import React from 'react';
import { motion } from 'framer-motion';
import { aparecer } from '../lib/aparecer';

/** /recrutamento, a oportunidade, logo a seguir ao topo: um título e uma frase, lado a lado no computador. */
export type Oportunidade = { etiqueta: string; titulo: string; texto: string };

const RecrutamentoOportunidade: React.FC<{ c: Oportunidade }> = ({ c }) => (
  <section id="oportunidade" className="scroll-mt-20 py-16 md:py-20" aria-labelledby="rc-oportunidade">
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="lg:grid lg:grid-cols-2 lg:items-end lg:gap-x-6">
        <motion.div {...aparecer()}>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#479fd0]">{c.etiqueta}</p>
          <h2 id="rc-oportunidade" className="mt-4 max-w-xl text-3xl font-bold leading-tight text-gray-900 [text-wrap:balance] md:text-4xl">{c.titulo}</h2>
        </motion.div>
        <motion.p className="mt-5 text-lg leading-relaxed text-gray-600 [text-wrap:balance] lg:mt-0" {...aparecer(0.1)}>{c.texto}</motion.p>
      </div>
    </div>
  </section>
);

export default RecrutamentoOportunidade;
