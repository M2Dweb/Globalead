import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import {
  AREA_MAX, AREA_MIN, AREAS, CLASSES, ESTADOS, formatarPreco, PRECO_MAX, PRECO_MIN, PRECOS, QUARTOS, rotuloQuartos, type FiltrosImoveis
} from '../lib/filtrosImoveis';
import DeAte from './DeAte';

/**
 * Os filtros da listagem que não estão na barra de pesquisa: casas de banho, área, estado e classe energética.
 * - PainelFiltros: no computador e no tablet, sempre à vista por baixo da barra de pesquisa (28/12, pedido do Carlos).
 * - FolhaFiltros: no telemóvel, uma folha que sobe do fundo do ecrã com todos os filtros (também a tipologia e o preço) e o botão
 *   «Ver N imóveis», com o número a mudar a cada escolha.
 */
type Props = { filtros: FiltrosImoveis; mudar: (f: Partial<FiltrosImoveis>) => void };

const ROTULO = 'mb-2 block text-[14px] font-semibold text-[#0d2233]';
const LISTA =
  'h-12 w-full rounded-[10px] border border-[#d3dfea] bg-white px-3 text-base text-[#0d2233] focus:border-[#479fd0] focus:outline-none ' +
  'focus:ring-[3px] focus:ring-[#479fd0]/[0.18] sm:text-[15px]';

const Botoes: React.FC<{ nome: string; valor: string; opcoes: [string, string][]; mudar: (v: string) => void }> = ({ nome, valor, opcoes, mudar }) => (
  <fieldset className="min-w-0">
    <legend className={ROTULO}>{nome}</legend>
    <div className="flex gap-2">
      {opcoes.map(([v, texto]) => (
        <button
          key={v}
          type="button"
          aria-pressed={valor === v}
          onClick={() => mudar(v)}
          className={`h-12 min-w-0 rounded-[10px] border px-1 text-[15px] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1689cd] ${v === 'all' ? 'flex-[1.45]' : 'flex-1'} ${
            valor === v ? 'border-[#0d2233] bg-[#0d2233] font-semibold text-white' : 'border-[#d3dfea] bg-white text-[#0d2233] hover:border-[#9fb8cd]'
          }`}
        >
          {texto}
        </button>
      ))}
    </div>
  </fieldset>
);

