import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react';
import {
  formatarData, formatarNota, textoContagem, useAvaliacoesGoogle, type AvaliacaoGoogle
} from '../lib/avaliacoesGoogle';
import type { ConteudoVender, TestemunhoVender } from '../lib/paginaVender';

/**
 * As avaliações do Google (página /vender, «O que dizem os proprietários»; pedido e imagem de referência do Carlos, 08/12).
 *
 * Uma caixa azul muito clara, de cantos suaves: à esquerda (no computador) o logótipo do Google, a classificação média com
 * vírgula, as estrelas, «Com base em N avaliações» e a ligação para todas as avaliações no Google; à direita, as quatro
 * avaliações mais recentes com comentário, em cartões brancos, num carrossel discreto (dois cartões à vista a partir do
 * tablet, um no telemóvel), com setas, indicadores, as setas do teclado e o gesto de arrastar no telemóvel.
 * Tudo vem do Google pelo servidor do site (src/lib/avaliacoesGoogle.ts); os textos fixos vêm do CRM. O texto de cada
 * avaliação aparece tal como foi escrito: um texto longo fica cortado à vista (o texto completo continua lá, para os leitores
 * de ecrã) e cada cartão tem «Ler no Google», que abre as avaliações da Globalead no Google.
 * Enquanto carrega: o esqueleto da caixa (a página não salta).
 * (11/12, pedido e imagem do Carlos) Enquanto o Google não der as avaliações (a ligação ainda por configurar, ou o Google a
 * falhar), a mesma caixa mostra o que está escrito no CRM: à esquerda, o logótipo do Google, a classificação e o número de
 * avaliações (escritos à mão no CRM, nunca no código); à direita, os testemunhos do CRM em cartões brancos (o texto, a
 * fotografia, o nome e, por baixo, a data e a origem: «Publicado no Facebook»), sem estrelas nem datas que não estejam no CRM.
 * Quando o Google responder, aparecem sozinhas as avaliações do Google. Só o que o CRM publicou (escritoNoCrm): sem conteúdo
 * publicado pelo CRM, ou sem nada escrito, a mensagem e a ligação para o Google, na mesma caixa (nunca valores do código).
 */
type Textos = ConteudoVender['testemunhos'];

const AMARELO = '#fbbc04'; // as estrelas, no amarelo do Google
const AZUL_CLARO = '#79b2e9'; // as aspas, no azul-claro da Globalead
const FUNDO = '#f2f7fc';
const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1689cd]';
const LIGACAO = `rounded-sm font-semibold text-[#1689cd] underline-offset-4 hover:underline ${FOCO}`;
const LOGO = <img src="/marcas/google.svg" alt="Google" width={74} height={24} className="h-6 w-auto" />;
const ehLigacao = (v: string) => /^https:\/\/\S+$/.test(v.trim());

// as estrelas: cheias até à nota; na média, a última fica preenchida em parte (4,7 → quatro e 70 % da quinta)
const Estrelas: React.FC<{ valor: number; classe: string }> = ({ valor, classe }) => (
  <span aria-hidden="true" className="flex gap-0.5">
    {[0, 1, 2, 3, 4].map(i => {
      const parte = Math.max(0, Math.min(1, valor - i));
      return (
        <span key={i} className={`relative block flex-none ${classe}`}>
          <Star className={`absolute inset-0 ${classe} fill-current text-[#dfe4ea]`} strokeWidth={0} />
          {parte > 0 && (
            <span className="absolute inset-y-0 left-0 block overflow-hidden" style={{ width: `${Math.round(parte * 100)}%` }}>
              <Star className={`${classe} fill-current`} style={{ color: AMARELO }} strokeWidth={0} />
            </span>
          )}
        </span>
      );
    })}
  </span>
);

// a fotografia do perfil Google (sem ela, ou se não abrir, a inicial do nome); grande: a dos testemunhos do CRM (11/12)
const Avatar: React.FC<{ foto: string | null; nome: string; grande?: boolean }> = ({ foto, nome, grande = false }) => {
  const [falhou, setFalhou] = useState(false);
  const tamanho = grande ? 'h-12 w-12' : 'h-10 w-10';
  if (foto && !falhou) {
    return (
      <img
        src={foto}
        alt=""
        width={grande ? 48 : 40}
        height={grande ? 48 : 40}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFalhou(true)}
        className={`${tamanho} flex-none rounded-full bg-[#e8f0f8] object-cover`}
      />
    );
  }
  return (
    <span aria-hidden="true" className={`flex ${tamanho} flex-none items-center justify-center rounded-full bg-[#e8f0f8] text-base font-semibold text-[#1689cd]`}>
      {(nome.trim()[0] || 'G').toUpperCase()}
    </span>
  );
};

