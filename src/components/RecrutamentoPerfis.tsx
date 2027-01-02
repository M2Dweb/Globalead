import React from 'react';
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { ArrowRight, Award, Sprout, type LucideIcon } from 'lucide-react';

/**
 * /recrutamento, «Estamos a recrutar consultores imobiliários.» (28/12, pedido do Carlos: «vamos melhorar esta parte»). O título e o texto ficam em cima, à
 * largura toda, e os dois percursos são dois cartões grandes logo sobre o azul (antes: um bloco branco com dois cartões cinzentos lá dentro e parágrafos de
 * seis linhas). Cada cartão tem o seu ícone, uma frase curta e os quatro pontos aprovados; o cartão inteiro leva ao formulário já com o percurso escolhido.
 * Movimento: ao aparecer, os vistos desenham-se um a um; com o rato, o cartão apontado sobe e acende, o outro passa a azul, e uma luz suave segue o rato e
 * acende os símbolos da Globalead do fundo. Quem pediu menos movimento ao sistema vê só as cores a mudar. As regras do rato estão em RecrutamentoInteracao.css.
 */
export type Perfil = { titulo: string; texto: string; pontos: string[]; botao: string };

const ICONES: LucideIcon[] = [Award, Sprout];
const cheio = (s?: string | null) => !!(s && s.trim());

const Cartao: React.FC<{ p: Perfil; i: number; formulario: string; aoEscolher: (e: React.MouseEvent<HTMLAnchorElement>) => void }> = ({ p, i, formulario, aoEscolher }) => {
  const Icone = ICONES[i % ICONES.length];
  const inicio = i * 0.15;
  return (
    <motion.li
      className="rc-lugar md:row-span-4 md:grid md:grid-rows-subgrid"
      initial="antes" whileInView="depois" viewport={{ once: true, amount: 0.25 }}
      variants={{ antes: { opacity: 0, y: 40 }, depois: { opacity: 1, y: 0, transition: { duration: 0.6, ease: 'easeOut', delay: inicio } } }}
    >
      <article className="rc-perfil relative flex h-full flex-col overflow-hidden rounded-2xl p-6 sm:p-7 md:row-span-4 md:grid md:grid-rows-subgrid xl:p-8">
        <span aria-hidden="true" className="rc-perfil-linha absolute inset-x-0 top-0 h-1 origin-left bg-[#1689cd]" />
        <div className="flex items-center gap-4">
          <span className="rc-perfil-icone flex h-14 w-14 flex-none items-center justify-center rounded-xl"><Icone className="h-7 w-7" aria-hidden="true" /></span>
          <h3 className="text-[22px] font-bold leading-tight lg:text-2xl">{p.titulo}</h3>
        </div>
        <div>{cheio(p.texto) && <p className="rc-perfil-texto mt-5 text-base leading-relaxed">{p.texto}</p>}</div>
        <ul className="rc-perfil-pontos mt-5 space-y-3 border-t pt-5 text-base leading-snug">
          {p.pontos.filter(cheio).map((y, j) => (
            <li key={y} className="flex items-start gap-3">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" className="rc-visto mt-px h-5 w-5 flex-none" aria-hidden="true">
                <motion.path d="M4 12.5l5 5L20 6.5" variants={{ antes: { pathLength: 0, opacity: 0 }, depois: { pathLength: 1, opacity: 1, transition: { pathLength: { duration: 0.4, ease: 'easeOut', delay: inicio + 0.45 + j * 0.16 }, opacity: { duration: 0.05, delay: inicio + 0.45 + j * 0.16 } } } }} />
              </svg>
              {y}
            </li>
          ))}
        </ul>
        {cheio(p.botao) && (
          <div className="mt-7 flex">
            {/* com rato, o cartão inteiro é o botão (a camada transparente é do próprio link); no telemóvel, só o botão, para não saltar sem querer */}
            <a href={formulario} onClick={aoEscolher} className="rc-perfil-botao flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-full px-6 text-[15px] font-bold after:rounded-2xl focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#479fd0] [@media(hover:hover)]:after:absolute [@media(hover:hover)]:after:inset-0">
              {p.botao}
              <ArrowRight className="rc-perfil-seta h-5 w-5 flex-none" aria-hidden="true" />
            </a>
          </div>
        )}
      </article>
    </motion.li>
  );
};

const RecrutamentoPerfis: React.FC<{
  fundo: React.ReactNode; perfis: Perfil[]; formulario: string; aoEscolher: (i: number) => (e: React.MouseEvent<HTMLAnchorElement>) => void; children: React.ReactNode;
}> = ({ fundo, perfis, formulario, aoEscolher, children }) => {
  const parado = useReducedMotion();
  const x = useMotionValue(0), y = useMotionValue(0);
  const lx = useSpring(x, { stiffness: 140, damping: 24 }), ly = useSpring(y, { stiffness: 140, damping: 24 });
  const luz = useMotionTemplate`radial-gradient(460px circle at ${lx}px ${ly}px, rgba(73,159,208,0.26), rgba(73,159,208,0) 70%)`;
  const acesos = useMotionTemplate`radial-gradient(340px circle at ${lx}px ${ly}px, rgba(121,178,233,0.62), rgba(121,178,233,0.24) 48%, rgba(121,178,233,0) 80%)`;
  const seguir = (chegada: boolean) => (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse' || parado) return;
    const r = e.currentTarget.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    x.set(px); y.set(py);
    if (chegada) { lx.jump(px); ly.jump(py); } // a luz nasce onde o rato entra
  };
  return (
    <section id="funcao" className="rc-recrutar relative isolate overflow-hidden bg-[#0a2d49] py-16 text-white md:py-20" aria-labelledby="rc-funcao" onPointerEnter={seguir(true)} onPointerMove={seguir(false)}>
      {fundo}
      {!parado && (
        <>
          <motion.div aria-hidden="true" className="rc-luz pointer-events-none absolute inset-0 -z-10" style={{ background: luz }} />
          {/* a mesma malha do fundo, a servir de recorte: só os símbolos perto do rato acendem */}
          <motion.div aria-hidden="true" className="rc-luz pointer-events-none absolute inset-0 -z-10 [mask-image:url('/fotos/recrutamento/padrao-globalead.svg')] [mask-repeat:space] [mask-size:120px_120px] md:[mask-size:160px_160px]" style={{ background: acesos }} />
        </>
      )}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {children}
        <ul className="rc-perfis mt-9 grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-x-6 md:gap-y-0 lg:mt-10">
          {perfis.map((p, i) => <Cartao key={i} p={p} i={i} formulario={formulario} aoEscolher={aoEscolher(i)} />)}
        </ul>
      </div>
    </section>
  );
};

export default RecrutamentoPerfis;