const CamposExtra: React.FC<Props & { numaLinha?: boolean }> = ({ filtros, mudar, numaLinha }) => {
  const { t } = useTranslation();
  const id = useId();
  return (
    <>
      <Botoes
        nome={t('filtros.casasBanho')}
        valor={filtros.wc}
        opcoes={[['all', t('lista.todas')], ...QUARTOS.map((q): [string, string] => [q, rotuloQuartos(q)])]}
        mudar={wc => mudar({ wc })}
      />
      <div>
        <span className={ROTULO}>{t('lista.area')}</span>
        <DeAte nome={t('lista.area')} valor={filtros.area} limites={[AREA_MIN, AREA_MAX]} opcoes={AREAS} formatar={n => `${n} m²`} mudar={area => mudar({ area })} numaLinha={numaLinha} />
      </div>
      <div>
        <label htmlFor={`${id}-estado`} className={ROTULO}>{t('filtros.estadoImovel')}</label>
        <select id={`${id}-estado`} value={filtros.estado} onChange={e => mudar({ estado: e.target.value })} className={LISTA}>
          <option value="all">{t('filtros.qualquerEstado')}</option>
          {ESTADOS.map(([v, chave]) => <option key={v} value={v}>{t(chave)}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor={`${id}-classe`} className={ROTULO}>{t('filtros.classeEnergetica')}</label>
        <select id={`${id}-classe`} value={filtros.classe} onChange={e => mudar({ classe: e.target.value })} className={LISTA}>
          <option value="all">{t('filtros.qualquerClasse')}</option>
          {CLASSES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
    </>
  );
};

/** No computador, os quatro campos numa linha; no tablet, dois a dois. */
export const PainelFiltros: React.FC<Props> = props => {
  const { t } = useTranslation();
  return (
    <div
      role="group"
      aria-label={t('lista.maisFiltros')}
      className="grid gap-5 rounded-[14px] border border-[#dbe5f0] bg-[#f7fafd] p-5 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1.3fr)_minmax(0,0.78fr)_minmax(0,0.78fr)] xl:gap-6 xl:px-6"
    >
      <CamposExtra {...props} numaLinha />
    </div>
  );
};

/** No telemóvel: a folha com todos os filtros. */
export const FolhaFiltros: React.FC<Props & { fechar: () => void; limpar: () => void; ativos: number; textoVer: string }> = ({
  filtros, mudar, fechar, limpar, ativos, textoVer
}) => {
  const { t } = useTranslation();
  const folha = useRef<HTMLDivElement>(null);
  const botaoFechar = useRef<HTMLButtonElement>(null);
  const id = useId();

  // a página não anda por trás; o foco entra na folha, não sai dela com o Tab e volta ao botão «Filtros» ao fechar
  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null;
    const deslizar = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    botaoFechar.current?.focus({ preventScroll: true });
    const teclas = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { fechar(); return; }
      if (e.key !== 'Tab' || !folha.current) return;
      const campos = [...folha.current.querySelectorAll<HTMLElement>('button, select')];
      const primeiro = campos[0], ultimo = campos[campos.length - 1];
      if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
    };
    document.addEventListener('keydown', teclas);
    return () => {
      document.removeEventListener('keydown', teclas);
      document.body.style.overflow = deslizar;
      antes?.focus({ preventScroll: true });
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex flex-col justify-end sm:hidden">
      <div className="absolute inset-0 bg-[#0d2233]/55" onClick={fechar} aria-hidden="true" />
      <div ref={folha} role="dialog" aria-modal="true" aria-labelledby={`${id}-titulo`} className="relative flex max-h-[88dvh] flex-col rounded-t-[20px] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#e8eef3] px-5 py-3.5">
          <h2 id={`${id}-titulo`} className="text-[18px] font-bold text-[#0d2233]">{t('filtros.filtros')}</h2>
          <button
            ref={botaoFechar}
            type="button"
            onClick={fechar}
            aria-label={t('filtros.fecharFiltros')}
            className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full text-[#5b6b77] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#1689cd]"
          >
            <X className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>
        <div className="space-y-6 overflow-y-auto overscroll-contain px-5 py-5">
          <Botoes
            nome={t('home.pesquisa.tipologia')}
            valor={filtros.quartos}
            opcoes={[['all', t('lista.todas')], ...QUARTOS.map((q): [string, string] => [q, t('home.pesquisa.tipologiaOpcao', { n: rotuloQuartos(q) })])]}
            mudar={quartos => mudar({ quartos })}
          />
          <div>
            <span className={ROTULO}>{t('home.pesquisa.preco')}</span>
            <DeAte nome={t('home.pesquisa.preco')} valor={filtros.preco} limites={[PRECO_MIN, PRECO_MAX]} opcoes={PRECOS} formatar={formatarPreco} mudar={preco => mudar({ preco })} />
          </div>
          <CamposExtra filtros={filtros} mudar={mudar} />
        </div>
        <div className="flex gap-3 border-t border-[#e8eef3] px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
          <button
            type="button"
            onClick={limpar}
            disabled={!ativos}
            className="h-[52px] rounded-[10px] border border-[#d3dfea] px-5 text-[15px] font-semibold text-[#0d2233] disabled:text-[#9aa9b5]"
          >
            {t('filtros.limpar')}
          </button>
          <button type="button" onClick={fechar} className="h-[52px] flex-1 rounded-[10px] bg-[#0d2233] text-[16px] font-bold text-white">
            {textoVer}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