const Aspas = () => (
  <svg aria-hidden="true" viewBox="0 0 32 24" className="h-6 w-8 flex-none" fill="currentColor" style={{ color: AZUL_CLARO }}>
    <path d="M0 24V14.4C0 6.3 4.4 1.5 12.2 0l1.3 3.3C9.3 4.6 7 7.1 6.7 10.6H12V24H0Zm18.5 0V14.4C18.5 6.3 22.9 1.5 30.7 0L32 3.3c-4.2 1.3-6.5 3.8-6.8 7.3h5.3V24H18.5Z" />
  </svg>
);

const Cartao: React.FC<{ a: AvaliacaoGoogle; i: number; n: number; ligacao: string; textos: Textos }> = ({ a, i, n, ligacao, textos }) => {
  const { t } = useTranslation();
  const autor = a.autor || textos.googleAnonimo;
  return (
    <div
      role="group"
      aria-roledescription={t('paginaVender.testemunhos.cartao')}
      aria-label={t('paginaVender.testemunhos.posicao', { n: i + 1, total: n })}
      className="flex w-full flex-none snap-start md:w-[calc((100%-1.5rem)/2)]"
      data-avaliacao={a.id}
    >
      <figure className="vh-cartao-fixo flex w-full flex-col rounded-2xl border border-[#e4ecf4] bg-white p-6 shadow-[0_1px_3px_rgba(13,34,51,0.05)] sm:p-7">
        <Aspas />
        <blockquote className="mt-4 line-clamp-5 whitespace-pre-line break-words text-[15px] leading-relaxed text-gray-700 sm:text-base">{a.texto}</blockquote>
        {ligacao && (
          <a href={ligacao} target="_blank" rel="noopener noreferrer" className={`mt-3 self-start text-sm ${LIGACAO}`}>
            {textos.googleLer}
            <span aria-hidden="true"> ↗</span>
            <span className="sr-only">{t('paginaVender.testemunhos.novaJanela')}</span>
          </a>
        )}
        <div className="mt-auto pt-5">
          <span className="sr-only">{t('paginaVender.testemunhos.estrelas', { n: a.estrelas })}</span>
          <Estrelas valor={a.estrelas} classe="h-4 w-4" />
        </div>
        <figcaption className="mt-4 flex items-center gap-3">
          <Avatar foto={a.foto} nome={autor} />
          <div className="min-w-0">
            <p className="truncate font-semibold text-gray-900">{autor}</p>
            <p className="text-sm text-gray-500">
              <time dateTime={a.data}>{formatarData(a.data)}</time>
            </p>
          </div>
        </figcaption>
      </figure>
    </div>
  );
};

// (11/12) o que está escrito no CRM, para quando o Google não dá as avaliações: a classificação («5,0» ou «4.9»: de 1 a 5, com
// uma casa decimal no máximo), o número de avaliações (só algarismos) e os testemunhos com nome e texto (os outros não aparecem)
const notaDoCrm = (v: string): number | null => {
  const m = /^\s*([1-5])(?:[.,](\d))?\s*$/.exec(typeof v === 'string' ? v : '');
  const n = m ? Number(`${m[1]}.${m[2] || '0'}`) : NaN;
  return n >= 1 && n <= 5 ? n : null;
};
const totalDoCrm = (v: string): number | null => (typeof v === 'string' && /^\s*\d{1,6}\s*$/.test(v) ? Number(v) : null);
const textoDoTestemunho = (x: TestemunhoVender) => (x.excerto || '').trim() || (x.texto || '').trim();
const testemunhosDoCrm = (itens: TestemunhoVender[]) =>
  (Array.isArray(itens) ? itens : []).filter(x => !!x && typeof x === 'object' && (x.nome || '').trim() !== '' && textoDoTestemunho(x) !== '');

