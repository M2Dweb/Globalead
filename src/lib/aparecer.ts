/**
 * Efeito «aparecer ao deslizar» (16/12, pedido do Carlos para a página «Sobre nós»: «tudo dinâmico», efeitos ao deslizar).
 *
 * Cada bloco começa transparente e 40 px mais abaixo e, quando um quinto dele entra no ecrã, sobe e aparece em 0,6 s, uma só
 * vez. Usa-se com os elementos do framer-motion: <motion.h2 {...aparecer()}>, ou com um atraso, para os cartões da mesma
 * fila aparecerem um a seguir ao outro: <motion.div {...aparecer(0.12)}>.
 *
 * O movimento é só na vertical, para nada sair para o lado. Quem pediu ao sistema menos movimento vê só o esbater: a página
 * envolve tudo em <MotionConfig reducedMotion="user">.
 * Não se põe diretamente em elementos que já mexem ao passar o rato com transform no CSS (por exemplo .hover-card-effect):
 * o framer-motion escreve o transform no próprio elemento e o efeito do rato deixava de funcionar. Esses ficam dentro de um
 * invólucro com o efeito.
 */
export const aparecer = (atraso = 0) => ({
  initial: { opacity: 0, y: 40 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.2 },
  transition: { duration: 0.6, ease: 'easeOut' as const, delay: atraso },
});

/**
 * (22/12, pedido do Carlos: «quero esse efeito em todas as paginas do site») Variantes do mesmo efeito:
 * - esbater: só aparece, sem subir. Para os blocos para onde a página salta com scrollIntoView (os formulários do estudo de
 *   mercado, do imóvel, da avaliação e da candidatura) e para o que os envolve: se subissem 40 px, a página parava no sítio
 *   errado (40 px abaixo do início do formulário).
 * - aparecerAlto: o mesmo subir e aparecer, mas começa assim que o bloco entra 60 px no ecrã. Para blocos que podem ser muito
 *   altos (o texto de um artigo, de um imóvel ou dos documentos legais): com «um quinto à vista», um bloco com mais de cinco
 *   ecrãs de altura nunca chegava a aparecer.
 */
export const esbater = (atraso = 0) => ({
  initial: { opacity: 0 },
  whileInView: { opacity: 1 },
  viewport: { once: true, amount: 0.2 },
  transition: { duration: 0.6, ease: 'easeOut' as const, delay: atraso },
});

export const aparecerAlto = (atraso = 0) => ({
  initial: { opacity: 0, y: 40 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 'some' as const, margin: '0px 0px -60px 0px' },
  transition: { duration: 0.6, ease: 'easeOut' as const, delay: atraso },
});
