import React, { useId } from 'react';
import { useTranslation } from 'react-i18next';

/**
 * Um intervalo com duas listas, «De» e «Até» (preço e área da listagem de imóveis). Substitui as barras de arrastar: com o preço
 * de 0 a 5 milhões numa barra curta, era quase impossível acertar em «até 300 000 €», sobretudo no telemóvel.
 * O limite de cima quer dizer «sem máximo».
 * `numaLinha`: sem «De» e «Até» por cima; ficam escritos nas próprias opções («De 50 m²», «Até 120 m²»).
 */
type Props = {
  nome: string;
  valor: [number, number];
  limites: [number, number];
  opcoes: number[];
  formatar: (n: number) => string;
  mudar: (v: [number, number]) => void;
  numaLinha?: boolean;
};

const LISTA =
  'h-12 w-full rounded-[10px] border border-[#d3dfea] bg-white px-3 text-base text-[#0d2233] focus:border-[#479fd0] focus:outline-none ' +
  'focus:ring-[3px] focus:ring-[#479fd0]/[0.18] sm:text-[15px]';

const DeAte: React.FC<Props> = ({ nome, valor: [min, max], limites: [zero, limite], opcoes, formatar, mudar, numaLinha = false }) => {
  const { t } = useTranslation();
  const id = useId();
  // um valor que venha no endereço e não esteja na lista também aparece
  const lista = [...new Set([...opcoes, min, max])].filter(n => n > zero && n < limite).sort((a, b) => a - b);

  const rotulo = numaLinha ? 'sr-only' : 'mb-1 block text-[13px] text-[#5b6b77]';
  const opcao = (palavra: string, n: number) => (numaLinha ? `${palavra} ${formatar(n)}` : formatar(n));

  return (
    <div role="group" aria-label={nome} className={`grid grid-cols-2 ${numaLinha ? 'gap-2' : 'gap-3'}`}>
      <div>
        <label htmlFor={`${id}-de`} className={rotulo}>{t('lista.de')}</label>
        <select
          id={`${id}-de`}
          value={min}
          onChange={e => {
            const novo = Number(e.target.value);
            mudar([novo, max <= novo ? limite : max]);
          }}
          className={LISTA}
        >
          <option value={zero}>{t('lista.semMinimo')}</option>
          {lista.map(n => <option key={n} value={n}>{opcao(t('lista.de'), n)}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor={`${id}-ate`} className={rotulo}>{t('lista.ate')}</label>
        <select id={`${id}-ate`} value={max} onChange={e => mudar([min, Number(e.target.value)])} className={LISTA}>
          <option value={limite}>{t('lista.semMaximo')}</option>
          {lista.filter(n => n > min).map(n => <option key={n} value={n}>{opcao(t('lista.ate'), n)}</option>)}
        </select>
      </div>
    </div>
  );
};

export default DeAte;