// (11/12, imagem do Carlos) um testemunho do CRM: o texto, por baixo a fotografia (sem ela, a inicial), o nome e uma linha com a
// data (só se estiver no CRM) e a origem («Publicado no Facebook»); sem aspas nem estrelas (não é uma avaliação do Google)
const CartaoManual: React.FC<{ x: TestemunhoVender; i: number; n: number }> = ({ x, i, n }) => {
  const { t } = useTranslation();
  const sob = [x.data, x.origem].map(s => (s || '').trim()).filter(Boolean).join(' · ');
  return (
    <div
      role="group"
      aria-roledescription={t('paginaVender.testemunhos.cartaoManual')}
      aria-label={t('paginaVender.testemunhos.posicao', { n: i + 1, total: n })}
      className="flex w-full flex-none snap-start md:w-[calc((100%-1.5rem)/2)]"
      data-testemunho={x.id}
    >
      <figure className="vh-cartao-fixo flex w-full flex-col rounded-2xl border border-[#e4ecf4] bg-white p-6 shadow-[0_1px_3px_rgba(13,34,51,0.05)] sm:p-7">
        <blockquote className="line-clamp-5 whitespace-pre-line break-words text-[15px] leading-relaxed text-gray-800 sm:text-base">{textoDoTestemunho(x)}</blockquote>
        <figcaption className="mt-auto flex items-center gap-3 pt-6">
          <Avatar foto={ehLigacao(x.foto || '') ? x.foto.trim() : null} nome={x.nome} grande />
          <div className="min-w-0">
            <p className="truncate font-semibold text-gray-900">{x.nome.trim()}</p>
            {sob && <p className="text-sm text-gray-500">{sob}</p>}
          </div>
        </figcaption>
      </figure>
    </div>
  );
};

// a largura de um passo (um cartão e o espaço entre cartões) e quantos cartões cabem à vista
const medidas = (el: HTMLDivElement, n: number) => {
  const cartao = (el.firstElementChild as HTMLElement | null)?.getBoundingClientRect().width || el.clientWidth || 1;
  const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
  return { passo: cartao + gap, cabem: Math.max(1, Math.min(n, Math.round((el.clientWidth + gap) / (cartao + gap)))) };
};

