import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useNavigationType, useSearchParams } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { ArrowLeft, Heart, LayoutGrid, Map as IconeMapa, SlidersHorizontal, X } from 'lucide-react';
import CartaoImovelLista from '../components/CartaoImovelLista';
import FaixaVenderImoveis from '../components/FaixaVenderImoveis';
import { FolhaFiltros, PainelFiltros } from '../components/FiltrosLista';
import PesquisaImoveis from '../components/PesquisaImoveis';
import { aparecer } from '../lib/aparecer';
import { trocarFavorito, useFavoritos } from '../lib/favoritos';
import {
  AREA_MAX, AREA_MIN, escreverFiltros, ESTADOS, formatarPreco, lerFiltros, ORDENS, PRECO_MAX, PRECO_MIN, rotuloQuartos, SEM_FILTROS,
  type FiltrosImoveis
} from '../lib/filtrosImoveis';
import { comDestaquePrimeiro, ehCasa, ehEmpreendimento, filtrarImoveis, ordenarImoveis, vendido, type Imovel } from '../lib/imoveisLista';
import { locaisDosImoveis, semAcentos } from '../lib/locais';
import { supabase } from '../lib/supabase';
import { useTranslatedRow } from '../lib/translations';
import { semFicheiro } from '../lib/versaoNova';

/*
 * Página /imoveis/lista (23/12/2026, pedido do Carlos: «vamos melhorar esta página»):
 * - topo como o do blog (fotografia, gradiente azul), com a barra de pesquisa desenhada pelo Carlos a 12/12;
 * - (28/12, pedido do Carlos) os outros filtros sempre à vista por baixo da barra; no telemóvel ficam no botão «Filtros»;
 * - (28/12) a linha da ordem e de «Lista»/«Mapa» fica presa por baixo do cabeçalho ao descer; no telemóvel aparecem dois botões no
 *   fundo do ecrã;
 * - (28/12) «Lista» ou «Mapa» (?vista=mapa): no computador o mapa fica ao lado da lista, no telemóvel ocupa o ecrã todo;
 * - (28/12, pedidos do Carlos) um imóvel em destaque (o mais recente) e seis por baixo; os empreendimentos, numa parte só deles e
 *   também com um em destaque (o Vila Jardim); as casas vendidas. Sem o número de imóveis nem os botões dos tipos à vista, e sem formulário. Na lista de cima, os empreendimentos
 *   só entram com ?tipo=empreendimento (o botão «Todos os empreendimentos» da página inicial e da /imoveis) e nos favoritos;
 * - a faixa «Está a pensar vender o seu imóvel?» (a mesma da /imoveis e do blog). A newsletter fica só no rodapé, como no blog;
 * - ao voltar de um imóvel, a lista abre no mesmo sítio e com os mesmos filtros (estão no endereço);
 * - se a leitura falhar, diz isso mesmo (antes mostrava dois imóveis inventados).
 */

// a vista do Porto da página inicial (só decoração) e os gradientes azuis do blog
const FOTO_TOPO = '/fotos/HomePage-foto.webp';
const GRADIENTE_COMPUTADOR =
  'linear-gradient(100deg, #1d2c4a 0%, rgba(29,44,74,0.92) 30%, rgba(27,60,104,0.56) 58%, rgba(24,74,130,0.2) 100%)';
const GRADIENTE_TELEMOVEL = 'linear-gradient(180deg, rgba(29,44,74,0.86) 0%, rgba(24,74,130,0.76) 100%)';

const POR_VEZ = 6; // imóveis à vista por baixo do destaque, e os que «Ver mais imóveis» acrescenta
const EMPREENDIMENTOS_A_VISTA = 4;
const VENDIDOS_A_VISTA = 4;
const TIPOS = ['apartamento', 'moradia', 'empreendimento', 'terreno', 'loja', 'escritorio', 'armazem', 'quinta', 'predio', 'trespasse'];

// a última leitura (para a lista abrir logo ao voltar de um imóvel) e o sítio onde a pessoa estava
let ultimaLeitura: Imovel[] = [];
const POSICAO = 'lista-imoveis-posicao';
type Posicao = { filtros: string; y: number; quantos: number; vendidos: boolean };
const lerPosicao = (filtros: string): Posicao | null => {
  try {
    const p = JSON.parse(sessionStorage.getItem(POSICAO) || 'null') as Posicao | null;
    return p && p.filtros === filtros ? p : null;
  } catch {
    return null;
  }
};

