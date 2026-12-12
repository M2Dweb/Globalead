import React, { Suspense, lazy, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Check, ChevronDown, MapPin, Search, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { distritoComNome, locaisDosImoveis, semAcentos, type Local } from '../lib/locais';
import { enderecoDaListagem, formatarPreco, PRECO_MAX, PRECO_MIN, QUARTOS, rotuloQuartos, SEM_FILTROS } from '../lib/filtrosImoveis';

// a barra do preço só se carrega quando alguém abre o campo (a página inicial não fica mais pesada)
const FiltroPreco = lazy(() => import('./FiltroPreco'));

/**
 * Barra de pesquisa de imóveis da página inicial (ponto H-01 do documento de 08/12): Localização, Tipologia e Preço e o botão
 * «Pesquisar», que abre a listagem com os filtros aplicados e no endereço.
 *
 * - Localização: distrito, concelho ou freguesia. Sugere os locais onde há imóveis publicados; também aceita texto livre.
 * - Tipologia e Preço: as mesmas opções e o mesmo intervalo dos filtros da listagem (src/lib/filtrosImoveis.ts).
 * - No computador, tudo numa linha; no telemóvel, um campo por baixo do outro e o botão a toda a largura.
 * - Desenho (imagem do Carlos, 12/12): ícones azuis, nomes dos campos a negrito, valores legíveis do mesmo tamanho, linhas finas
 *   entre os campos e o botão azul-marinho do site.
 * - Com o teclado: as setas percorrem as listas, Enter escolhe, Esc fecha.
 */
type Painel = 'local' | 'quartos' | 'preco' | null;

const FOCO = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#1689cd]';
const CAIXA = 'absolute left-0 right-0 z-30 rounded-xl border border-[#e2ebf3] bg-white shadow-[0_18px_40px_-12px_rgba(13,34,51,0.32)]';
// a linha do foco fica por dentro do campo, sem tocar nas linhas que separam os campos
const CAMPO = 'flex min-h-[64px] w-full items-center gap-3.5 rounded-2xl px-5 text-left -outline-offset-[5px] sm:min-h-[68px] sm:gap-2.5 sm:pl-4 sm:pr-3 lg:min-h-[92px] lg:gap-3 lg:pl-5 xl:gap-5 xl:pl-8 xl:pr-5';
// a altura de cada lista aberta: sem espaço por baixo (a barra fica no fundo do primeiro ecrã), abre para cima
const ALTURA = { local: 316, quartos: 244, preco: 150 };
const CABECALHO = 72;
const ROTULO = 'block text-base font-bold leading-tight text-[#0d2233] xl:text-lg xl:leading-[22px]';
const VALOR = 'mt-0.5 block truncate text-[15px] leading-snug lg:text-sm xl:text-base xl:leading-[22px]';
const POR_ESCOLHER = 'text-[#4a5b6e]';
// a linha fina entre os campos (no telemóvel, na horizontal; a partir do tablet, na vertical)
const LINHA =
  'border-b border-[#e3ebf4] sm:border-b-0 sm:after:pointer-events-none sm:after:absolute sm:after:inset-y-4 sm:after:right-0 sm:after:w-px ' +
  'sm:after:bg-[#dbe5f0] lg:after:inset-y-[18px]';

// os três ícones, todos com o mesmo traço: o alfinete é o da lucide; a casa com porta e as moedas empilhadas são as da imagem
const ICONE = 'h-[26px] w-[26px] flex-none text-[#1689cd] xl:h-[30px] xl:w-[30px]';
const Traco: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" className={ICONE}>
    {children}
  </svg>
);
const Casa = () => (
  <Traco>
    <path d="m2.8 10.9 9.2-8 9.2 8" />
    <path d="M4.7 9.3v10.4a1 1 0 0 0 1 1h3.7v-5.4a.8.8 0 0 1 .8-.8h3.6a.8.8 0 0 1 .8.8v5.4h3.7a1 1 0 0 0 1-1V9.3" />
  </Traco>
);
const Moedas = () => (
  <Traco>
    <ellipse cx="7.9" cy="11.9" rx="5.6" ry="2.4" />
    <path d="M2.3 11.9v7.2c0 1.3 2.5 2.4 5.6 2.4s5.6-1.1 5.6-2.4v-7.2" />
    <path d="M2.3 15.5c0 1.3 2.5 2.4 5.6 2.4s5.6-1.1 5.6-2.4" />
    <ellipse cx="16.1" cy="4.9" rx="5.6" ry="2.4" />
    <path d="M10.5 4.9v4.8M21.7 4.9v10.8c0 1.3-2.5 2.4-5.6 2.4" />
    <path d="M21.7 8.5c0 1.3-2.5 2.4-5.6 2.4-.9 0-1.8-.1-2.6-.3M21.7 12.1c0 1.3-2.5 2.4-5.6 2.4" />
  </Traco>
);
const Seta: React.FC<{ aberta: boolean }> = ({ aberta }) => (
  <ChevronDown aria-hidden="true" className={`h-5 w-5 flex-none text-[#0d2233] transition-transform motion-reduce:transition-none lg:h-[22px] lg:w-[22px] xl:h-7 xl:w-7 ${aberta ? 'rotate-180' : ''}`} strokeWidth={2} />
);

