import React from 'react';
import { onImageCdnError } from '../lib/imageUrl';
import { focos, fotoSrc, OBJ_FOCO } from '../lib/fotoFoco';
import type { Foco } from '../lib/paginaVender';

/**
 * «Quanto poderá valer a sua casa?»: a secção do formulário intermédio da página /vender (08/12, briefing do Carlos). A página
 * inicial tem o mesmo formulário num painel azul (PainelEstudoMercado, 12/12).
 *
 * O fundo da página fica branco (nada de secção azul-marinho nem de espaço vazio dos lados). Em cima, o título, o texto e uma
 * pequena linha azul-clara; por baixo, um só bloco com a faixa fotográfica estreita (opcional, editável no CRM: fotografia,
 * texto alternativo e um ponto focal para cada aparelho; só com «gradiente», um azul muito suave por cima) e o formulário, em
 * fundo cinzento muito claro (VenderForm, disposicao="faixa"). No telemóvel, tudo numa coluna.
 */
export type FaixaEstudo = { foto: string; fotoAlt?: string; focoPc: Foco; focoTm: Foco; gradiente?: boolean };
type DadosEstudo = { titulo: string; texto: string };

const texto = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const GRADIENTE_FAIXA = 'linear-gradient(90deg, rgba(121,178,233,0.30) 0%, rgba(121,178,233,0.12) 40%, rgba(121,178,233,0) 72%)';

const SeccaoEstudoMercado: React.FC<{ idTitulo: string; f: DadosEstudo; faixa: FaixaEstudo; formulario: React.ReactNode }> = ({
  idTitulo, f, faixa, formulario
}) => (
  <section className="bg-white py-20 md:py-28" aria-labelledby={idTitulo}>
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <h2 id={idTitulo} className="text-3xl font-bold text-gray-900 md:text-4xl">{f.titulo}</h2>
      {f.texto && <p className="mt-4 max-w-2xl whitespace-pre-line text-base leading-relaxed text-gray-700 md:text-lg">{f.texto}</p>}
      <span aria-hidden="true" className="mt-7 block h-1 w-20 rounded-full bg-[#79b2e9]" />
      <div className="mt-9 overflow-hidden rounded-xl border border-[#e3e9ef] md:mt-10">
        {texto(faixa.foto) && (
          <div className="relative h-[112px] sm:h-[104px] lg:h-[88px]">
            <img
              src={fotoSrc(faixa.foto)}
              onError={onImageCdnError}
              alt={texto(faixa.fotoAlt)}
              loading="lazy"
              decoding="async"
              className={`h-full w-full ${OBJ_FOCO}`}
              style={focos(faixa.focoPc, faixa.focoTm)}
            />
            {faixa.gradiente === true && <span aria-hidden="true" className="absolute inset-0" style={{ background: GRADIENTE_FAIXA }} />}
          </div>
        )}
        {formulario}
      </div>
    </div>
  </section>
);

export default SeccaoEstudoMercado;