// o carrossel: a pista desliza na horizontal (o gesto de arrastar no telemóvel e no trackpad é o do navegador) e encaixa
// sempre num cartão; as setas, os indicadores e as setas do teclado mudam de cartão. Sem animação para quem a desligou.
// A pista é «relative»: assim os textos só para leitores de ecrã (sr-only, em posição absoluta) dos cartões fora de vista
// ficam dentro dela e não alargam a página no telemóvel.
// (11/12) o mesmo carrossel para as avaliações do Google e para os testemunhos do CRM: recebe os cartões já feitos e o nome
// da região para os leitores de ecrã.
const Carrossel: React.FC<{ cartoes: React.ReactElement[]; regiao: string }> = ({ cartoes, regiao }) => {
  const { t } = useTranslation();
  // um id fixo (só há um carrossel na página): um useId mudaria os ids gerados nos componentes que vêm depois
  const idPista = 'vender-avaliacoes-pista';
  const pista = useRef<HTMLDivElement>(null);
  const [atual, setAtual] = useState(0);
  const [cabem, setCabem] = useState(1);
  const n = cartoes.length;
  const posicoes = Math.max(1, n - cabem + 1);

  const medir = useCallback(() => {
    const el = pista.current;
    if (!el) return;
    const m = medidas(el, n);
    setCabem(m.cabem);
    setAtual(Math.max(0, Math.min(Math.round(el.scrollLeft / m.passo), n - m.cabem)));
  }, [n]);

  useEffect(() => {
    const el = pista.current;
    if (!el) return;
    let quadro = 0;
    const agendar = () => {
      cancelAnimationFrame(quadro);
      quadro = requestAnimationFrame(medir);
    };
    medir();
    el.addEventListener('scroll', agendar, { passive: true });
    window.addEventListener('resize', agendar);
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(agendar);
    ro?.observe(el);
    return () => {
      cancelAnimationFrame(quadro);
      el.removeEventListener('scroll', agendar);
      window.removeEventListener('resize', agendar);
      ro?.disconnect();
    };
  }, [medir]);

  const irPara = (i: number) => {
    const el = pista.current;
    if (!el) return;
    const m = medidas(el, n);
    const alvo = Math.max(0, Math.min(i, n - m.cabem));
    const semAnimacao = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ left: alvo * m.passo, behavior: semAnimacao ? 'auto' : 'smooth' });
    setAtual(alvo);
  };
  const teclas = (e: React.KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key === 'ArrowLeft') irPara(atual - 1);
    else if (e.key === 'ArrowRight') irPara(atual + 1);
    else return;
    e.preventDefault();
  };

  const comControlos = n > cabem;
  // as setas ficam sempre focáveis (aria-disabled em vez de disabled): o foco do teclado não se perde no fim da lista
  const seta = (direcao: -1 | 1, classe: string) => {
    const fim = direcao < 0 ? atual <= 0 : atual >= posicoes - 1;
    const Icone = direcao < 0 ? ChevronLeft : ChevronRight;
    return (
      <button
        type="button"
        onClick={() => !fim && irPara(atual + direcao)}
        aria-disabled={fim}
        aria-controls={idPista}
        aria-label={t(direcao < 0 ? 'paginaVender.testemunhos.anterior' : 'paginaVender.testemunhos.seguinte')}
        data-seta={direcao < 0 ? 'anterior' : 'seguinte'}
        className={`h-10 w-10 flex-none items-center justify-center rounded-full border border-[#dde6ef] bg-white text-[#0d2233] shadow-[0_1px_3px_rgba(13,34,51,0.08)] transition-colors ${
          fim ? 'cursor-default opacity-40' : 'hover:border-[#79b2e9] hover:text-[#1689cd]'
        } ${FOCO} ${classe}`}
      >
        <Icone className="h-5 w-5" aria-hidden="true" />
      </button>
    );
  };

  return (
    <div role="region" aria-roledescription={t('paginaVender.testemunhos.carrossel')} aria-label={regiao} onKeyDown={teclas}>
      <div className={`relative ${comControlos ? 'lg:px-12' : ''}`}>
        {comControlos && seta(-1, 'absolute left-0 top-1/2 z-10 hidden -translate-y-1/2 lg:flex')}
        <div
          id={idPista}
          ref={pista}
          tabIndex={comControlos ? 0 : undefined}
          className={`relative -my-2 flex snap-x snap-mandatory gap-6 overflow-x-auto overscroll-x-contain py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${FOCO}`}
        >
          {cartoes}
        </div>
        {comControlos && seta(1, 'absolute right-0 top-1/2 z-10 hidden -translate-y-1/2 lg:flex')}
      </div>
      {comControlos && (
        <div className="mt-6 flex items-center justify-center gap-4">
          {seta(-1, 'flex lg:hidden')}
          <div className="flex items-center gap-1">
            {Array.from({ length: posicoes }, (_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => irPara(i)}
                aria-controls={idPista}
                aria-current={i === atual ? 'true' : undefined}
                aria-label={t('paginaVender.testemunhos.irPara', { n: i + 1 })}
                data-indicador={i}
                className={`flex h-6 w-6 items-center justify-center rounded-full ${FOCO}`}
              >
                <span className={`block h-2.5 w-2.5 rounded-full transition-colors ${i === atual ? 'bg-[#1689cd]' : 'bg-[#c9d8e7]'}`} />
              </button>
            ))}
          </div>
          {seta(1, 'flex lg:hidden')}
        </div>
      )}
    </div>
  );
};