const PesquisaImoveis: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const id = useId();
  const raiz = useRef<HTMLFormElement>(null);
  const campoLocal = useRef<HTMLInputElement>(null);
  const botaoQuartos = useRef<HTMLButtonElement>(null);
  const botaoPreco = useRef<HTMLButtonElement>(null);
  const listaQuartos = useRef<HTMLUListElement>(null);

  const [aberto, setAberto] = useState<Painel>(null);
  const [texto, setTexto] = useState('');
  const [escolha, setEscolha] = useState<Local | null>(null);
  const [quartos, setQuartos] = useState('all');
  const [preco, setPreco] = useState<[number, number]>([PRECO_MIN, PRECO_MAX]);
  const [ativo, setAtivo] = useState(-1); // a opção marcada (com o teclado ou com o rato), na lista aberta
  const comTeclado = useRef(false);
  const [paraCima, setParaCima] = useState(false);
  const caixa = `${CAIXA} ${paraCima ? 'bottom-full mb-2' : 'top-full sm:mt-2'}`;

  // os locais com imóveis publicados (pedidos pouco depois de a página abrir, para as sugestões aparecerem logo)
  const [locais, setLocais] = useState<Local[] | null>(null);
  const pedido = useRef(false);
  const carregarLocais = () => {
    if (pedido.current) return;
    pedido.current = true;
    supabase.from('properties').select('location').eq('is_published', true).then(
      ({ data, error }) => setLocais(error ? [] : locaisDosImoveis(data || [])),
      () => setLocais([])
    );
  };
  useEffect(() => {
    const espera = window.setTimeout(carregarLocais, 1000);
    return () => window.clearTimeout(espera);
  }, []);

  // fecha ao carregar fora da barra
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: PointerEvent) => {
      if (!raiz.current?.contains(e.target as Node)) setAberto(null);
    };
    document.addEventListener('pointerdown', fora);
    return () => document.removeEventListener('pointerdown', fora);
  }, [aberto]);

  const opcoesQuartos = useMemo(
    () => [{ valor: 'all', nome: t('filtros.qualquer') }, ...QUARTOS.map(q => ({ valor: q as string, nome: t('home.pesquisa.tipologiaOpcao', { n: rotuloQuartos(q) }) }))],
    [t]
  );

  const abrir = (p: Exclude<Painel, null>) => {
    const barra = raiz.current;
    if (barra && window.matchMedia('(max-width: 639px)').matches) {
      // no telemóvel, a barra sobe para o topo do ecrã, para a lista se ver por cima do teclado
      setParaCima(false);
      barra.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    } else if (barra) {
      const { top, bottom } = barra.getBoundingClientRect();
      const abaixo = window.innerHeight - bottom;
      setParaCima(abaixo < ALTURA[p] && top - CABECALHO > abaixo);
    }
    setAberto(p);
    if (p === 'local') { carregarLocais(); setAtivo(-1); }
    if (p === 'quartos') {
      setAtivo(Math.max(0, opcoesQuartos.findIndex(o => o.valor === quartos)));
      window.setTimeout(() => listaQuartos.current?.focus());
    }
  };
  const alternar = (p: Exclude<Painel, null>) => (aberto === p ? setAberto(null) : abrir(p));

  // Localização: as sugestões, por distritos, concelhos e freguesias (com um local escolhido, mostra-os todos outra vez)
  const grupos = useMemo(() => {
    const termo = escolha ? '' : semAcentos(texto);
    const visiveis = (locais || []).filter(l => !termo || semAcentos(l.nome).includes(termo));
    return (['distrito', 'concelho', 'freguesia'] as const)
      .map(tipo => ({ tipo, itens: visiveis.filter(l => l.tipo === tipo) }))
      .filter(g => g.itens.length > 0);
  }, [locais, texto, escolha]);
  const sugestoes = useMemo(() => grupos.flatMap(g => g.itens), [grupos]);
  const comSugestoes = aberto === 'local' && sugestoes.length > 0;

  const escolher = (l: Local) => {
    setEscolha(l);
    setTexto(l.nome);
    setAberto(null);
    setAtivo(-1);
  };
  const teclasLocal = (e: React.KeyboardEvent) => {
    comTeclado.current = true;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (aberto !== 'local') { abrir('local'); return; }
      const n = sugestoes.length;
      if (n) setAtivo(i => (e.key === 'ArrowDown' ? (i + 1) % n : (i <= 0 ? n : i) - 1));
    } else if (e.key === 'Enter' && comSugestoes && ativo >= 0) {
      e.preventDefault();
      escolher(sugestoes[ativo]);
    } else if (e.key === 'Escape' && aberto) {
      e.preventDefault();
      setAberto(null);
    }
  };
  const teclasQuartos = (e: React.KeyboardEvent) => {
    comTeclado.current = true;
    const n = opcoesQuartos.length;
    if (e.key === 'ArrowDown') setAtivo(i => Math.min(n - 1, i + 1));
    else if (e.key === 'ArrowUp') setAtivo(i => Math.max(0, i - 1));
    else if (e.key === 'Home') setAtivo(0);
    else if (e.key === 'End') setAtivo(n - 1);
    else if (e.key === 'Enter' || e.key === ' ') escolherQuartos(opcoesQuartos[ativo]?.valor ?? quartos);
    else if (e.key === 'Escape') { setAberto(null); botaoQuartos.current?.focus(); }
    else return;
    e.preventDefault();
  };
  const escolherQuartos = (valor: string) => {
    setQuartos(valor);
    setAberto(null);
    botaoQuartos.current?.focus();
  };
  // a opção marcada com o teclado fica sempre à vista; com o rato, a lista não anda sozinha, e um rato parado por cima da
  // lista não troca a escolha de quem usa as setas
  const rato = useRef('');
  const marcarComRato = (i: number, e: React.MouseEvent) => {
    const sitio = `${e.clientX},${e.clientY}`;
    if (sitio === rato.current) return;
    rato.current = sitio;
    comTeclado.current = false;
    setAtivo(i);
  };
  useEffect(() => {
    if (comTeclado.current && ativo >= 0 && (aberto === 'local' || aberto === 'quartos')) document.getElementById(`${id}-${aberto}-${ativo}`)?.scrollIntoView({ block: 'nearest' });
  }, [ativo, aberto, id]);

  const comPreco = preco[0] > PRECO_MIN || preco[1] < PRECO_MAX;
  const textoPreco = !comPreco
    ? t('filtros.qualquer')
    : preco[0] <= PRECO_MIN
      ? t('home.pesquisa.ate', { preco: formatarPreco(preco[1]) })
      : preco[1] >= PRECO_MAX
        ? t('home.pesquisa.desde', { preco: formatarPreco(preco[0]) })
        : `${formatarPreco(preco[0]).replace(/\s?€/, '')} – ${formatarPreco(preco[1])}`; // só um «€», para caber na barra

  const pesquisar = (e: React.FormEvent) => {
    e.preventDefault();
    // um distrito vai para o filtro «Distrito» da listagem; um concelho, uma freguesia ou outro texto, para a pesquisa
    const distrito = escolha ? (escolha.tipo === 'distrito' ? escolha.nome : '') : distritoComNome(texto);
    navigate(enderecoDaListagem({ ...SEM_FILTROS, distrito: distrito || 'all', local: distrito ? '' : texto, quartos, preco }));
  };

  return (
    <form
      ref={raiz}
      role="search"
      aria-label={t('home.pesquisa.titulo')}
      onSubmit={pesquisar}
      onBlur={e => {
        // com o teclado: ao sair da barra, fecha o que estiver aberto
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) setAberto(null);
      }}
      className="grid scroll-mt-[84px] rounded-2xl border border-[#dbe5f2] bg-white shadow-[0_18px_44px_-20px_rgba(13,34,51,0.34)] sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)] lg:grid-cols-[minmax(0,1.36fr)_minmax(0,0.86fr)_minmax(0,1.2fr)_auto]"
    >
      {/* Localização */}
      <div className={`relative ${LINHA}`}>
        <div className={`${CAMPO} cursor-text focus-within:outline focus-within:outline-2 focus-within:outline-[#79b2e9]`} onClick={() => campoLocal.current?.focus()}>
          <MapPin aria-hidden="true" className={ICONE} strokeWidth={1.7} />
          <div className="min-w-0 flex-1">
            <label htmlFor={`${id}-texto`} className={ROTULO}>{t('imovel.localizacao')}</label>
            <input
              ref={campoLocal}
              id={`${id}-texto`}
              type="text"
              role="combobox"
              aria-expanded={comSugestoes}
              aria-controls={`${id}-locais`}
              aria-autocomplete="list"
              aria-activedescendant={comSugestoes && ativo >= 0 ? `${id}-local-${ativo}` : undefined}
              autoComplete="off"
              enterKeyHint="search"
              placeholder={t('home.pesquisa.localPlaceholder')}
              value={texto}
              onFocus={carregarLocais}
              onClick={() => abrir('local')}
              onChange={e => { setTexto(e.target.value); setEscolha(null); setAtivo(-1); if (aberto !== 'local') abrir('local'); }}
              onKeyDown={teclasLocal}
              className="mt-0.5 block w-full truncate border-0 bg-transparent p-0 text-base leading-snug text-[#0d2233] placeholder-[#4a5b6e] placeholder:text-[15px] focus:outline-none lg:text-sm lg:placeholder:text-sm xl:text-base xl:leading-[22px] xl:placeholder:text-base"
            />
          </div>
          {texto ? (
            <button
              type="button"
              aria-label={t('home.pesquisa.limparLocal')}
              onClick={() => { setTexto(''); setEscolha(null); campoLocal.current?.focus(); }}
              className={`-mr-1.5 flex h-8 w-8 flex-none items-center justify-center rounded-full text-gray-500 hover:bg-[#f0f5fa] hover:text-[#0d2233] ${FOCO}`}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => { campoLocal.current?.focus(); alternar('local'); }}>
              <Seta aberta={comSugestoes} />
            </button>
          )}
        </div>
        {comSugestoes && (
          <div id={`${id}-locais`} role="listbox" aria-label={t('imovel.localizacao')} className={`${caixa} max-h-[300px] overflow-y-auto py-2`} onMouseDown={e => e.preventDefault()}>
            {grupos.map(g => (
              <div key={g.tipo} role="group" aria-labelledby={`${id}-g-${g.tipo}`}>
                <p id={`${id}-g-${g.tipo}`} className="px-5 pb-1 pt-2 text-xs font-semibold uppercase tracking-[0.08em] text-gray-500">
                  {t(`home.pesquisa.${g.tipo}s`)}
                </p>
                {g.itens.map(l => {
                  const i = sugestoes.indexOf(l);
                  const escolhido = escolha?.nome === l.nome && escolha?.tipo === l.tipo;
                  return (
                    <div
                      key={l.nome}
                      id={`${id}-local-${i}`}
                      role="option"
                      aria-selected={escolhido}
                      onMouseMove={e => marcarComRato(i, e)}
                      onClick={() => escolher(l)}
                      className={`flex cursor-pointer items-center gap-2 px-5 py-2.5 text-[15px] text-[#0d2233] ${i === ativo ? 'bg-[#eef5fb]' : ''}`}
                    >
                      <span className="min-w-0 flex-1 truncate">
                        {l.nome}
                        {l.tipo === 'freguesia' && l.dentroDe && <span className="text-gray-500">, {l.dentroDe}</span>}
                      </span>
                      {escolhido && <Check className="h-4 w-4 flex-none text-[#1689cd]" aria-hidden="true" />}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Tipologia: as opções do filtro «Quartos» da listagem */}
      <div className={`relative ${LINHA}`}>
        <button
          ref={botaoQuartos}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={aberto === 'quartos'}
          aria-controls={`${id}-quartos`}
          onClick={() => alternar('quartos')}
          onKeyDown={e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); abrir('quartos'); } }}
          className={`${CAMPO} ${FOCO}`}
        >
          <Casa />
          <span className="min-w-0 flex-1">
            <span className={ROTULO}>{t('home.pesquisa.tipologia')}</span>
            <span className={`${VALOR} ${quartos === 'all' ? POR_ESCOLHER : 'text-[#0d2233]'}`}>{opcoesQuartos.find(o => o.valor === quartos)?.nome}</span>
          </span>
          <Seta aberta={aberto === 'quartos'} />
        </button>
        {aberto === 'quartos' && (
          <ul
            ref={listaQuartos}
            id={`${id}-quartos`}
            role="listbox"
            tabIndex={-1}
            aria-label={t('home.pesquisa.tipologia')}
            aria-activedescendant={`${id}-quartos-${ativo}`}
            onKeyDown={teclasQuartos}
            className={`${caixa} py-2 focus:outline-none`}
          >
            {opcoesQuartos.map((o, i) => (
              <li
                key={o.valor}
                id={`${id}-quartos-${i}`}
                role="option"
                aria-selected={o.valor === quartos}
                onMouseMove={e => marcarComRato(i, e)}
                onClick={() => escolherQuartos(o.valor)}
                className={`flex cursor-pointer items-center justify-between px-5 py-2.5 text-[15px] text-[#0d2233] ${i === ativo ? 'bg-[#eef5fb]' : ''}`}
              >
                {o.nome}
                {o.valor === quartos && <Check className="h-4 w-4 text-[#1689cd]" aria-hidden="true" />}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Preço: a mesma barra da listagem (no telemóvel abre dentro da caixa, para o botão «Pesquisar» ficar sempre à vista) */}
      <div
        className={`relative ${LINHA} sm:after:hidden lg:after:block`}
        onKeyDown={e => { if (e.key === 'Escape' && aberto === 'preco') { e.preventDefault(); setAberto(null); botaoPreco.current?.focus(); } }}
      >
        <button
          ref={botaoPreco}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={aberto === 'preco'}
          aria-controls={`${id}-preco`}
          onClick={() => alternar('preco')}
          className={`${CAMPO} ${FOCO}`}
        >
          <Moedas />
          <span className="min-w-0 flex-1">
            <span className={ROTULO}>{t('home.pesquisa.preco')}</span>
            <span className={`${VALOR} ${comPreco ? 'text-[#0d2233]' : POR_ESCOLHER}`}>{textoPreco}</span>
          </span>
          <Seta aberta={aberto === 'preco'} />
        </button>
        {aberto === 'preco' && (
          <div id={`${id}-preco`} role="dialog" aria-label={t('home.pesquisa.preco')} className={`${caixa} px-5 pb-2 pt-4 max-sm:static max-sm:rounded-none max-sm:border-x-0 max-sm:border-b-0 max-sm:shadow-none sm:left-auto sm:w-[340px]`}>
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-[15px] font-semibold tabular-nums text-[#0d2233]">{formatarPreco(preco[0])} – {formatarPreco(preco[1])}</p>
              {comPreco && (
                <button type="button" onClick={() => setPreco([PRECO_MIN, PRECO_MAX])} className={`rounded text-sm font-medium text-[#1689cd] hover:underline ${FOCO}`}>
                  {t('filtros.limpar')}
                </button>
              )}
            </div>
            <Suspense fallback={<div className="h-[70px]" />}>
              <FiltroPreco valor={preco} mudar={setPreco} rotulos={[t('home.pesquisa.precoMinimo'), t('home.pesquisa.precoMaximo')]} />
            </Suspense>
          </div>
        )}
      </div>

      <div className="p-3 sm:col-span-3 lg:col-span-1 lg:flex lg:items-center lg:px-4 lg:py-0 xl:px-5">
        <button
          type="submit"
          className="inline-flex h-[52px] w-full items-center justify-center gap-3 rounded-xl bg-[#0d2233] px-8 text-[17px] font-bold text-white transition-colors hover:bg-[#163a55] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1689cd] lg:h-14 lg:px-6 xl:px-8 xl:text-lg"
        >
          <Search className="h-[22px] w-[22px] xl:h-6 xl:w-6" strokeWidth={2} aria-hidden="true" />
          {t('filtros.pesquisar')}
        </button>
      </div>
    </form>
  );
};

export default PesquisaImoveis;
