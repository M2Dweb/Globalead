import React, { useRef, useState } from 'react';
import { motion, useInView, useReducedMotion, useScroll } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';

/**
 * /recrutamento, «O que faz um consultor imobiliário» (28/12, pedido do Carlos: «deve ter um efeito animado ao passar o rato ou algum efeito mais
 * dinâmico de movimento»). Os textos e o aspeto parado são os que ele aprovou; só entra o movimento:
 * - ao aparecer, a linha percorre os cinco passos, da esquerda para a direita, e cada ícone salta quando ela lá chega;
 * - com o rato, o caminho acende-se até ao passo apontado, o ícone fica azul e um fundo azul-claro desliza de passo para passo;
 * - no telemóvel, sem rato, a linha entre os ícones enche-se à medida que a página desliza e cada ícone acende quando ela lá chega.
 * Quem pediu menos movimento ao sistema vê só as cores a mudar. Quem é vigiado para arrancar é o passo inteiro: uma linha com largura zero pode nunca
 * ser «vista» pelo browser.
 */
export type PassoTrabalho = { icone: LucideIcon; titulo: string; texto: string };

const PASSAGEM = 0.34; // segundos que a linha demora em cada passo
const ESPACO = 24; // px entre colunas (md:gap-6)

/** Telemóvel: o bocado de linha entre dois ícones. A ponta azul fica sempre à mesma altura do ecrã (62%). */
const Segmento: React.FC = () => {
  const alvo = useRef<HTMLSpanElement>(null);
  const parado = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: alvo, offset: ['start 62%', 'end 62%'] });
  return (
    <span ref={alvo} aria-hidden="true" className="absolute bottom-0 left-[27px] top-14 w-0.5 overflow-hidden bg-[#d4e4f1] md:hidden">
      <motion.span className="rc-segmento absolute inset-0 origin-top bg-[#1f6fb2]" style={{ scaleY: parado ? 1 : scrollYProgress }} />
    </span>
  );
};

const Passo: React.FC<{ p: PassoTrabalho; i: number; ultimo: boolean; atraso: number; aceso: boolean; foco: boolean; apontar: () => void }> = ({ p, i, ultimo, atraso, aceso, foco, apontar }) => {
  const icone = useRef<HTMLSpanElement>(null);
  const chegou = useInView(icone, { margin: '9999px 0px -38% 0px' });
  return (
    <motion.li
      className="rc-trabalho relative flex gap-5 pb-8 last:pb-0 md:block md:pb-0 md:pt-6"
      initial="antes" whileInView="depois" viewport={{ once: true, amount: 0.3 }}
      onPointerEnter={e => { if (e.pointerType === 'mouse') apontar(); }}
    >
      {!ultimo && <Segmento />}
      {/* computador: a linha por cima do passo; por cima dela, a que se acende com o rato */}
      <span aria-hidden="true" className="absolute inset-x-0 top-0 hidden h-0.5 bg-[#d4e4f1] md:block">
        <motion.span className="rc-traco absolute inset-0 origin-left bg-[#0d2233]" variants={{ antes: { scaleX: 0 }, depois: { scaleX: 1, transition: { duration: PASSAGEM, ease: 'linear', delay: atraso } } }} />
        <span
          className={`rc-traco-aceso absolute -inset-y-px inset-x-0 origin-left rounded-full bg-[#1689cd] transition-transform duration-300 ease-out motion-reduce:transition-none ${aceso ? 'scale-x-100' : 'scale-x-0'}`}
          style={{ transitionDelay: aceso ? `${i * 45}ms` : '0ms' }}
        />
      </span>
      <motion.span
        className="relative block h-14 w-14 flex-none"
        variants={{ antes: { opacity: 0, scale: 0.4 }, depois: { opacity: 1, scale: 1, transition: { type: 'spring', stiffness: 300, damping: 14, delay: atraso + 0.08 } } }}
      >
        <span
          ref={icone} data-foco={foco} data-chegou={chegou}
          className="rc-circulo flex h-14 w-14 items-center justify-center rounded-full bg-[#eaf4fb] text-[#1f6fb2] transition-[background-color,color,transform,box-shadow] duration-300 ease-out max-md:data-[chegou=true]:bg-[#1f6fb2] max-md:data-[chegou=true]:text-white md:data-[foco=true]:scale-110 md:data-[foco=true]:bg-[#1f6fb2] md:data-[foco=true]:text-white md:data-[foco=true]:shadow-[0_12px_20px_-8px_rgba(31,111,178,0.55)] motion-reduce:transform-none motion-reduce:transition-none"
        >
          <p.icone className={`h-7 w-7 ${foco ? 'rc-acena' : ''} ${chegou ? 'rc-acena-telemovel' : ''}`} aria-hidden="true" />
        </span>
      </motion.span>
      <motion.div
        className="relative pt-1 md:pt-0"
        variants={{ antes: { opacity: 0, y: 18 }, depois: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut', delay: atraso + 0.12 } } }}
      >
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#479fd0] md:mt-5">Passo {i + 1}</p>
        <h3 className={`mt-1 text-lg font-semibold transition-colors duration-300 ${foco ? 'text-[#1f6fb2]' : 'text-gray-900'}`}>{p.titulo}</h3>
        <p className="mt-1.5 leading-relaxed text-gray-600">{p.texto}</p>
      </motion.div>
    </motion.li>
  );
};

const RecrutamentoTrabalho: React.FC<{ passos: PassoTrabalho[] }> = ({ passos }) => {
  const [foco, setFoco] = useState<number | null>(null); // o passo por baixo do rato
  const [lugar, setLugar] = useState(0); // onde está o fundo azul-claro (fica no último sítio enquanto desaparece)
  // em colunas, os passos entram todos ao mesmo tempo no ecrã e arrancam um a seguir ao outro; no telemóvel, cada um arranca quando aparece
  const [colunas] = useState(() => window.matchMedia('(min-width: 768px)').matches);
  const n = passos.length;
  return (
    <div className="relative mt-10 md:mt-12" onPointerLeave={() => setFoco(null)}>
      <span
        aria-hidden="true"
        className="rc-fundo-foco pointer-events-none absolute inset-y-0 left-0 hidden transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none md:block"
        style={{ width: `calc((100% - ${(n - 1) * ESPACO}px) / ${n})`, transform: `translateX(calc(${lugar * 100}% + ${lugar * ESPACO}px))`, opacity: foco === null ? 0 : 1 }}
      >
        <span className="absolute -inset-x-3 -bottom-4 top-3 rounded-2xl bg-[#eef6fc]" />
      </span>
      <ol className="relative grid grid-cols-1 md:grid-cols-5 md:gap-6">
        {passos.map((p, i) => (
          <Passo
            key={p.titulo} p={p} i={i} ultimo={i === n - 1} atraso={colunas ? i * PASSAGEM : 0}
            aceso={foco !== null && i <= foco} foco={foco === i} apontar={() => { setFoco(i); setLugar(i); }}
          />
        ))}
      </ol>
    </div>
  );
};

export default RecrutamentoTrabalho;