const AvaliacoesGoogle: React.FC<{ textos: Textos; escritoNoCrm?: boolean; className?: string }> = ({ textos, escritoNoCrm = false, className = '' }) => {
  const { t } = useTranslation();
  const dados = useAvaliacoesGoogle();
  const caixa = `rounded-3xl p-5 sm:p-8 lg:p-10 ${className}`;
  const doCrm = ehLigacao(textos.googleLigacao) ? textos.googleLigacao.trim() : '';
  const novaJanela = <span className="sr-only">{t('paginaVender.testemunhos.novaJanela')}</span>;
  const separador = <span aria-hidden="true" className="my-7 block h-px bg-[#d7e4f0] xl:my-0 xl:h-auto xl:w-px xl:flex-none xl:self-stretch" />;

  if (dados.estado === 'carregar') {
    const barra = 'rounded-md bg-[#e2ebf4] motion-safe:animate-pulse';
    return (
      <div className={`${caixa} xl:flex xl:items-stretch xl:gap-12`} style={{ backgroundColor: FUNDO }} aria-busy="true" data-avaliacoes="carregar">
        <span role="status" className="sr-only">{t('paginaVender.testemunhos.aCarregar')}</span>
        <div className="xl:w-[250px] xl:flex-none xl:self-center">
          {LOGO}
          <div className={`mt-4 h-11 w-44 ${barra}`} />
          <div className={`mt-4 h-4 w-48 ${barra}`} />
          <div className={`mt-4 h-4 w-56 ${barra}`} />
        </div>
        {separador}
        <div className="grid min-w-0 gap-6 md:grid-cols-2 lg:px-12 xl:flex-1">
          {[0, 1].map(i => (
            <div key={i} className={`h-[300px] rounded-2xl border border-[#e4ecf4] bg-white p-6 sm:p-7 ${i ? 'hidden md:block' : ''}`}>
              <div className={`h-6 w-8 ${barra}`} />
              <div className={`mt-5 h-4 w-full ${barra}`} />
              <div className={`mt-3 h-4 w-11/12 ${barra}`} />
              <div className={`mt-3 h-4 w-4/5 ${barra}`} />
              <div className={`mt-10 h-4 w-24 ${barra}`} />
              <div className={`mt-5 h-10 w-40 ${barra}`} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // à esquerda: o logótipo, a classificação com as estrelas, o número de avaliações e a ligação para todas no Google (o mesmo
  // para as avaliações do Google e para o que está escrito no CRM; sem classificação ou sem número, essa linha não aparece)
  const resumo = (nota: number | null, total: number | null, ligacao: string) => (
    <div className="flex flex-col items-start xl:w-[250px] xl:flex-none">
      {LOGO}
      {nota !== null && (
        <div className="mt-4 flex items-center gap-3">
          <span aria-hidden="true" className="text-[44px] font-bold leading-none tracking-tight text-gray-900 tabular-nums" data-nota>
            {formatarNota(nota)}
          </span>
          <Estrelas valor={nota} classe="h-6 w-6" />
          <span className="sr-only">{t('paginaVender.testemunhos.media', { nota: formatarNota(nota) })}</span>
        </div>
      )}
      {total !== null && <p className="mt-3 text-[15px] text-gray-600" data-total>{textoContagem(total, textos.googleContagem, textos.googleContagemUma)}</p>}
      {ligacao && textos.googleTodas && (
        <a href={ligacao} target="_blank" rel="noopener noreferrer" className={`mt-4 text-[15px] underline ${LIGACAO}`} data-todas>
          {textos.googleTodas}
          {novaJanela}
        </a>
      )}
    </div>
  );

  if (dados.estado === 'indisponivel') {
    // (11/12) sem as avaliações do Google: o que está escrito no CRM, na mesma caixa (a classificação, o número e os testemunhos),
    // só se o conteúdo foi publicado pelo CRM
    const nota = escritoNoCrm ? notaDoCrm(textos.googleNota) : null;
    const total = escritoNoCrm ? totalDoCrm(textos.googleTotal) : null;
    const itens = escritoNoCrm ? testemunhosDoCrm(textos.itens) : [];
    if (nota !== null || itens.length > 0) {
      return (
        <div className={`${caixa} xl:flex xl:items-center xl:gap-12`} style={{ backgroundColor: FUNDO }} data-avaliacoes="manual">
          {resumo(nota, total, doCrm)}
          {itens.length > 0 && (
            <>
              {separador}
              <div className="min-w-0 xl:flex-1">
                <Carrossel
                  regiao={t('paginaVender.testemunhos.regiaoManual')}
                  cartoes={itens.map((x, i) => <CartaoManual key={x.id || i} x={x} i={i} n={itens.length} />)}
                />
              </div>
            </>
          )}
        </div>
      );
    }
    return (
      <div className={caixa} style={{ backgroundColor: FUNDO }} data-avaliacoes="indisponivel">
        <div className="flex flex-col items-start gap-4 md:flex-row md:items-center md:gap-8">
          {LOGO}
          <p className="text-[15px] leading-relaxed text-gray-600 md:flex-1">{textos.googleIndisponivel}</p>
          {doCrm && textos.googleTodas && (
            <a href={doCrm} target="_blank" rel="noopener noreferrer" className={`text-[15px] underline md:flex-none ${LIGACAO}`}>
              {textos.googleTodas}
              {novaJanela}
            </a>
          )}
        </div>
      </div>
    );
  }

  const ligacao = dados.ligacao || doCrm;
  return (
    <div className={`${caixa} xl:flex xl:items-center xl:gap-12`} style={{ backgroundColor: FUNDO }} data-avaliacoes="ok">
      {resumo(dados.nota, dados.total, ligacao)}
      {dados.avaliacoes.length > 0 && (
        <>
          {separador}
          <div className="min-w-0 xl:flex-1">
            <Carrossel
              regiao={t('paginaVender.testemunhos.regiao')}
              cartoes={dados.avaliacoes.map((a, i) => <Cartao key={a.id} a={a} i={i} n={dados.avaliacoes.length} ligacao={ligacao} textos={textos} />)}
            />
          </div>
        </>
      )}
    </div>
  );
};

export default AvaliacoesGoogle;
