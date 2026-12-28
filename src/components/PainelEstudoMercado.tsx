import React from 'react';
import { motion } from 'framer-motion';
import { aparecer, esbater } from '../lib/aparecer';

/**
 * «Quanto poderá valer a sua casa?» na página inicial (12/12, pedido e imagens do Carlos, para dar cor à página).
 *
 * Desde 16/12 (pedido do Carlos, com a secção do fim da página /imoveis como exemplo) ocupa a largura toda da página, de ponta a
 * ponta, sem cantos redondos nem margens brancas: a fotografia de uma casa por trás, coberta de azul-marinho; o título e o
 * texto a branco e, por baixo, a caixa clara com o formulário (VenderForm, disposicao="painel"), alinhados com o resto da
 * página. Margens de cima e de baixo um pouco maiores do que as da secção da /imoveis (16/12, pedido do Carlos): 100 px no
 * computador; por baixo do formulário, 70 px no telemóvel e 100 px a partir de 651 px. Em cima, no telemóvel e no tablet,
 * a margem continua a depender da fotografia (132 e 150 px).
 * No computador (a partir de 1024 px), a casa fica à direita e o azul fecha para a esquerda, por baixo das letras; no telemóvel e
 * no tablet, a casa fica em cima e o azul fecha para baixo, antes do título. Assim, as letras leem-se sempre bem.
 * A fotografia (enviada pelo Carlos) é só decoração: não tem texto alternativo e só se descarrega quando está perto do ecrã.
 * A página /vender continua com a sua secção (SeccaoEstudoMercado).
 * 22/12: o título e o texto aparecem ao deslizar; o formulário só esbate (sem subir), porque é para ele que a página salta
 * (botão «Quanto vale a minha casa?» do cabeçalho) e, se subisse, a página parava 40 px abaixo do início dele.
 */
const AZUL = '#1d2c4a';
const AZUL_COMPUTADOR =
  `linear-gradient(100deg, ${AZUL} 0%, rgba(29,44,74,0.95) 32%, rgba(27,60,104,0.74) 58%, rgba(24,74,130,0.56) 100%), ` +
  `linear-gradient(180deg, rgba(29,44,74,0) 225px, ${AZUL} 470px)`;
const AZUL_TELEMOVEL =
  `linear-gradient(180deg, rgba(24,74,130,0.42) 0, rgba(26,60,104,0.62) 90px, rgba(29,44,74,0.94) 175px, ${AZUL} 250px, ${AZUL} 60%, #1b4069 100%)`;

const PainelEstudoMercado: React.FC<{ idTitulo: string; titulo: string; texto: string; formulario: React.ReactNode }> = ({
  idTitulo, titulo, texto, formulario
}) => (
  <section
    className="relative isolate overflow-hidden pb-[70px] pt-[132px] min-[651px]:pb-[100px] sm:pt-[150px] lg:pt-[100px]"
    style={{ backgroundColor: AZUL }}
    aria-labelledby={idTitulo}
  >
    <img
      src="/fotos/estudo-mercado.webp"
      width={2000}
      height={667}
      alt=""
      loading="lazy"
      decoding="async"
      className="absolute inset-x-0 top-0 -z-20 h-[250px] w-full object-cover object-[72%_30%] lg:h-[470px] lg:object-[50%_0%]"
    />
    <span aria-hidden="true" className="absolute inset-0 -z-10 lg:hidden" style={{ backgroundImage: AZUL_TELEMOVEL }} />
    <span aria-hidden="true" className="absolute inset-0 -z-10 hidden lg:block" style={{ backgroundImage: AZUL_COMPUTADOR }} />
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <motion.div className="px-2 sm:px-3 lg:px-4" {...aparecer()}>
        <h2 id={idTitulo} className="text-3xl font-bold text-white md:text-4xl">{titulo}</h2>
        {texto && <p className="mt-4 max-w-2xl whitespace-pre-line text-base leading-relaxed text-white md:text-lg">{texto}</p>}
      </motion.div>
      {/* data-nosnippet: o Google não mostra o texto do formulário (a autorização) por baixo do título da página nos resultados */}
      <motion.div data-nosnippet className="mt-8 md:mt-10" {...esbater(0.12)}>{formulario}</motion.div>
    </div>
  </section>
);

export default PainelEstudoMercado;
