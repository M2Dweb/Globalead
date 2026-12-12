import type React from 'react';
import { imageUrl } from './imageUrl';
import type { Foco } from './paginaVender';

// As fotografias escolhidas no CRM com um ponto focal (a parte que fica sempre à vista quando a página as recorta), um para o
// computador e outro para o telemóvel: páginas /vender e inicial.
export const fotoSrc = (url: string) => imageUrl(url.replace(/^https:\/\/(www\.)?globalead\.pt(?=\/)/, ''));
// o ponto focal escolhido no CRM (em %, de 0 a 100; sem ele, o centro)
export const posicao = (f?: Foco) => {
  const n = (v: unknown) => {
    const x = Number(v);
    return Number.isFinite(x) ? Math.min(100, Math.max(0, x)) : 50;
  };
  return `${n(f?.x)}% ${n(f?.y)}%`;
};
// a fotografia com um ponto focal para o computador e outro para o telemóvel (o mesmo corte que as pré-visualizações do CRM)
export const focos = (pc?: Foco, tm?: Foco) => ({ '--foco-pc': posicao(pc), '--foco-tm': posicao(tm) }) as React.CSSProperties;
export const OBJ_FOCO = 'object-cover object-[var(--foco-tm)] lg:object-[var(--foco-pc)]';