// telemóvel, tablet ou computador: o mapa tem um sítio diferente em cada um
const ECRAS = ['(min-width: 1024px)', '(min-width: 640px)'];
const lerEcra = () => (window.matchMedia(ECRAS[0]).matches ? 'computador' : window.matchMedia(ECRAS[1]).matches ? 'tablet' : 'telemovel');
const useEcra = () => {
  const [ecra, setEcra] = useState(lerEcra);
  useEffect(() => {
    const listas = ECRAS.map(e => window.matchMedia(e));
    const mudou = () => setEcra(lerEcra());
    listas.forEach(l => l.addEventListener('change', mudou));
    return () => listas.forEach(l => l.removeEventListener('change', mudou));
  }, []);
  return ecra;
};
type Mapa = React.ComponentType<{ imoveis: Imovel[]; marcado?: string | null }>;

const BOTAO_CONTORNO =
  'inline-flex h-11 items-center justify-center gap-2 rounded-[10px] border border-[#c9d6e2] bg-white px-4 text-[15px] font-semibold text-[#0d2233] ' +
  'transition-colors hover:border-[#0d2233] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1689cd]';
const TITULO = 'text-[23px] font-bold leading-[1.25] tracking-[-0.01em] text-[#0d2233] md:text-[28px]';

const PropertyListPage: React.FC = () => {
  const { t } = useTranslation();
  // os títulos no idioma da página: quem procura «sea view» em /en encontra o anúncio pela versão inglesa
  const tRow = useTranslatedRow();
  const [searchParams, setSearchParams] = useSearchParams();
  const [filtros, setFiltros] = useState<FiltrosImoveis>(() => lerFiltros(searchParams));
  const [versao, setVersao] = useState(0); // muda quando os filtros mudam por fora da barra (a barra volta a abrir com eles)
  const [imoveis, setImoveis] = useState<Imovel[]>(ultimaLeitura);
  const [estado, setEstado] = useState<'a-carregar' | 'pronto' | 'erro'>(ultimaLeitura.length ? 'pronto' : 'a-carregar');
  const [soFavoritos, setSoFavoritos] = useState(false);
  const [folha, setFolha] = useState(false);
  const favoritos = useFavoritos();
  const zonaPesquisa = useRef<HTMLSpanElement>(null);
  const zonaResultados = useRef<HTMLElement>(null);

  // o mapa: está no endereço (?vista=mapa) e só é carregado quando a pessoa o abre
  const ecra = useEcra();
  const noMapa = searchParams.get('vista') === 'mapa';
  const [Mapa, setMapa] = useState<Mapa | null>(null);
  const [erroMapa, setErroMapa] = useState(false);
  const [marcado, setMarcado] = useState<string | null>(null);
  useEffect(() => {
    if (!noMapa || Mapa) return;
    let ativo = true;
    setErroMapa(false);
    import('../components/MapaImoveis').catch(semFicheiro).then(
      m => { if (ativo) setMapa(() => m.default); },
      () => { if (ativo) setErroMapa(true); }
    );
    return () => { ativo = false; };
  }, [noMapa, Mapa]);

  // a linha dos botões já passou para cima do ecrã? e os resultados, já acabaram?
  const [preso, setPreso] = useState(false);
  const [noFim, setNoFim] = useState(false);
  const marcaTopo = useRef<HTMLDivElement>(null);
  const marcaFim = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // cada marca conta como «à vista» enquanto estiver para baixo da sua linha; assim também se dá conta de um salto (a tecla
    // «Fim», por exemplo), em que a marca passa de uma vez para cima do ecrã
    const acima = new IntersectionObserver(([e]) => setPreso(!e.isIntersecting), { rootMargin: '-73px 0px 100000px 0px' });
    const abaixo = new IntersectionObserver(([e]) => setNoFim(!e.isIntersecting), { rootMargin: '-100% 0px 100000px 0px' });
    if (marcaTopo.current) acima.observe(marcaTopo.current);
    if (marcaFim.current) abaixo.observe(marcaFim.current);
    return () => { acima.disconnect(); abaixo.disconnect(); };
  }, []);

  // ao voltar de um imóvel (botão «voltar»), o mesmo sítio da lista
  const navegar = useNavigate();
  const navegacao = useNavigationType();
  const [posicao] = useState(() => (navegacao === 'POP' ? lerPosicao(escreverFiltros(filtros).toString()) : null));
  const [quantos, setQuantos] = useState(posicao?.quantos || POR_VEZ);
  const [todosVendidos, setTodosVendidos] = useState(posicao?.vendidos || false);
  const reposto = useRef(!posicao);
  useEffect(() => {
    if (reposto.current || estado !== 'pronto' || !posicao) return;
    reposto.current = true;
    requestAnimationFrame(() => window.scrollTo({ top: posicao.y, behavior: 'instant' as ScrollBehavior }));
  }, [estado, posicao]);
  const guardarPosicao = (e: React.MouseEvent) => {
    if (!(e.target as Element).closest('a')) return;
    try {
      const p: Posicao = { filtros: escreverFiltros(filtros).toString(), y: window.scrollY, quantos, vendidos: todosVendidos };
      sessionStorage.setItem(POSICAO, JSON.stringify(p));
    } catch {
      /* sem armazenamento: a lista abre no início */
    }
  };

  const mudar = useCallback((f: Partial<FiltrosImoveis>) => {
    setFiltros(a => ({ ...a, ...f }));
    setQuantos(POR_VEZ);
  }, []);
  const mudarPorFora = (f: Partial<FiltrosImoveis>) => {
    mudar(f);
    setVersao(v => v + 1);
  };
  const limpar = () => {
    setSoFavoritos(false);
    mudarPorFora({ ...SEM_FILTROS, ordem: filtros.ordem });
  };

  // O endereço acompanha os filtros (com uma pequena espera, porque quem escreve muda muitas vezes seguidas) e um endereço novo
  // (o menu, o botão «voltar») muda os filtros. «escrito»: o que esta página lá pôs, para não o ler de volta.
  const escrito = useRef(searchParams.toString());
  useEffect(() => {
    if (searchParams.toString() === escrito.current) return;
    escrito.current = searchParams.toString();
    setFiltros(lerFiltros(searchParams));
    setVersao(v => v + 1);
  }, [searchParams]);
  useEffect(() => {
    const espera = window.setTimeout(() => {
      const atual = new URLSearchParams(window.location.search);
      const novo = escreverFiltros(filtros, atual);
      if (novo.toString() === atual.toString()) return;
      escrito.current = novo.toString();
      setSearchParams(novo, { replace: true });
    }, 350);
    return () => window.clearTimeout(espera);
  }, [filtros, setSearchParams]);

  // desce até uma secção (os resultados ou o mapa)
  const descer = (secao: Element | null) =>
    secao?.scrollIntoView({
      block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    });

  // Abrir o mapa é um passo novo: «voltar» fecha-o. Fechá-lo no botão, sem ter mudado os filtros, também volta atrás, para o
  // histórico não ficar com a lista repetida. No computador e no tablet, a página desce até o mapa ficar inteiro à vista.
  const antesDoMapa = useRef<string | null>(null);
  const mudarVista = (mapa: boolean) => {
    if (mapa === noMapa) return;
    const q = new URLSearchParams(window.location.search);
    q.delete('vista');
    const lista = q.toString();
    if (mapa) q.set('vista', 'mapa');
    escrito.current = q.toString();
    if (!mapa && antesDoMapa.current === lista) navegar(-1);
    else setSearchParams(q, { replace: !mapa });
    antesDoMapa.current = mapa ? lista : null;
    if (ecra !== 'telemovel') descer(marcaTopo.current);
  };
  // com o mapa a ocupar o ecrã todo, a página não anda por trás e Esc fecha-o
  const mapaInteiro = noMapa && ecra === 'telemovel';
  useEffect(() => {
    if (!mapaInteiro) return;
    const deslizar = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = deslizar; };
  }, [mapaInteiro]);

  const carregar = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('properties')
        .select('*')
        .eq('is_published', true)
        .order('created_at', { ascending: false });
      if (error) throw error;
      ultimaLeitura = (data || []) as Imovel[];
      setImoveis(ultimaLeitura);
      setEstado('pronto');
    } catch (erro) {
      console.error('Erro ao carregar os imóveis:', erro);
      setEstado(ultimaLeitura.length ? 'pronto' : 'erro');
    }
  }, []);
  useEffect(() => {
    carregar();
  }, [carregar]);

  const locais = useMemo(() => locaisDosImoveis(imoveis.filter(i => !vendido(i))), [imoveis]);
  const semTipo = useMemo(
    () =>
      filtrarImoveis(imoveis, { ...filtros, tipo: 'all' }, { titulo: i => tRow(i, 'title'), descricao: i => tRow(i, 'description') }).filter(
        i => !soFavoritos || favoritos.includes(String(i.id))
      ),
    [imoveis, filtros, tRow, soFavoritos, favoritos]
  );
  const doTipo = useMemo(
    () => semTipo.filter(i => (filtros.tipo === 'all' ? soFavoritos || !ehEmpreendimento(i) : semAcentos(i.type) === filtros.tipo)),
    [semTipo, filtros.tipo, soFavoritos]
  );
  const resultados = useMemo(() => {
    const lista = ordenarImoveis(doTipo.filter(i => !vendido(i)), filtros.ordem);
    return filtros.tipo === 'empreendimento' && filtros.ordem === 'newest' ? comDestaquePrimeiro(lista) : lista;
  }, [doTipo, filtros.tipo, filtros.ordem]);
  // a parte dos empreendimentos segue a pesquisa (local, tipologia, preço…), mas não o tipo escolhido
  const empreendimentos =
    soFavoritos || filtros.tipo === 'empreendimento'
      ? []
      : comDestaquePrimeiro(ordenarImoveis(semTipo.filter(i => ehEmpreendimento(i) && !vendido(i)), filtros.ordem));
  // o primeiro em destaque e os outros por baixo (três numa linha ou dois, mais largos); se forem só dois, ficam lado a lado
  const empreendimentosAVista = empreendimentos.slice(0, EMPREENDIMENTOS_A_VISTA);
  // «Casas que já encontraram novos proprietários»: só casas (um restaurante vendido, por exemplo, não aparece)
  const vendidos = ordenarImoveis(doTipo.filter(i => vendido(i) && ehCasa(i)), 'newest');
  const marcados = imoveis.filter(i => favoritos.includes(String(i.id))).length;

  const n = resultados.length;
  const comReservas = resultados.some(i => i.availability_status === 'reservado');
  const textoTotal = comReservas
    ? n === 1 ? t('lista.imoveisUm') : t('lista.imoveis', { n })
    : n === 1 ? t('lista.disponiveisUm') : t('lista.disponiveis', { n });

  // os filtros escolhidos, cada um com o seu ✕
  const intervalo = ([a, b]: [number, number], [zero, limite]: [number, number], formatar: (v: number) => string) =>
    a > zero && b < limite ? `${formatar(a)} – ${formatar(b)}` : a > zero ? t('lista.etiquetaDesde', { valor: formatar(a) }) : t('lista.etiquetaAte', { valor: formatar(b) });
  const comPreco = filtros.preco[0] > PRECO_MIN || filtros.preco[1] < PRECO_MAX;
  const comArea = filtros.area[0] > AREA_MIN || filtros.area[1] < AREA_MAX;
  const estadoEscolhido = ESTADOS.find(e => e[0] === filtros.estado);
  const daBarra: [string, Partial<FiltrosImoveis>][] = [];
  const extras: [string, Partial<FiltrosImoveis>][] = [];
  if (filtros.tipo !== 'all') daBarra.push([TIPOS.includes(filtros.tipo) ? t(`lista.tipos.${filtros.tipo}`) : filtros.tipo, { tipo: 'all' }]);
  if (filtros.distrito !== 'all') daBarra.push([filtros.distrito, { distrito: 'all' }]);
  if (filtros.local.trim()) daBarra.push([filtros.local.trim(), { local: '' }]);
  if (filtros.quartos !== 'all') daBarra.push([t('lista.etiquetaTipologia', { n: rotuloQuartos(filtros.quartos) }), { quartos: 'all' }]);
  if (comPreco) daBarra.push([intervalo(filtros.preco, [PRECO_MIN, PRECO_MAX], formatarPreco), { preco: [PRECO_MIN, PRECO_MAX] }]);
  if (filtros.wc !== 'all') extras.push([t('lista.wc', { n: rotuloQuartos(filtros.wc) }), { wc: 'all' }]);
  if (comArea) extras.push([intervalo(filtros.area, [AREA_MIN, AREA_MAX], v => `${v} m²`), { area: [AREA_MIN, AREA_MAX] }]);
  if (estadoEscolhido) extras.push([t(estadoEscolhido[1]), { estado: 'all' }]);
  if (filtros.classe !== 'all') extras.push([t('lista.etiquetaClasse', { n: filtros.classe }), { classe: 'all' }]);
  const etiquetas = [...daBarra, ...extras];
  const naFolha = extras.length + (filtros.quartos !== 'all' ? 1 : 0) + (comPreco ? 1 : 0);

  // o destaque ocupa a primeira linha, a partir do tablet: só na lista completa (ou na dos empreendimentos), pela ordem de origem
  const listaCompleta = !etiquetas.length || (filtros.tipo === 'empreendimento' && etiquetas.length === 1);
  const comDestaque = n > 3 && listaCompleta && !soFavoritos && filtros.ordem === 'newest';
  // sem destaque, os últimos um ou dois aparecem logo, em vez de um botão «Ver mais imóveis» só para eles
  const aVista = resultados.slice(0, comDestaque ? quantos + 1 : n < quantos + 3 ? n : quantos);

  const irParaFiltros = () => {
    descer(zonaPesquisa.current);
    zonaPesquisa.current?.focus({ preventScroll: true });
  };
  const quantosFiltros = (total: number) => total > 0 && <span className="rounded-full bg-[#1f5d99] px-2 py-0.5 text-[12px] leading-[1.35] text-white">{total}</span>;
  const cartao = (imovel: Imovel, formato: 'normal' | 'destaque' | 'linha' | 'largo', prioridade: boolean) => (
    <CartaoImovelLista
      imovel={imovel}
      formato={formato}
      prioridade={prioridade}
      favorito={favoritos.includes(String(imovel.id))}
      trocarFavorito={() => trocarFavorito(String(imovel.id))}
    />
  );
  const verMais = n > aVista.length && (
    <div className="mt-10 flex justify-center">
      <button type="button" onClick={() => setQuantos(q => q + POR_VEZ)} className={`${BOTAO_CONTORNO} h-[52px] min-w-[240px]`}>
        {t('lista.verMais')}
      </button>
    </div>
  );
  const mapa = Mapa ? (
    <Mapa imoveis={resultados} marcado={marcado} />
  ) : (
    <div className="flex h-full items-center justify-center bg-[#e6edf3] px-6 text-center text-[15px] text-[#4b5b67]" role="status">
      {t(erroMapa ? 'lista.mapa.erro' : 'lista.mapa.aCarregar')}
    </div>
  );
  const grelha = (
    <>
      {/* cada cartão dentro de um invólucro «grid», para ocupar a altura da fila; os da mesma fila um a seguir ao outro */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
        {aVista.map((imovel, i) => {
          const destaque = comDestaque && i === 0;
          const coluna = (comDestaque ? i + 2 : i) % 3;
          return (
            <motion.div key={imovel.id} className={`grid min-w-0 ${destaque ? 'sm:col-span-2 lg:col-span-3' : ''}`} {...aparecer(destaque ? 0 : coluna * 0.12)}>
              {cartao(imovel, destaque ? 'destaque' : 'normal', i < 3)}
            </motion.div>
          );
        })}
      </div>
      {verMais}
    </>
  );

  // Os cartões aparecem ao deslizar, como nas outras páginas (src/lib/aparecer.ts). O topo e os filtros ficam parados e a faixa
  // «Está a pensar vender o seu imóvel?» continua sem efeito (decisão do Carlos, 15/12).
  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-white pt-[72px]">
        {/* Topo */}
        <section className="relative isolate bg-[#1d2c4a] text-white" aria-labelledby="lista-titulo">
          <div className="absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
            <img src={FOTO_TOPO} alt="" decoding="async" className="h-full w-full object-cover object-center" />
            <span className="absolute inset-0 lg:hidden" style={{ backgroundImage: GRADIENTE_TELEMOVEL }} />
            <span className="absolute inset-0 hidden lg:block" style={{ backgroundImage: GRADIENTE_COMPUTADOR }} />
          </div>
          <div className="mx-auto max-w-7xl px-4 pb-[54px] pt-7 sm:px-6 sm:pb-[86px] sm:pt-9 md:pt-14 lg:px-8 lg:pb-[102px] lg:pt-16">
            <h1 id="lista-titulo" className="text-[30px] font-bold leading-[1.15] tracking-[-0.02em] sm:text-[32px] md:text-[42px]">
              {t('imovel.listaTitulo')}
            </h1>
            <p className="mt-2.5 max-w-[640px] text-[15.5px] leading-[1.55] text-white/90 sm:text-[16px] md:mt-4 md:text-[17px]">{t('lista.texto')}</p>
          </div>
        </section>
        <div className="relative z-20 mx-auto -mt-[34px] max-w-7xl px-4 sm:-mt-[46px] sm:px-6 lg:px-8">
          {/* onde o botão «Filtros» da linha presa leva (com espaço para o cabeçalho e o caminho «Imóveis › Catálogo») */}
          <span ref={zonaPesquisa} tabIndex={-1} className="block scroll-mt-[124px] outline-none" />
          <PesquisaImoveis key={versao} inicial={filtros} locais={locais} aoMudar={mudar} aoPesquisar={() => descer(zonaResultados.current)} />
        </div>
        <div className="mx-auto mt-5 max-w-7xl px-4 max-sm:hidden sm:px-6 lg:px-8">
          <PainelFiltros filtros={filtros} mudar={mudar} />
        </div>

        {/* Imóveis disponíveis (quantos são, só o ouve quem usa um leitor de ecrã) */}
        <section ref={zonaResultados} className="scroll-mt-[72px] pb-10 pt-4 sm:pt-2 md:pb-12" aria-labelledby="lista-resultados">
          <h2 id="lista-resultados" aria-live="polite" className="sr-only">
            {estado === 'pronto' ? textoTotal : estado === 'erro' ? t('comum.todosImoveis') : t('comum.aCarregarImoveis')}
          </h2>

          {/* A ordem e Lista/Mapa: a partir do tablet, esta linha fica presa por baixo do cabeçalho, com um botão para voltar aos
              filtros. Presa, fica no lugar do caminho «Imóveis › Catálogo» (Breadcrumbs, z-40); solta, por baixo das listas da
              barra de pesquisa (z-20) */}
          <div ref={marcaTopo} aria-hidden="true" className="h-px scroll-mt-[70px]" />
          <div className={`relative bg-white transition-shadow duration-200 sm:sticky sm:top-[72px] ${preso ? 'z-[41] sm:shadow-[0_10px_24px_-14px_rgba(13,34,51,0.4)]' : 'z-10'}`}>
            <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 sm:gap-3 sm:px-6 lg:px-8">
              <button type="button" onClick={() => setFolha(true)} aria-haspopup="dialog" className={`${BOTAO_CONTORNO} flex-none !px-3.5 sm:hidden`}>
                <SlidersHorizontal className="h-[18px] w-[18px]" aria-hidden="true" />
                {t('filtros.filtros')}
                {quantosFiltros(naFolha)}
              </button>
              {preso && (
                <button type="button" onClick={irParaFiltros} className={`${BOTAO_CONTORNO} flex-none max-sm:hidden`}>
                  <SlidersHorizontal className="h-[18px] w-[18px]" aria-hidden="true" />
                  {t('filtros.filtros')}
                  {quantosFiltros(etiquetas.length)}
                </button>
              )}
              <span className="flex-1" />
              {(marcados > 0 || soFavoritos) && (
                <button
                  type="button"
                  aria-pressed={soFavoritos}
                  onClick={() => setSoFavoritos(a => !a)}
                  className={`${BOTAO_CONTORNO} flex-none !px-3.5 ${soFavoritos ? '!border-[#0d2233] !bg-[#0d2233] !text-white' : ''}`}
                >
                  <Heart className={`h-[18px] w-[18px] ${soFavoritos ? 'fill-white' : 'fill-[#1f5d99] text-[#1f5d99]'}`} aria-hidden="true" />
                  <span className="max-sm:sr-only">{t('lista.favoritos')}</span>
                  <span className="tabular-nums">{marcados}</span>
                </button>
              )}
              <label className="min-w-0">
                <span className="sr-only">{t('lista.ordenar')}</span>
                <select
                  value={filtros.ordem}
                  onChange={e => mudar({ ordem: e.target.value })}
                  className="h-11 w-full max-w-[180px] truncate rounded-[10px] border border-[#c9d6e2] bg-white px-3 text-base text-[#0d2233] focus:border-[#479fd0] focus:outline-none focus:ring-[3px] focus:ring-[#479fd0]/[0.18] sm:w-[220px] sm:max-w-none sm:text-[15px]"
                >
                  {ORDENS.map(([v, chave]) => <option key={v} value={v}>{t(chave)}</option>)}
                </select>
              </label>
              <div className="hidden h-11 flex-none rounded-[10px] border border-[#c9d6e2] bg-white p-[3px] sm:flex" role="group" aria-label={t('lista.vista.nome')}>
                {([[false, LayoutGrid, 'lista'], [true, IconeMapa, 'mapa']] as const).map(([valor, Icone, chave]) => (
                  <button
                    key={chave}
                    type="button"
                    aria-pressed={noMapa === valor}
                    onClick={() => mudarVista(valor)}
                    className={`inline-flex items-center gap-2 rounded-[7px] px-3 text-[15px] font-semibold lg:px-3.5 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1689cd] ${
                      noMapa === valor ? 'bg-[#0d2233] text-white' : 'text-[#0d2233] hover:bg-[#eef4fa]'
                    }`}
                  >
                    <Icone className="h-[17px] w-[17px]" aria-hidden="true" />
                    {t(`lista.vista.${chave}`)}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="mx-auto max-w-7xl px-4 pt-2 sm:px-6 sm:pt-4 lg:px-8" onClickCapture={guardarPosicao}>
            {etiquetas.length > 0 && (
              <div className="mb-6 flex flex-wrap items-center gap-2">
                {etiquetas.map(([nome, tirar]) => (
                  <button
                    key={nome}
                    type="button"
                    onClick={() => mudarPorFora(tirar)}
                    aria-label={t('lista.retirarFiltro', { nome })}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#e6f0f9] pl-3.5 pr-2.5 text-[14px] text-[#0d2233] transition-colors hover:bg-[#d5e6f5] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#1689cd]"
                  >
                    {nome}
                    <X className="h-4 w-4 text-[#4b5b67]" aria-hidden="true" />
                  </button>
                ))}
                <button type="button" onClick={limpar} className="h-9 rounded px-2 text-[14px] font-semibold text-[#1f5d99] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#1689cd]">
                  {t('filtros.limparTodos')}
                </button>
              </div>
            )}

            {estado === 'a-carregar' && (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7" aria-hidden="true">
                {[0, 1, 2, 3].map(i => (
                  <div key={i} className={`overflow-hidden rounded-[14px] border border-[#e8eef3] motion-safe:animate-pulse ${i ? '' : 'sm:col-span-2 sm:flex sm:h-[330px] sm:items-center lg:col-span-3 lg:h-[440px]'}`}>
                    <div className={`aspect-[4/3] bg-[#eaf0f5] ${i ? '' : 'sm:aspect-auto sm:h-full sm:w-1/2 lg:w-[59%]'}`} />
                    <div className={`space-y-3 p-5 ${i ? '' : 'sm:flex-1 lg:px-12'}`}><div className="h-3.5 w-1/3 rounded bg-[#eaf0f5]" /><div className="h-5 w-4/5 rounded bg-[#eaf0f5]" /><div className="h-6 w-2/5 rounded bg-[#eaf0f5]" /></div>
                  </div>
                ))}
              </div>
            )}

            {estado === 'erro' && (
              <div className="rounded-[14px] border border-[#dbe5f0] bg-[#f7fafd] px-6 py-12 text-center" role="alert">
                <p className="text-[18px] font-semibold text-[#0d2233]">{t('lista.erro')}</p>
                <button type="button" onClick={() => { setEstado('a-carregar'); carregar(); }} className={`${BOTAO_CONTORNO} mt-5`}>{t('lista.tentar')}</button>
              </div>
            )}

            {estado === 'pronto' && n === 0 && (
              <div className="rounded-[14px] border border-[#dbe5f0] bg-[#f7fafd] px-6 py-12 text-center">
                <p className="text-[18px] font-semibold text-[#0d2233]">{t('lista.semResultados')}</p>
                <p className="mt-2 text-[15px] text-[#4b5b67]">
                  {empreendimentos.length ? t(empreendimentos.length === 1 ? 'lista.semResultadosEmpUm' : 'lista.semResultadosEmp') : t('lista.semResultadosTexto')}
                </p>
                <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                  <Link
                    to="/contactos"
                    className="inline-flex h-11 items-center justify-center rounded-[10px] bg-[#0d2233] px-5 text-[15px] font-semibold text-white transition-colors hover:bg-[#163a55] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1689cd]"
                  >
                    {t('lista.dizer')}
                  </Link>
                  <button type="button" onClick={limpar} className={BOTAO_CONTORNO}>{t('filtros.limparTodos')}</button>
                </div>
              </div>
            )}

            {estado === 'pronto' && n > 0 && (!noMapa || ecra === 'telemovel') && grelha}
            {estado === 'pronto' && n > 0 && noMapa && ecra === 'tablet' && (
              <>
                <div className="mb-6 h-[460px] overflow-hidden rounded-[14px] border border-[#dbe5f0]">{mapa}</div>
                {grelha}
              </>
            )}
            {estado === 'pronto' && n > 0 && noMapa && ecra === 'computador' && (
              <div className="grid grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] items-start gap-7">
                <div>
                  <div className="grid gap-5">
                    {aVista.map((imovel, i) => (
                      <motion.div
                        key={imovel.id}
                        className="grid min-w-0"
                        onPointerEnter={() => setMarcado(String(imovel.id))}
                        onPointerLeave={() => setMarcado(null)}
                        onFocus={() => setMarcado(String(imovel.id))}
                        onBlur={() => setMarcado(null)}
                        {...aparecer()}
                      >
                        {cartao(imovel, 'linha', i < 4)}
                      </motion.div>
                    ))}
                  </div>
                  {verMais}
                </div>
                <div className="sticky top-[160px] h-[calc(100vh-184px)] min-h-[420px] overflow-hidden rounded-[14px] border border-[#dbe5f0]">{mapa}</div>
              </div>
            )}
          </div>
          <div ref={marcaFim} aria-hidden="true" className="h-px" />
        </section>

        {estado === 'pronto' && empreendimentos.length > 0 && (
          <section className="bg-[#f5f8fb] py-10 md:py-12" aria-labelledby="lista-empreendimentos">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" onClickCapture={guardarPosicao}>
              <motion.div {...aparecer()}>
                <h2 id="lista-empreendimentos" className={TITULO}>{t('lista.tipos.empreendimento')}</h2>
              </motion.div>
              <div className="mt-6 grid gap-5 sm:grid-cols-6 md:mt-7 lg:gap-7">
                {empreendimentosAVista.map((imovel, i) => {
                  const destaque = i === 0 && empreendimentosAVista.length !== 2, emTres = empreendimentosAVista.length === 4;
                  const largura = destaque ? 'sm:col-span-6' : emTres ? 'sm:col-span-3 md:col-span-2 sm:max-md:last:col-span-6' : 'sm:col-span-3';
                  return (
                    <motion.div key={imovel.id} className={`grid min-w-0 ${largura}`} {...aparecer(destaque ? 0 : (emTres ? i - 1 : i % 2) * 0.12)}>
                      {cartao(imovel, destaque ? 'destaque' : emTres ? 'normal' : 'largo', false)}
                    </motion.div>
                  );
                })}
              </div>
              {empreendimentos.length > EMPREENDIMENTOS_A_VISTA && (
                <div className="mt-10 flex justify-center">
                  <button
                    type="button"
                    onClick={() => { mudarPorFora({ tipo: 'empreendimento' }); descer(zonaResultados.current); }}
                    className={`${BOTAO_CONTORNO} h-[52px] min-w-[240px]`}
                  >
                    {t('lista.todosEmpreendimentos')}
                  </button>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Imóveis vendidos e a faixa de quem quer vender */}
        <section className="py-10 md:py-12" aria-labelledby={vendidos.length ? 'lista-vendidos' : undefined}>
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {vendidos.length > 0 && (
              <div className="mb-10 md:mb-12">
                <motion.div {...aparecer()}>
                  <h2 id="lista-vendidos" className={TITULO}>{t('lista.vendidos')}</h2>
                </motion.div>
                <div className="mt-7 grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4 lg:gap-6" onClickCapture={guardarPosicao}>
                  {(todosVendidos ? vendidos : vendidos.slice(0, VENDIDOS_A_VISTA)).map((imovel, i) => (
                    <motion.div key={imovel.id} className="grid min-w-0" {...aparecer((i % 4) * 0.1)}>
                      <CartaoImovelLista imovel={imovel} formato="vendido" />
                    </motion.div>
                  ))}
                </div>
                {vendidos.length > VENDIDOS_A_VISTA && !todosVendidos && (
                  <div className="mt-8 flex justify-center">
                    <button type="button" onClick={() => setTodosVendidos(true)} className={BOTAO_CONTORNO}>
                      {t('lista.verVendidos', { n: vendidos.length })}
                    </button>
                  </div>
                )}
              </div>
            )}
            <FaixaVenderImoveis idTitulo="lista-faixa-vender" />
          </div>
        </section>
      </div>

      {/* no telemóvel, ao descer pela lista: filtros e mapa sempre à mão (o botão do telefone fica à direita) */}
      {createPortal(
        <AnimatePresence>
          {ecra === 'telemovel' && preso && !noFim && !noMapa && !folha && estado === 'pronto' && n > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="fixed bottom-[29px] left-4 z-40 flex h-12 overflow-hidden rounded-full bg-[#0d2233] text-[15px] font-semibold text-white shadow-[0_12px_28px_-8px_rgba(13,34,51,0.7)]"
            >
              <button type="button" onClick={() => setFolha(true)} aria-haspopup="dialog" className="flex items-center gap-2 pl-5 pr-4 active:bg-white/10">
                <SlidersHorizontal className="h-[18px] w-[18px]" aria-hidden="true" />
                {t('filtros.filtros')}
                {quantosFiltros(naFolha)}
              </button>
              <span className="my-3 w-px bg-white/25" aria-hidden="true" />
              <button type="button" onClick={() => mudarVista(true)} className="flex items-center gap-2 pl-4 pr-5 active:bg-white/10">
                <IconeMapa className="h-[18px] w-[18px]" aria-hidden="true" />
                {t('lista.vista.mapa')}
              </button>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* no telemóvel, o mapa ocupa o ecrã todo */}
      {mapaInteiro && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t('lista.mapa.nome')}
          className="fixed inset-0 z-[9990] flex flex-col bg-white"
          onKeyDown={e => { if (e.key === 'Escape') mudarVista(false); }}
          onClickCapture={guardarPosicao}
        >
          <div className="flex h-[60px] flex-none items-center justify-between gap-3 border-b border-[#e0e7ee] px-3">
            <button type="button" autoFocus onClick={() => mudarVista(false)} className={`${BOTAO_CONTORNO} !border-transparent !px-2`} aria-label={t('lista.mapa.fechar')}>
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
              {t('lista.vista.lista')}
            </button>
            <p className="truncate text-[15px] font-semibold text-[#0d2233]" aria-live="polite">{estado === 'pronto' ? textoTotal : ''}</p>
            <button type="button" onClick={() => setFolha(true)} aria-haspopup="dialog" className={`${BOTAO_CONTORNO} !px-3`}>
              <SlidersHorizontal className="h-[18px] w-[18px]" aria-hidden="true" />
              <span className="sr-only">{t('filtros.filtros')}</span>
              {quantosFiltros(naFolha)}
            </button>
          </div>
          <div className="min-h-0 flex-1">{mapa}</div>
        </div>,
        document.body
      )}

      {folha && (
        <FolhaFiltros
          filtros={filtros}
          mudar={mudarPorFora}
          fechar={() => setFolha(false)}
          limpar={() => mudarPorFora({ ...SEM_FILTROS, ordem: filtros.ordem, tipo: filtros.tipo, local: filtros.local, distrito: filtros.distrito })}
          ativos={naFolha}
          textoVer={n === 0 ? t('lista.verLista') : n === 1 ? t('lista.verImoveisUm') : t('lista.verImoveis', { n })}
        />
      )}
    </MotionConfig>
  );
};

export default PropertyListPage;
