import React from 'react';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { aparecer } from '../lib/aparecer';

/**
 * /recrutamento, os primeiros passos de quem começa (28/12, textos e indicações do Carlos): três etapas sem prazos, do azul-claro ao azul-escuro.
 * No computador, os três cartões têm a mesma altura e os nomes, as frases e as listas começam à mesma altura: partilham as linhas da grelha (subgrid),
 * por isso ficam alinhados mesmo que um nome ocupe duas linhas. No telemóvel, pela mesma ordem, um abaixo do outro.
 */
export type Passos = {
  etiqueta: string; titulo: string; texto: string;
  etapas: { nome: string; frase: string; pontos: string[] }[];
};

const TONS = [
  { caixa: 'bg-[#dcebf6] text-[#0d2233]', numero: 'text-[#3d5566]', texto: 'text-[#243b4c]', visto: 'text-[#1f6fb2]' },
  { caixa: 'bg-[#1f6fb2] text-white', numero: 'text-[#eaf4fc]', texto: 'text-white', visto: 'text-[#cfe6f7]' },
  { caixa: 'bg-[#0d2233] text-white', numero: 'text-[#9fd3ef]', texto: 'text-blue-50', visto: 'text-[#83c9ed]' },
];

const RecrutamentoPassos: React.FC<{ c: Passos }> = ({ c }) => (
  <section id="primeiros-passos" className="py-16 md:py-20" aria-labelledby="rc-passos">
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <motion.p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#479fd0]" {...aparecer()}>{c.etiqueta}</motion.p>
      <motion.h2 id="rc-passos" className="mt-4 text-3xl font-bold text-gray-900 md:text-4xl" {...aparecer(0.05)}>{c.titulo}</motion.h2>
      <motion.p className="mt-4 max-w-3xl text-lg leading-relaxed text-gray-600" {...aparecer(0.1)}>{c.texto}</motion.p>

      <ol className="mt-8 grid gap-4 lg:mt-10 lg:grid-cols-3 lg:grid-rows-[auto_auto_1fr] lg:gap-x-5 lg:gap-y-0">
        {c.etapas.map((e, i) => {
          const tom = TONS[i % TONS.length];
          return (
            <motion.li key={e.nome} className={`rc-passo rounded-2xl p-6 lg:row-span-3 lg:grid lg:grid-rows-subgrid lg:p-6 xl:p-7 ${tom.caixa}`} {...aparecer(i * 0.12)}>
              <h3>
                <span className={`block text-sm font-semibold tabular-nums tracking-[0.08em] ${tom.numero}`}>{String(i + 1).padStart(2, '0')}</span>
                <span className="mt-1.5 block text-[26px] font-bold leading-[1.15] lg:text-[24px] xl:text-[28px]">{e.nome}</span>
              </h3>
              <p className={`mt-2 text-[17px] font-medium leading-snug ${tom.texto}`}>{e.frase}</p>
              <ul className={`mt-4 space-y-2.5 text-[17px] leading-[1.45] lg:text-base lg:leading-[1.45] ${tom.texto}`}>
                {e.pontos.map(p => (
                  <li key={p} className="flex items-start gap-3">
                    <Check className={`mt-[3px] h-5 w-5 flex-none lg:mt-0.5 ${tom.visto}`} aria-hidden="true" />
                    {p}
                  </li>
                ))}
              </ul>
            </motion.li>
          );
        })}
      </ol>
    </div>
  </section>
);

export default RecrutamentoPassos;
