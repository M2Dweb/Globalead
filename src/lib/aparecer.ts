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
