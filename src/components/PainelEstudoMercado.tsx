import React from 'react';

/**
 * «Quanto poderá valer a sua casa?» na página inicial (12/12, pedido e imagens do Carlos, para dar cor à página).
 *
 * Um painel azul-marinho de cantos redondos, com a fotografia de uma casa por trás, coberta de azul; o título e o texto a
 * branco e, por baixo, a caixa clara com o formulário (VenderForm, disposicao="painel"). Por cima das letras e por baixo da
 * caixa há mais espaço do que na imagem dele, como pediu.
 * No computador (a partir de 1024 px), a casa fica à direita e o azul fecha para a esquerda, por baixo das letras; no telemóvel e
 * no tablet, a casa fica em cima e o azul fecha para baixo, antes do título. Assim, as letras leem-se sempre bem.
 * A fotografia (enviada pelo Carlos) é só decoração: não tem texto alternativo e só se descarrega quando está perto do ecrã.
 * A página /vender continua com a sua secção (SeccaoEstudoMercado).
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
  <section className="bg-white py-10 md:py-12" aria-labelledby={idTitulo}>
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="relative isolate overflow-hidden rounded-3xl px-3 pb-5 pt-[132px] sm:px-6 sm:pb-8 sm:pt-[150px] lg:px-9 lg:pb-12 lg:pt-14" style={{ backgroundColor: AZUL }}>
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
        <div className="px-2 sm:px-3 lg:px-4">
          <h2 id={idTitulo} className="text-3xl font-bold text-white md:text-4xl">{titulo}</h2>
          {texto && <p className="mt-4 max-w-2xl whitespace-pre-line text-base leading-relaxed text-white md:text-lg">{texto}</p>}
        </div>
        <div className="mt-8 md:mt-10">{formulario}</div>
      </div>
    </div>
  </section>
);

export default PainelEstudoMercado;
