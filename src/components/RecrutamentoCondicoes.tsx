import React from 'react';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { aparecer } from '../lib/aparecer';

/**
 * /recrutamento, as condições (28/12, informação do Carlos): de onde partem as comissões e até onde podem ir, e o que cabe a cada lado. Ao aparecer, a
 * linha sobe do ponto de partida até ao fim.
 */
export type Condicoes = {
  etiqueta: string; titulo: string;
  comissoes: { titulo: string; de: string; inicio: string; ate: string; fim: string; texto: string };
  globalead: { titulo: string; pontos: string[] };
  consultor: { titulo: string; pontos: string[] };
};

const CURVA = 'M0 46 C 26 45, 44 38, 58 27 S 88 5, 100 3';

const Comissoes: React.FC<{ c: Condicoes['comissoes'] }> = ({ c }) => (
  <motion.div className="rc-comissoes flex flex-col rounded-[22px] bg-[#0a2d49] p-6 text-white sm:p-8" style={{ backgroundImage: 'linear-gradient(150deg, #0a2d49 20%, #14527f 100%)' }} {...aparecer()}>
    <h3 className="text-[22px] font-bold leading-snug">{c.titulo}</h3>
    <motion.div className="relative -mt-4 h-[194px]" initial="antes" whileInView="depois" viewport={{ once: true, amount: 0.5 }}>
      <motion.p className="absolute right-0 top-0 text-right leading-none" variants={{ antes: { opacity: 0, y: 14 }, depois: { opacity: 1, y: 0, transition: { duration: 0.45, delay: 1.15 } } }}><span className="block text-[15px] text-white/80">{c.ate}</span><span className="mt-1 block text-[46px] font-bold tracking-tight">{c.fim}</span></motion.p>
      <motion.div aria-hidden="true" className="rc-curva absolute inset-x-1.5 top-[82px] h-[40px]" variants={{ antes: { clipPath: 'inset(-12px 100% -12px -12px)' }, depois: { clipPath: 'inset(-12px -12px -12px -12px)', transition: { duration: 1.1, ease: 'easeInOut', delay: 0.2 } } }}>
        <svg viewBox="0 0 100 50" preserveAspectRatio="none" className="h-full w-full overflow-visible">
          <defs><linearGradient id="rc-subida" x1="0" x2="1"><stop offset="0" stopColor="#479fd0" /><stop offset="1" stopColor="#b9e1fb" /></linearGradient></defs>
          <path d={CURVA} fill="none" stroke="url(#rc-subida)" strokeWidth="4" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
      </motion.div>
      <span aria-hidden="true" className="absolute left-0 top-[112px] h-3.5 w-3.5 rounded-full bg-[#479fd0] ring-4 ring-[#479fd0]/30" />
      <motion.span aria-hidden="true" className="absolute right-0 top-[77px] h-3.5 w-3.5 rounded-full bg-white ring-4 ring-white/25" variants={{ antes: { scale: 0 }, depois: { scale: 1, transition: { type: 'spring', stiffness: 260, damping: 14, delay: 1.3 } } }} />
      <p className="absolute bottom-0 left-0 leading-none"><span className="block text-[15px] text-white/80">{c.de}</span><span className="mt-1 block text-[34px] font-bold tracking-tight">{c.inicio}</span></p>
    </motion.div>
    <p className="mt-5 text-base leading-relaxed text-white/90">{c.texto}</p>
  </motion.div>
);

const Lado: React.FC<{ titulo: string; pontos: string[]; atraso: number }> = ({ titulo, pontos, atraso }) => (
  <motion.div className="rc-lado flex flex-col rounded-[22px] border border-[#dbe6ef] bg-white px-6 pb-3 pt-6 sm:px-8 sm:pb-4 sm:pt-8" {...aparecer(atraso)}>
    <h3 className="text-[22px] font-bold leading-snug text-gray-900">{titulo}</h3>
    {/* as linhas repartem a altura do cartão: não sobra espaço vazio em baixo, mesmo quando o cartão das comissões é mais alto (29/12) */}
    <ul className="mt-2 flex flex-1 flex-col divide-y divide-[#e8eef3]">
      {pontos.map(x => <li key={x} className="flex flex-1 items-center gap-3 py-3.5 text-base leading-snug text-[#243b4c]"><Check className="h-5 w-5 flex-none text-[#479fd0]" aria-hidden="true" />{x}</li>)}
    </ul>
  </motion.div>
);

const RecrutamentoCondicoes: React.FC<{ c: Condicoes }> = ({ c }) => (
  <section id="condicoes" className="scroll-mt-20 bg-[#f5f8fb] py-16 md:py-20" aria-labelledby="rc-condicoes">
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <motion.div {...aparecer()}>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#479fd0]">{c.etiqueta}</p>
        <h2 id="rc-condicoes" className="mt-4 text-3xl font-bold leading-tight text-gray-900 [text-wrap:balance] md:text-4xl">{c.titulo}</h2>
      </motion.div>
      <div className="mt-9 grid gap-4 lg:mt-11 lg:grid-cols-3 lg:gap-5">
        <Comissoes c={c.comissoes} />
        <Lado titulo={c.globalead.titulo} pontos={c.globalead.pontos} atraso={0.1} />
        <Lado titulo={c.consultor.titulo} pontos={c.consultor.pontos} atraso={0.2} />
      </div>
    </div>
  </section>
);

export default RecrutamentoCondicoes;
