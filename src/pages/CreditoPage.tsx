import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import {
  BadgeCheck,
  BarChart3,
  BookOpen,
  Briefcase,
  Building2,
  Calculator,
  CalendarCheck,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  Coins,
  Contact,
  CreditCard,
  FileCheck2,
  FileText,
  Handshake,
  Hash,
  Home,
  Info,
  Landmark,
  MapPin,
  MessageCircleMore,
  Percent,
  PiggyBank,
  Receipt,
  Ruler,
  ScrollText,
  ShieldCheck,
  UserRound,
  Users,
  Wallet,
  Wrench,
  Zap,
  Hammer,
  RefreshCw,
  Search,
} from 'lucide-react';
import SimuladoresCredito from '../components/SimuladoresCredito';
import { sendEmail, FormData } from '../utils/emailService';
import { aparecer } from '../lib/aparecer';
import '../styles/CreditoInteracao.css';

/*
 * Página /credito — versão nova, em PRÉ-VISUALIZAÇÃO (3.ª versão a 17/12/2026; 4.ª e 5.ª versões a 18/12/2026, pedidos do Carlos).
 *
 * Onde se mudam as coisas:
 * - Todos os textos: src/i18n/locales/pt.json, secção "creditoPagina", pela ordem da página (topo, vantagens, ajuda,
 *   análise, bancos, simuladores, como funciona, proposta, documentos, formulário, faq).
 * - Documentação: "creditoPagina.documentos" — cada categoria tem título, resumo (o texto curto da navegação), introdução,
 *   os documentos (título e explicação) e a faixa do fundo do painel.
 * - Perguntas frequentes: "creditoPagina.faq" — título, introdução, as 5 categorias (cada uma com as suas perguntas;
 *   cada resposta é uma lista de parágrafos, e { "lista": [...] } faz uma lista com marcas), nota legal e data de revisão.
 * - Simuladores: src/components/SimuladoresCredito.tsx (contas e tabelas); textos em "creditoPagina.simuladores" e "creditoPagina.sim".
 * - Título e descrição para o Google: "seo.credito" (pt.json) e server/og.ts.
 * - Efeito dos cartões ao passar o rato: src/styles/CreditoInteracao.css.
 * - Aqui em baixo: as fotografias, os ícones e os logótipos dos bancos.
 * 4.ª versão (18/12): saíram o aviso da análise, a nota dos simuladores, o fecho do FAQ («Não encontrou a resposta…») e o
 * bloco legal do fim (Lacerda & Kiala) — só nesta página; o texto "credito.lacerda" continua no pt.json, sem mudanças.
 * 5.ª versão (18/12): saem os botões do topo e a secção «Mais clareza. Menos burocracia.»; conteúdo sempre na largura das
 * outras páginas (max-w-7xl); simuladores num bloco escuro com fotografia; formulário a toda a largura, como o da página
 * Imóveis; documentação com navegação e painéis.
 * 6.ª versão (19/12): sai a última frase do topo, a frase do resultado no simulador «Que casa posso comprar?», a nota por
 * baixo do botão do formulário e o 2.º parágrafo da introdução do FAQ; aviso legal novo (4 parágrafos, mais legível); a
 * secção «Que documentação poderá ser necessária?» fica escondida (ver MOSTRAR_DOCUMENTACAO).
 */

// Fotografia do topo. PROVISÓRIA: é a do topo da página Sobre nós.
const FOTO_TOPO = '/fotos/SobrePage-foto.webp';
// Fotografia do bloco dos simuladores: o Porto visto de cima, sem pessoas (a do topo da página inicial).
const FOTO_SIMULADORES = '/fotos/HomePage-foto.webp';
// Fotografia por trás do formulário: uma casa, sem pessoas (a mesma do formulário da página inicial).
const FOTO_FORMULARIO = '/fotos/estudo-mercado.webp';

// Azul-escuro por cima das fotografias, para as letras se lerem bem e a fotografia ficar discreta.
const AZUL_SIMULADORES_COMPUTADOR =
  'linear-gradient(100deg, rgba(13,34,51,0.96) 0%, rgba(13,34,51,0.9) 42%, rgba(13,34,51,0.76) 100%)';
const AZUL_SIMULADORES_TELEMOVEL =
  'linear-gradient(180deg, rgba(13,34,51,0.88) 0%, rgba(13,34,51,0.94) 40%, rgba(13,34,51,0.97) 100%)';
const AZUL_FORMULARIO_COMPUTADOR =
  'linear-gradient(100deg, rgba(13,34,51,0.97) 0%, rgba(13,34,51,0.93) 40%, rgba(13,34,51,0.82) 68%, rgba(13,34,51,0.74) 100%)';
const AZUL_FORMULARIO_TELEMOVEL =
  'linear-gradient(180deg, rgba(13,34,51,0.62) 0, rgba(13,34,51,0.86) 140px, #0d2233 290px, #0d2233 100%)';

// Largura e margens do conteúdo: as mesmas do cabeçalho e das outras páginas do site.
const MARGENS = 'mx-auto max-w-7xl px-4 sm:px-6 lg:px-8';
// Espaço por cima e por baixo de cada secção.
const ESPACO = 'py-14 md:py-[72px]';

// Ícones, pela mesma ordem dos textos em pt.json.
const ICONES_VANTAGENS: LucideIcon[] = [Landmark, ClipboardList, MessageCircleMore, Handshake];
const ICONES_AJUDA: LucideIcon[] = [Home, BarChart3, Wrench, Coins];
const ICONES_ANALISE: LucideIcon[] = [Briefcase, Percent, PiggyBank, ClipboardList];
const ICONES_SIMULADORES: LucideIcon[] = [Home, Calculator, Receipt, ShieldCheck];
// Secção «Que documentação poderá ser necessária?»: escondida a pedido do Carlos (19/12/2026), para já. O componente
// (Documentacao) e os textos (pt.json, "documentos…") ficam guardados: para a voltar a mostrar, basta mudar para true.
const MOSTRAR_DOCUMENTACAO = false;
// Aviso legal por baixo do FAQ (os 4 parágrafos e «Informação revista em…»): retirado a pedido do Carlos (22/12/2026). Os
// textos ficam guardados no pt.json ("creditoPagina.faq.notaLegal" e "faq.revisao"): para o voltar a mostrar, basta mudar
// para true.
const MOSTRAR_AVISO_LEGAL = false;
// Documentação: um ícone por categoria (navegação) e um por documento (painéis), pela ordem de "creditoPagina.documentos".
const ICONES_DOCUMENTOS: LucideIcon[] = [UserRound, Wallet, Landmark, Briefcase, Home];
const ICONES_DOCUMENTOS_ITENS: LucideIcon[][] = [
  [Contact, Hash, MapPin, Users],
  [FileText, Receipt, Building2, ScrollText, Coins],
  [Landmark, ClipboardList, CreditCard, Wallet],
  [CalendarCheck, Receipt, FileText, Calculator, ShieldCheck],
  [BookOpen, FileCheck2, BadgeCheck, Zap, Ruler],
];

// Bloco de vantagens (por baixo do topo): no computador, um elemento em destaque de cada vez, a cada 4 segundos.
const VANTAGEM_SEGUNDOS = 4;

// Bancos do carrossel, pela ordem pedida pelo Carlos (18/12): exatamente estes dez, nem mais nem menos.
// Logótipos oficiais, descarregados a 18/12 dos sites das próprias instituições e usados tal como vieram (cores, proporções e
// qualidade de origem), em public/logos-bancos. "proporcao" = largura ÷ altura do ficheiro: cada logótipo ocupa a mesma
// área, para terem todos um peso visual parecido; "ajuste" (opcional) corrige à vista um caso que pareça maior ou menor.
// Os da Bankinter (bankinter.svg) e da Caixa Geral de Depósitos (cgd.png) foram enviados pelo Carlos a 21/12 (os sites
// destes dois bancos recusam transferências automáticas). O da CGD veio em tamanho pequeno (160 x 96, transparente): só se
// tiraram as margens vazias; se houver um SVG ou um PNG maior, basta trocar o ficheiro e a "proporcao".
interface Banco {
  nome: string;
  src?: string;
  proporcao: number;
  ajuste?: number;
}

const BANCOS: Banco[] = [
  { nome: 'ABANCA', src: '/logos-bancos/abanca.svg', proporcao: 144 / 26 },
  { nome: 'Banco CTT', src: '/logos-bancos/banco-ctt.png', proporcao: 240 / 48 },
  { nome: 'Bankinter', src: '/logos-bancos/bankinter.svg', proporcao: 230 / 36 },
  { nome: 'Caixa Geral de Depósitos', src: '/logos-bancos/cgd.png', proporcao: 152 / 44, ajuste: 1.4 }, // letra fina: um pouco maior para ter o peso dos outros
  { nome: 'Crédito Agrícola', src: '/logos-bancos/credito-agricola.svg', proporcao: 92 / 48 },
  { nome: 'Millennium BCP', src: '/logos-bancos/millennium-bcp.svg', proporcao: 160 / 48 },
  { nome: 'Novo Banco', src: '/logos-bancos/novo-banco.svg', proporcao: 212.26 / 31 },
  { nome: 'Santander', src: '/logos-bancos/santander.svg', proporcao: 180 / 32 },
  { nome: 'UCI', src: '/logos-bancos/uci.svg', proporcao: 73.737 / 40 },
  { nome: 'Banco BPI', src: '/logos-bancos/bpi.png', proporcao: 472 / 86 },
];

const AREA_LOGO = 3600; // px² de cada logótipo no computador (no telemóvel, um pouco menos: --escala-logos)
const LARGURA_MAXIMA_LOGO = 170;
const SEGUNDOS_POR_LOGO = 6; // o carrossel avança o espaço de um logótipo a cada 6 segundos: lento e contínuo
const DURACAO_SETA = 600; // ms que demora a passar um logótipo ao carregar nas setas
const PAUSA_DEPOIS_DE_MEXER = 1500; // ms parado depois de a pessoa o puxar ou usar as setas
const MASCARA_CARROSSEL = 'linear-gradient(to right, transparent 0, #000 7%, #000 93%, transparent 100%)';

const larguraLogo = (banco: Banco) =>
  Math.round(Math.min(LARGURA_MAXIMA_LOGO, Math.sqrt(AREA_LOGO * banco.proporcao) * (banco.ajuste ?? 1)));

interface Cartao {
  titulo: string;
  texto: string;
}

interface GrupoProposta {
  titulo: string;
  itens: Cartao[];
}

interface CategoriaDocumentos {
  titulo: string;
  resumo: string;
  intro: string;
  documentos: Cartao[];
  faixa?: Cartao;
}

// Cada parte de uma resposta do FAQ é um parágrafo ou uma lista ({ "lista": [...] }).
type BlocoResposta = string | { lista?: string[] };

interface PerguntaFaq {
  pergunta: string;
  resposta: BlocoResposta[] | string;
}

interface CategoriaFaq {
  titulo: string;
  perguntas: PerguntaFaq[];
}

function lista<T>(valor: unknown): T[] {
  return Array.isArray(valor) ? (valor as T[]) : [];
}

const paragrafos = (valor: unknown): string[] =>
  Array.isArray(valor) ? (valor as string[]) : typeof valor === 'string' && valor ? [valor] : [];

const numero = (indice: number) => String(indice + 1).padStart(2, '0');

const AZUL_ESCURO = '#0d2233';
const rotulo = 'block text-sm font-semibold text-[#0d2233]';
const campo =
  'mt-1.5 w-full rounded-lg border border-[#d5e3f0] bg-white px-3.5 py-2.5 text-[15px] text-[#0d2233] placeholder:text-gray-400 focus:border-[#1689cd] focus:outline-none focus:ring-2 focus:ring-[#1689cd]/20';

const semMovimento = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Título e introdução de cada secção, alinhados à esquerda, a começar na mesma linha dos conteúdos de baixo.
// "centrado" só nos bancos (pedido do Carlos); "claro" para as secções de fundo azul-escuro.
const CabecalhoSeccao: React.FC<{
  id?: string;
  etiqueta?: string;
  titulo: React.ReactNode;
  centrado?: boolean;
  claro?: boolean;
  children?: React.ReactNode;
}> = ({ id, etiqueta, titulo, centrado = false, claro = false, children }) => (
  <motion.div className={centrado ? 'text-center' : ''} {...aparecer()}>
    {etiqueta && (
      <p className={`text-sm font-semibold uppercase tracking-[0.14em] ${claro ? 'text-[#79b2e9]' : 'text-[#1689cd]'}`}>{etiqueta}</p>
    )}
    <h2
      id={id}
      className={`${etiqueta ? 'mt-2 ' : ''}text-3xl font-bold leading-tight md:text-4xl ${claro ? 'text-white' : 'text-[#0d2233]'}`}
    >
      {titulo}
    </h2>
    {children && (
      <div
        className={`mt-3 max-w-3xl space-y-3 text-base leading-relaxed md:mt-4 md:text-[17px] ${centrado ? 'mx-auto' : ''} ${
          claro ? 'text-white/90' : 'text-gray-600'
        }`}
      >
        {children}
      </div>
    )}
  </motion.div>
);

interface CartaoInfoProps {
  id: string;
  titulo: string;
  Icone?: LucideIcon;
  children: React.ReactNode;
}

// Cartão de «Em que podemos ajudar?» (21/12, pedido do Carlos): ícone e título na mesma linha e a descrição por baixo, a
// toda a largura, em todos os tamanhos de ecrã (no telemóvel deixou de abrir e fechar: o texto fica sempre à vista). Ao
// passar o rato: sobe um pouco, a sombra fica mais visível e a borda e o ícone ficam azuis (CreditoInteracao.css).
const CartaoInfo: React.FC<CartaoInfoProps> = ({ id, titulo, Icone, children }) => (
  <article id={id} className="cr-cartao flex h-full flex-col rounded-xl border border-[#e3edf7] bg-[#f5f9fd] p-[26px] lg:p-7">
    <h3 className="flex items-center gap-3">
      {Icone && <Icone className="cr-icone h-8 w-8 shrink-0 text-[#4a9fdc]" strokeWidth={1.5} aria-hidden="true" />}
      <span className="text-base font-bold leading-snug text-[#0d2233] md:text-lg">{titulo}</span>
    </h3>
    <div className="mt-3.5 text-[15px] leading-relaxed text-gray-600">{children}</div>
  </article>
);

// Bloco de vantagens. No computador os quatro estão à vista e um de cada vez fica em destaque (fundo azul-escuro), a cada
// 4 segundos; ao passar o rato por cima de um (ou ao clicar), fica esse em destaque e a mudança automática para enquanto o
// rato estiver no bloco. Só muda sozinho quando o bloco está à vista, e nunca para quem pediu ao sistema menos movimento.
// No telemóvel é um carrossel que só anda com o dedo; fica em destaque o cartão à vista.
const Vantagens: React.FC<{ itens: Cartao[] }> = ({ itens }) => {
  const [ativa, setAtiva] = useState(0);
  const [ratoPorCima, setRatoPorCima] = useState(false);
  const [visivel, setVisivel] = useState(false);
  const [computador, setComputador] = useState(
    () => typeof window !== 'undefined' && window.matchMedia?.('(min-width: 768px)').matches,
  );
  const blocoRef = useRef<HTMLDivElement>(null);
  const listaRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const consulta = window.matchMedia?.('(min-width: 768px)');
    if (!consulta) return;
    const mudar = () => setComputador(consulta.matches);
    mudar();
    consulta.addEventListener?.('change', mudar);
    return () => consulta.removeEventListener?.('change', mudar);
  }, []);

  useEffect(() => {
    const bloco = blocoRef.current;
    if (!bloco || typeof IntersectionObserver === 'undefined') {
      setVisivel(true);
      return;
    }
    const observador = new IntersectionObserver(([entrada]) => setVisivel(entrada.isIntersecting), { threshold: 0.25 });
    observador.observe(bloco);
    return () => observador.disconnect();
  }, []);

  useEffect(() => {
    if (!computador || ratoPorCima || !visivel || semMovimento() || itens.length < 2) return;
    const intervalo = window.setInterval(() => setAtiva((atual) => (atual + 1) % itens.length), VANTAGEM_SEGUNDOS * 1000);
    return () => window.clearInterval(intervalo);
  }, [computador, ratoPorCima, visivel, itens.length]);

  // Telemóvel: o cartão em destaque é o que está à vista no carrossel.
  const aoDeslizar = () => {
    const carrossel = listaRef.current;
    if (!carrossel || computador) return;
    const primeiro = carrossel.firstElementChild as HTMLElement | null;
    if (!primeiro) return;
    const passo = primeiro.offsetWidth + 12; // largura do cartão + o espaço entre cartões (gap-3)
    setAtiva(Math.min(itens.length - 1, Math.max(0, Math.round(carrossel.scrollLeft / passo))));
  };

  return (
    <div ref={blocoRef}>
      <ul
        ref={listaRef}
        onScroll={aoDeslizar}
        onMouseEnter={() => setRatoPorCima(true)}
        onMouseLeave={() => setRatoPorCima(false)}
        className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-7 pt-1 [scrollbar-width:none] sm:-mx-6 sm:scroll-px-6 sm:px-6 md:mx-0 md:grid md:auto-rows-fr md:grid-cols-2 md:gap-4 md:overflow-visible md:px-0 md:pb-0 md:pt-0 lg:grid-cols-4 [&::-webkit-scrollbar]:hidden"
      >
        {itens.map((item, indice) => {
          const Icone = ICONES_VANTAGENS[indice] ?? Check;
          const destaque = indice === ativa;
          const cor = 'transition-colors duration-200 motion-reduce:transition-none';
          return (
            <li
              key={item.titulo}
              onMouseEnter={() => setAtiva(indice)}
              onClick={() => setAtiva(indice)}
              className={`cr-cartao cr-vantagem flex w-[80%] shrink-0 snap-start flex-col rounded-2xl border p-[26px] md:w-auto lg:p-7 ${
                destaque
                  ? 'cr-destaque border-[#0d2233] bg-[#0d2233] shadow-[0_10px_18px_-8px_rgba(13,34,51,0.35)] md:shadow-[0_14px_32px_rgba(13,34,51,0.18)]'
                  : 'border-[#e3edf7] bg-[#f5f9fd]'
              }`}
            >
              {/* ícone e título na mesma linha (21/12); a descrição por baixo, a toda a largura do cartão */}
              <div className="flex items-center gap-3">
                <Icone
                  className={`h-8 w-8 shrink-0 ${cor} ${destaque ? 'text-[#79b2e9]' : 'text-[#1689cd]'}`}
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
                <p className={`text-[17px] font-bold leading-snug ${cor} ${destaque ? 'text-white' : 'text-[#0d2233]'}`}>{item.titulo}</p>
              </div>
              <p className={`mt-3.5 text-[15px] leading-relaxed ${cor} ${destaque ? 'text-white/80' : 'text-gray-600'}`}>{item.texto}</p>
            </li>
          );
        })}
      </ul>
      <div className="-mt-3 flex justify-center gap-1.5 md:hidden" aria-hidden="true">
        {itens.map((item, indice) => (
          <span
            key={item.titulo}
            className={`h-1.5 rounded-full transition-all duration-300 motion-reduce:transition-none ${
              indice === ativa ? 'w-5 bg-[#0d2233]' : 'w-1.5 bg-[#c9dbec]'
            }`}
          />
        ))}
      </div>
    </div>
  );
};

// Um logótipo, com as proporções do ficheiro (só se define a largura). Sem ficheiro (PROVISÓRIO), aparece o nome.
const LogoBanco: React.FC<{ banco: Banco; copia?: boolean }> = ({ banco, copia = false }) =>
  banco.src ? (
    <img
      src={banco.src}
      alt={copia ? '' : banco.nome}
      draggable={false}
      decoding="async"
      className="h-auto max-w-full select-none"
      style={{ width: `calc(${larguraLogo(banco)}px * var(--escala-logos, 1))` }}
    />
  ) : (
    <span className="inline-flex min-h-[40px] items-center rounded-md border border-dashed border-[#c5d5e4] px-3 text-center text-sm font-medium leading-tight text-[#6b7f90]">
      {banco.nome}
    </span>
  );

const BotaoSeta: React.FC<{ sentido: 'anterior' | 'seguinte'; rotulo: string; aoCarregar: () => void; className?: string }> = ({
  sentido,
  rotulo: texto,
  aoCarregar,
  className = '',
}) => {
  const Seta = sentido === 'anterior' ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={aoCarregar}
      aria-label={texto}
      title={texto}
      className={`h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#d5e3f0] bg-white text-[#0d2233] shadow-[0_2px_8px_rgba(13,34,51,0.06)] transition-colors duration-200 hover:border-[#1689cd] hover:text-[#1689cd] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1689cd]/40 ${className}`}
    >
      <Seta className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
    </button>
  );
};

// Carrossel dos bancos: anda sozinho, devagar e sem parar, e dá a volta sem saltos (os dez bancos estão duas vezes seguidas,
// e a segunda vez é só para o fim encaixar no princípio: os leitores de ecrã leem cada banco uma só vez). Em cada volta
// passam os dez. Computador: cerca de cinco à vista; tablet: quatro; telemóvel: dois.
// Navegação manual: as setas passam um banco de cada vez, com movimento suave; o dedo (ou o rato) pode puxá-lo para os lados.
// Para quando o rato está por cima (do carrossel ou das setas) e quando não está à vista; volta a andar pouco depois de a
// pessoa o mexer. Quem pediu ao sistema menos movimento vê os dez parados, numa grelha.
const CarrosselBancos: React.FC<{ rotuloAnterior: string; rotuloSeguinte: string }> = ({ rotuloAnterior, rotuloSeguinte }) => {
  const [parado] = useState(() => !!semMovimento());
  const caixaRef = useRef<HTMLDivElement>(null);
  const zonaRef = useRef<HTMLDivElement>(null);
  const pistaRef = useRef<HTMLUListElement>(null);
  const moverRef = useRef<((sentido: 1 | -1) => void) | null>(null);

  useEffect(() => {
    if (parado) return;
    const caixa = caixaRef.current;
    const zona = zonaRef.current;
    const pista = pistaRef.current;
    if (!caixa || !zona || !pista) return;

    let deslocamento = 0;
    let anterior = 0;
    let pedido = 0;
    let volta = 0; // largura dos dez bancos
    let lugar = 0; // largura do espaço de cada logótipo
    let visivel = true;
    let ratoPorCima = false;
    let ponteiro: number | null = null;
    let inicioX = 0;
    let inicioDeslocamento = 0;
    let retomarEm = 0;
    let seta: { de: number; para: number; inicio: number } | null = null;

    const medir = () => {
      volta = pista.scrollWidth / 2;
      lugar = (pista.firstElementChild as HTMLElement | null)?.offsetWidth ?? 0;
    };
    const aplicar = () => {
      if (volta > 0) deslocamento = ((deslocamento % volta) + volta) % volta;
      pista.style.transform = `translate3d(${-deslocamento}px, 0, 0)`;
    };
    const suave = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const passo = (agora: number) => {
      const decorrido = anterior ? Math.min(agora - anterior, 64) : 0;
      anterior = agora;
      if (seta) {
        const t = Math.min(1, (agora - seta.inicio) / DURACAO_SETA);
        deslocamento = seta.de + (seta.para - seta.de) * suave(t);
        aplicar();
        if (t >= 1) {
          seta = null;
          retomarEm = agora + PAUSA_DEPOIS_DE_MEXER;
        }
      } else if (visivel && !ratoPorCima && ponteiro === null && agora >= retomarEm && lugar > 0) {
        deslocamento += (lugar / SEGUNDOS_POR_LOGO) * (decorrido / 1000);
        aplicar();
      }
      pedido = requestAnimationFrame(passo);
    };

    // Setas: passam um banco de cada vez (o seguinte ao que está mais à vista) e param com os logótipos bem encaixados.
    moverRef.current = (sentido) => {
      if (lugar <= 0) return;
      const destino = Math.round(deslocamento / lugar) + sentido;
      seta = { de: deslocamento, para: destino * lugar, inicio: performance.now() };
    };

    // Puxar com o dedo (ou com o rato): a faixa segue o gesto e volta a andar sozinha pouco depois de largar.
    const baixar = (evento: PointerEvent) => {
      if (evento.pointerType === 'mouse' && evento.button !== 0) return;
      seta = null;
      ponteiro = evento.pointerId;
      inicioX = evento.clientX;
      inicioDeslocamento = deslocamento;
      try {
        zona.setPointerCapture?.(evento.pointerId);
      } catch {
        // sem captura, o gesto continua a funcionar enquanto o dedo estiver por cima da faixa
      }
    };
    const mover = (evento: PointerEvent) => {
      if (evento.pointerId !== ponteiro) return;
      deslocamento = inicioDeslocamento - (evento.clientX - inicioX);
      aplicar();
    };
    const largar = (evento: PointerEvent) => {
      if (evento.pointerId !== ponteiro) return;
      ponteiro = null;
      retomarEm = performance.now() + PAUSA_DEPOIS_DE_MEXER;
    };
    const entrar = (evento: PointerEvent) => {
      if (evento.pointerType === 'mouse') ratoPorCima = true;
    };
    const sair = (evento: PointerEvent) => {
      if (evento.pointerType === 'mouse') ratoPorCima = false;
    };

    medir();
    const tamanho = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(medir) : null;
    tamanho?.observe(zona);
    const vista =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(([entrada]) => {
            visivel = entrada.isIntersecting;
          })
        : null;
    vista?.observe(zona);
    zona.addEventListener('pointerdown', baixar);
    zona.addEventListener('pointermove', mover);
    zona.addEventListener('pointerup', largar);
    zona.addEventListener('pointercancel', largar);
    caixa.addEventListener('pointerenter', entrar);
    caixa.addEventListener('pointerleave', sair);
    pedido = requestAnimationFrame(passo);

    return () => {
      cancelAnimationFrame(pedido);
      moverRef.current = null;
      tamanho?.disconnect();
      vista?.disconnect();
      zona.removeEventListener('pointerdown', baixar);
      zona.removeEventListener('pointermove', mover);
      zona.removeEventListener('pointerup', largar);
      zona.removeEventListener('pointercancel', largar);
      caixa.removeEventListener('pointerenter', entrar);
      caixa.removeEventListener('pointerleave', sair);
    };
  }, [parado]);

  if (parado) {
    return (
      <ul className="grid grid-cols-2 items-center gap-x-6 gap-y-8 [--escala-logos:0.82] sm:grid-cols-3 md:[--escala-logos:1] lg:grid-cols-5">
        {BANCOS.map((banco) => (
          <li key={banco.nome} className="flex h-16 items-center justify-center">
            <LogoBanco banco={banco} />
          </li>
        ))}
      </ul>
    );
  }

  const anterior = () => moverRef.current?.(-1);
  const seguinte = () => moverRef.current?.(1);

  return (
    <div ref={caixaRef}>
      <div className="flex items-center gap-3 lg:gap-4">
        <BotaoSeta sentido="anterior" rotulo={rotuloAnterior} aoCarregar={anterior} className="hidden md:flex" />
        <div
          ref={zonaRef}
          className="relative min-w-0 flex-1 touch-pan-y select-none overflow-hidden [container-type:inline-size] [--escala-logos:0.82] md:[--escala-logos:1]"
          style={{ WebkitMaskImage: MASCARA_CARROSSEL, maskImage: MASCARA_CARROSSEL }}
        >
          <ul ref={pistaRef} className="flex w-max will-change-transform">
            {[...BANCOS, ...BANCOS].map((banco, indice) => {
              const copia = indice >= BANCOS.length;
              return (
                <li
                  key={`${banco.nome}-${copia ? 'repetido' : 'original'}`}
                  aria-hidden={copia || undefined}
                  className="flex h-20 w-[50cqw] shrink-0 items-center justify-center px-3 md:h-24 md:w-[25cqw] lg:w-[20cqw]"
                >
                  <LogoBanco banco={banco} copia={copia} />
                </li>
              );
            })}
          </ul>
        </div>
        <BotaoSeta sentido="seguinte" rotulo={rotuloSeguinte} aoCarregar={seguinte} className="hidden md:flex" />
      </div>
      <div className="mt-4 flex justify-center gap-3 md:hidden">
        <BotaoSeta sentido="anterior" rotulo={rotuloAnterior} aoCarregar={anterior} className="flex" />
        <BotaoSeta sentido="seguinte" rotulo={rotuloSeguinte} aoCarregar={seguinte} className="flex" />
      </div>
    </div>
  );
};

// Conteúdo de uma categoria da documentação: introdução, «DOCUMENTOS HABITUALMENTE PEDIDOS», os documentos em duas colunas
// (ícone, título e explicação, com linhas finas a separar) e a faixa do fundo. O título só aparece no computador (no
// telemóvel já está no botão do acordeão).
const PainelDocumentos: React.FC<{ categoria: CategoriaDocumentos; indice: number; etiqueta: string; comTitulo?: boolean }> = ({
  categoria,
  indice,
  etiqueta,
  comTitulo = false,
}) => (
  <>
    {comTitulo && <h3 className="text-2xl font-bold leading-tight text-[#0d2233]">{categoria.titulo}</h3>}
    <p className={`${comTitulo ? 'mt-2.5' : ''} max-w-2xl text-[15px] leading-relaxed text-gray-600`}>{categoria.intro}</p>
    <p className="mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-[#1689cd]">{etiqueta}</p>
    <ul className="mt-3 grid gap-x-8 sm:grid-cols-2">
      {lista<Cartao>(categoria.documentos).map((documento, k) => {
        const Icone = ICONES_DOCUMENTOS_ITENS[indice]?.[k] ?? FileText;
        return (
          <li key={documento.titulo} className="flex gap-3.5 border-t border-[#e3edf7] py-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#eef5fc] text-[#1689cd]">
              <Icone className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[15px] font-semibold leading-snug text-[#0d2233]">{documento.titulo}</p>
              <p className="mt-1 text-sm leading-relaxed text-gray-600">{documento.texto}</p>
            </div>
          </li>
        );
      })}
    </ul>
    {categoria.faixa && (
      // No computador a faixa fica sempre no fundo do painel (mt-auto), à mesma altura nas cinco categorias.
      <div className="mt-auto pt-3">
        <div className="flex items-start gap-3 rounded-xl bg-[#eef5fc] px-4 py-3.5 sm:px-5">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#1689cd]" strokeWidth={1.8} aria-hidden="true" />
          <div className="text-sm leading-relaxed">
            <p className="font-semibold text-[#0d2233]">{categoria.faixa.titulo}</p>
            <p className="mt-0.5 text-gray-600">{categoria.faixa.texto}</p>
          </div>
        </div>
      </div>
    )}
  </>
);

// Documentação: um só bloco branco. No computador, a navegação à esquerda (cerca de 38%) e o painel da categoria escolhida à
// direita (cerca de 62%); a primeira categoria está escolhida ao entrar. Os cinco painéis ocupam o mesmo lugar, por isso o
// bloco tem sempre a altura do maior e a página não salta ao mudar de categoria. No telemóvel, um acordeão: só uma categoria
// aberta de cada vez.
const Documentacao: React.FC<{ categorias: CategoriaDocumentos[]; etiqueta: string; rotulo: string }> = ({
  categorias,
  etiqueta,
  rotulo: titulo,
}) => {
  const [ativa, setAtiva] = useState(0);
  const [aberta, setAberta] = useState<number | null>(0);

  // Separadores com o teclado: setas, Início e Fim.
  const teclas = (evento: React.KeyboardEvent<HTMLButtonElement>, indice: number) => {
    const total = categorias.length;
    const destinos: Record<string, number> = {
      ArrowDown: (indice + 1) % total,
      ArrowRight: (indice + 1) % total,
      ArrowUp: (indice - 1 + total) % total,
      ArrowLeft: (indice - 1 + total) % total,
      Home: 0,
      End: total - 1,
    };
    if (!(evento.key in destinos)) return;
    evento.preventDefault();
    const destino = destinos[evento.key];
    setAtiva(destino);
    document.getElementById(`cr-doc-separador-${destino}`)?.focus();
  };

  // Telemóvel: ao abrir uma categoria fecha-se a que estava aberta; se a que fecha estava por cima, o título tocado
  // subia para fora do ecrã, por isso a página acompanha-o.
  const alternar = (indice: number) => {
    const antes = aberta;
    setAberta(antes === indice ? null : indice);
    if (antes === null || antes >= indice) return;
    requestAnimationFrame(() => {
      const cabecalho = document.getElementById(`cr-doc-cabecalho-${indice}`);
      if (!cabecalho) return;
      const topo = cabecalho.getBoundingClientRect().top;
      if (topo < 80) window.scrollBy({ top: topo - 88, behavior: semMovimento() ? 'auto' : 'smooth' });
    });
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-[#e3edf7] bg-white shadow-[0_10px_30px_rgba(13,34,51,0.06)]">
      {/* Computador */}
      <div className="hidden lg:grid lg:grid-cols-[minmax(0,38fr)_minmax(0,62fr)]">
        <div role="tablist" aria-orientation="vertical" aria-label={titulo} className="flex flex-col border-r border-[#e3edf7]">
          {categorias.map((categoria, i) => {
            const escolhida = i === ativa;
            const Icone = ICONES_DOCUMENTOS[i] ?? FileText;
            return (
              <button
                key={categoria.titulo}
                type="button"
                role="tab"
                id={`cr-doc-separador-${i}`}
                aria-selected={escolhida}
                aria-controls={`cr-doc-painel-${i}`}
                tabIndex={escolhida ? 0 : -1}
                onClick={() => setAtiva(i)}
                onKeyDown={(evento) => teclas(evento, i)}
                className={`relative flex flex-1 items-center gap-4 border-b border-[#e3edf7] px-6 py-5 text-left transition-colors duration-200 last:border-b-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1689cd]/40 xl:px-7 ${
                  escolhida ? 'bg-[#eef5fc]' : 'bg-white hover:bg-[#f7fafd]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute inset-y-0 left-0 w-[3px] transition-colors duration-200 ${escolhida ? 'bg-[#1689cd]' : 'bg-transparent'}`}
                />
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-colors duration-200 ${
                    escolhida ? 'bg-white text-[#1689cd]' : 'bg-[#f1f6fb] text-[#5b88ad]'
                  }`}
                >
                  <Icone className="h-5 w-5" strokeWidth={1.7} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-bold leading-snug text-[#0d2233]">{categoria.titulo}</span>
                  <span className="mt-1 block text-[13px] leading-snug text-gray-500">{categoria.resumo}</span>
                </span>
                <ChevronRight
                  className={`h-4 w-4 shrink-0 transition-[color,transform] duration-200 ${escolhida ? 'translate-x-0.5 text-[#1689cd]' : 'text-[#9db3c6]'}`}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>
        <div className="grid p-8 xl:p-10">
          {categorias.map((categoria, i) => (
            <div
              key={categoria.titulo}
              role="tabpanel"
              id={`cr-doc-painel-${i}`}
              aria-labelledby={`cr-doc-separador-${i}`}
              className={`flex flex-col [grid-area:1/1] transition-[opacity,transform] duration-[250ms] ease-out motion-reduce:transition-none ${
                i === ativa ? 'visible translate-y-0 opacity-100' : 'invisible translate-y-2 opacity-0'
              }`}
            >
              <PainelDocumentos categoria={categoria} indice={i} etiqueta={etiqueta} comTitulo />
            </div>
          ))}
        </div>
      </div>

      {/* Telemóvel e tablet: acordeão */}
      <div className="divide-y divide-[#e3edf7] lg:hidden">
        {categorias.map((categoria, i) => {
          const aberto = aberta === i;
          const Icone = ICONES_DOCUMENTOS[i] ?? FileText;
          return (
            <div key={categoria.titulo} className={aberto ? 'bg-[#fbfdff]' : ''}>
              <h3>
                <button
                  type="button"
                  id={`cr-doc-cabecalho-${i}`}
                  aria-expanded={aberto}
                  aria-controls={`cr-doc-conteudo-${i}`}
                  onClick={() => alternar(i)}
                  className={`relative flex w-full items-center gap-3.5 px-4 py-4 text-left transition-colors duration-200 sm:px-6 ${
                    aberto ? 'bg-[#eef5fc]' : ''
                  }`}
                >
                  <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-[3px] ${aberto ? 'bg-[#1689cd]' : 'bg-transparent'}`} />
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                      aberto ? 'bg-white text-[#1689cd]' : 'bg-[#f1f6fb] text-[#5b88ad]'
                    }`}
                  >
                    <Icone className="h-5 w-5" strokeWidth={1.7} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-bold leading-snug text-[#0d2233]">{categoria.titulo}</span>
                    <span className="mt-0.5 block text-[13px] leading-snug text-gray-500">{categoria.resumo}</span>
                  </span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-[#0d2233] transition-transform duration-200 motion-reduce:transition-none ${aberto ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>
              </h3>
              {aberto && (
                <motion.div
                  id={`cr-doc-conteudo-${i}`}
                  role="region"
                  aria-labelledby={`cr-doc-cabecalho-${i}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, ease: 'easeOut' }}
                  className="px-4 pb-5 pt-4 sm:px-6"
                >
                  <PainelDocumentos categoria={categoria} indice={i} etiqueta={etiqueta} />
                </motion.div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

// Resposta de uma pergunta frequente: parágrafos e, onde o texto tem { "lista": [...] }, uma lista com marcas.
const ConteudoResposta: React.FC<{ blocos: unknown }> = ({ blocos }) => {
  const partes: BlocoResposta[] = Array.isArray(blocos) ? (blocos as BlocoResposta[]) : paragrafos(blocos);
  return (
    <div className="space-y-3 text-[15px] leading-relaxed text-gray-600 md:text-base">
      {partes.map((parte, indice) =>
        typeof parte === 'string' ? (
          <p key={indice}>{parte}</p>
        ) : (
          <ul key={indice} className="list-disc space-y-1.5 pl-5 marker:text-[#1689cd]">
            {lista<string>(parte?.lista).map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        ),
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------------------------------------------------
// Formulário «Vamos analisar o seu caso?» — Opção 2 (21/12, pedido do Carlos).
// Cartão branco: em cima, os três objetivos (cartões que se escolhem; o escolhido fica azul-escuro), sem título por cima.
// Por baixo, duas colunas no computador: à esquerda «Informação sobre o pedido» (os campos mudam com o objetivo, com uma
// transição suave; os valores comuns, como o valor e os titulares, mantêm-se ao trocar), à direita «Dados de contacto».
// Na zona de baixo, a metade esquerda fica vazia de propósito e a da direita tem a autorização e o botão, a toda a largura.
// No telemóvel fica tudo numa coluna. Todos os textos e opções: pt.json, "creditoPagina.form".
// Envio (22/12/2026, com a publicação autorizada pelo Carlos): a mesma ligação do formulário antigo desta página (sendEmail,
// página «credito»): grava o pedido nos pedidos do site e envia o email de aviso; o CRM lê-o daí e põe-no em «Crédito Habitação».
// O assunto é o do formulário antigo (um por objetivo); a mensagem leva todas as respostas, uma por linha («Pergunta resposta»).
// ---------------------------------------------------------------------------------------------------------------------

interface ObjetivoFormulario {
  titulo: string;
  texto: string;
}

type CampoPedido = 'fase' | 'valor' | 'titulares' | 'vender' | 'banco' | 'spread' | 'capital' | 'situacao' | 'terreno' | 'horario';

// O assunto de cada objetivo (pela ordem dos cartões): os mesmos do formulário antigo, para o CRM e o email os reconhecerem.
const ASSUNTOS_OBJETIVOS = [
  'Quero adquirir um novo imóvel com crédito habitação',
  'Quero melhorar as condições do meu crédito habitação atual',
  'Quero construir o meu imóvel',
];
// As perguntas de cada objetivo que vão na mensagem (as mesmas que se veem no formulário), pela ordem do formulário.
const CAMPOS_OBJETIVOS: CampoPedido[][] = [
  ['fase', 'valor', 'titulares', 'vender'],
  ['banco', 'spread', 'capital', 'titulares', 'situacao'],
  ['valor', 'titulares', 'terreno', 'situacao'],
];
// Versão do formulário, guardada com o pedido (com o texto da autorização que a pessoa aceitou).
const VERSAO_FORMULARIO = 'Página /credito, 22/12/2026';

const ICONES_OBJETIVOS: LucideIcon[] = [Home, RefreshCw, Hammer];

const SetaLista: React.FC = () => (
  <ChevronDown
    className="pointer-events-none absolute right-3 top-1/2 mt-[3px] h-4 w-4 -translate-y-1/2 text-[#0d2233]"
    aria-hidden="true"
  />
);

const TituloColuna: React.FC<{ id: string; numero: number; children: React.ReactNode }> = ({ id, numero, children }) => (
  <h3 id={id} className="flex items-center gap-2.5 text-lg font-bold leading-snug text-[#0d2233]">
    <span
      aria-hidden="true"
      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#e5f3ff] text-xs font-bold text-[#1689cd]"
    >
      {numero}
    </span>
    {children}
  </h3>
);

interface CampoTextoProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string;
  rotuloTexto: string;
  obrigatorio?: boolean;
}

const CampoTexto: React.FC<CampoTextoProps> = ({ id, rotuloTexto, obrigatorio = false, ...resto }) => (
  <div>
    <label htmlFor={id} className={rotulo}>
      {rotuloTexto}
      {obrigatorio && ' *'}
    </label>
    <input id={id} required={obrigatorio} className={campo} {...resto} />
  </div>
);

interface CampoListaProps {
  id: string;
  nome: string;
  rotuloTexto: string;
  opcoes: string[];
  valor: string;
  aoMudar: (valor: string) => void;
  obrigatorio?: boolean;
  vazio?: string; // texto da opção vazia («Selecione…»); sem ele, vem escolhida a primeira opção
}

const CampoLista: React.FC<CampoListaProps> = ({ id, nome, rotuloTexto, opcoes, valor, aoMudar, obrigatorio = false, vazio }) => (
  <div>
    <label htmlFor={id} className={rotulo}>
      {rotuloTexto}
      {obrigatorio && ' *'}
    </label>
    <div className="relative">
      <select
        id={id}
        name={nome}
        value={valor}
        required={obrigatorio}
        onChange={(e) => aoMudar(e.target.value)}
        className={`${campo} appearance-none pr-10 ${valor ? '' : 'text-gray-400'}`}
      >
        {vazio !== undefined && <option value="">{vazio}</option>}
        {opcoes.map((opcao) => (
          <option key={opcao} value={opcao} className="text-[#0d2233]">
            {opcao}
          </option>
        ))}
      </select>
      <SetaLista />
    </div>
  </div>
);

// Pergunta de escolha (Sim / Não…): botões lado a lado. Com três opções, a terceira (mais comprida) fica mais larga e, no
// telemóvel, numa linha só para ela.
const CampoEscolha: React.FC<{ nome: string; rotuloTexto: string; opcoes: string[]; valor: string; aoMudar: (valor: string) => void }> = ({
  nome,
  rotuloTexto,
  opcoes,
  valor,
  aoMudar,
}) => (
  <fieldset className="min-w-0">
    <legend className={rotulo}>{rotuloTexto}</legend>
    <div className={`mt-1.5 grid gap-3 ${opcoes.length > 2 ? 'grid-cols-2 sm:grid-cols-[1fr_1fr_2fr]' : 'grid-cols-2'}`}>
      {opcoes.map((opcao, indice) => (
        <label key={opcao} className={opcoes.length > 2 && indice === 2 ? 'col-span-2 sm:col-span-1' : ''}>
          <input
            type="radio"
            name={nome}
            value={opcao}
            checked={valor === opcao}
            onChange={() => aoMudar(opcao)}
            className="peer sr-only"
          />
          <span className="flex h-full cursor-pointer items-center justify-center rounded-lg border border-[#d5e3f0] bg-white px-3 py-2.5 text-center text-sm font-semibold text-[#0d2233] transition-colors duration-200 hover:border-[#9cc3e6] peer-checked:border-[#0d2233] peer-checked:bg-[#0d2233] peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-[#1689cd]/40 motion-reduce:transition-none">
            {opcao}
          </span>
        </label>
      ))}
    </div>
  </fieldset>
);

const semAcentos = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

// Banco do crédito atual: lista que se pesquisa a escrever (sem acentos nem maiúsculas: «caixa», «depositos», «bcp»).
// «Outro banco» aparece sempre no fim. Com o teclado: setas, Enter para escolher, Esc para fechar.
const CampoBanco: React.FC<{
  rotuloTexto: string;
  exemplo: string;
  bancos: string[];
  outro: string;
  valor: string;
  aoMudar: (valor: string) => void;
}> = ({ rotuloTexto, exemplo, bancos, outro, valor, aoMudar }) => {
  const [aberta, setAberta] = useState(false);
  const [ativo, setAtivo] = useState(0);
  const procura = semAcentos(valor.trim());
  const escolhido = bancos.includes(valor) || valor === outro;
  const filtrados = [...(procura && !escolhido ? bancos.filter((banco) => semAcentos(banco).includes(procura)) : bancos), outro];
  const indice = Math.min(ativo, filtrados.length - 1);

  const escolher = (banco: string) => {
    aoMudar(banco);
    setAberta(false);
  };

  const teclas = (evento: React.KeyboardEvent<HTMLInputElement>) => {
    if (evento.key === 'ArrowDown' || evento.key === 'ArrowUp') {
      evento.preventDefault();
      if (!aberta) {
        setAberta(true);
        return;
      }
      const passo = evento.key === 'ArrowDown' ? 1 : -1;
      setAtivo((indice + passo + filtrados.length) % filtrados.length);
    } else if (evento.key === 'Enter' && aberta) {
      evento.preventDefault();
      escolher(filtrados[indice] ?? outro);
    } else if (evento.key === 'Escape') {
      setAberta(false);
    }
  };

  return (
    <div className="relative">
      <label htmlFor="cr-banco" className={rotulo}>
        {rotuloTexto} *
      </label>
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 mt-[3px] h-4 w-4 -translate-y-1/2 text-gray-400"
          aria-hidden="true"
        />
        <input
          id="cr-banco"
          name="banco"
          type="text"
          role="combobox"
          autoComplete="off"
          spellCheck={false}
          required
          aria-expanded={aberta}
          aria-controls="cr-banco-lista"
          aria-autocomplete="list"
          aria-activedescendant={aberta ? `cr-banco-${indice}` : undefined}
          value={valor}
          placeholder={exemplo}
          onChange={(e) => {
            aoMudar(e.target.value);
            setAberta(true);
            setAtivo(0);
          }}
          onFocus={() => setAberta(true)}
          onClick={() => setAberta(true)}
          onBlur={() => setAberta(false)}
          onKeyDown={teclas}
          className={`${campo} pl-10 pr-10`}
        />
        <SetaLista />
      </div>
      {aberta && (
        <ul
          id="cr-banco-lista"
          role="listbox"
          aria-label={rotuloTexto}
          className="absolute left-0 right-0 z-20 mt-1 max-h-64 overflow-auto rounded-lg border border-[#d5e3f0] bg-white py-1 shadow-[0_12px_28px_rgba(13,34,51,0.14)]"
        >
          {filtrados.map((banco, i) => (
            <li
              key={banco}
              id={`cr-banco-${i}`}
              role="option"
              aria-selected={banco === valor}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setAtivo(i)}
              onClick={() => escolher(banco)}
              className={`cursor-pointer px-3.5 py-2 text-[15px] ${i === indice ? 'bg-[#eef5fc]' : ''} ${
                banco === outro
                  ? `font-medium text-[#1689cd] ${filtrados.length > 1 ? 'border-t border-[#e6edf3]' : ''}`
                  : 'text-[#0d2233]'
              }`}
            >
              {banco}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

const FormularioPedido: React.FC = () => {
  const { t, i18n } = useTranslation();
  const tx = (chave: string) => t(`creditoPagina.form.${chave}`);
  const opcoes = (chave: string) => lista<string>(t(`creditoPagina.form.${chave}`, { returnObjects: true }));
  const objetivos = lista<ObjetivoFormulario>(t('creditoPagina.form.objetivos', { returnObjects: true }));
  const horarios = opcoes('horarios');

  const [objetivo, setObjetivo] = useState(0);
  const [dados, setDados] = useState<Partial<Record<CampoPedido, string>>>({});
  const [estado, setEstado] = useState<'' | 'aEnviar' | 'sucesso' | 'erro'>('');
  const aEnviar = useRef(false);
  const valor = (nome: CampoPedido) => dados[nome] ?? '';
  const mudar = (nome: CampoPedido) => (novo: string) => setDados((atuais) => ({ ...atuais, [nome]: novo }));

  // Os campos obrigatórios são verificados pelo próprio navegador (required e o padrão do telefone) antes de chegar aqui.
  const enviar = async (evento: React.FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    if (aEnviar.current) return;
    const formulario = evento.currentTarget;
    const campo = (nome: string) => {
      const elemento = formulario.elements.namedItem(nome);
      return elemento instanceof HTMLInputElement ? elemento.value.trim() : '';
    };
    const linha = (pergunta: string, resposta: string) => `${pergunta}${/[?:]$/.test(pergunta) ? '' : ':'} ${resposta}`;
    const horario = valor('horario') || horarios[0] || '';
    const respostas = CAMPOS_OBJETIVOS[objetivo]
      .map((nome) => [tx(nome), valor(nome).trim()] as const)
      .filter(([, resposta]) => resposta);
    const mensagem = [
      linha(tx('objetivoLegenda'), objetivos[objetivo]?.titulo ?? ''),
      ...respostas.map(([pergunta, resposta]) => linha(pergunta, resposta)),
      ...(horario ? [linha(tx('horario'), horario)] : []),
    ].join('\n');
    const pedido: FormData = {
      page: 'credito',
      nome: campo('nome'),
      apelido: campo('apelido'),
      email: campo('email'),
      telemovel: campo('telefone'),
      assunto: ASSUNTOS_OBJETIVOS[objetivo],
      horario,
      mensagem,
      ...(objetivo === 0 && valor('fase') ? { tipo_ajuda: valor('fase') } : {}),
      ...(valor(objetivo === 1 ? 'capital' : 'valor').trim() ? { valor_emprestimo: valor(objetivo === 1 ? 'capital' : 'valor').trim() } : {}),
      ...(objetivo === 0 && valor('vender') ? { vender_imovel_atual: valor('vender') } : {}),
      ...(valor('titulares') ? { num_proponentes: valor('titulares') } : {}),
      autoriza_contacto: true,
      autoriza_texto: [tx('aceitoAntes'), tx('aceitoLigacao'), tx('aceitoDepois')].join(' '),
      formulario_versao: `${VERSAO_FORMULARIO} (${i18n.language || 'pt'})`,
      formulario_origem: objetivos[objetivo]?.titulo ?? '',
    };
    aEnviar.current = true;
    setEstado('aEnviar');
    try {
      const enviado = await sendEmail(pedido);
      if (enviado) {
        formulario.reset();
        setDados({});
        setEstado('sucesso');
      } else {
        setEstado('erro');
      }
    } catch (erro) {
      console.error('Erro ao enviar o pedido de crédito habitação:', erro);
      setEstado('erro');
    } finally {
      aEnviar.current = false;
    }
  };

  const campoValor = (
    <CampoTexto
      id="cr-valor"
      name="valor"
      rotuloTexto={tx('valor')}
      obrigatorio
      inputMode="numeric"
      autoComplete="off"
      placeholder={tx('valorExemplo')}
      value={valor('valor')}
      onChange={(e) => mudar('valor')(e.target.value)}
    />
  );
  const campoTitulares = (
    <CampoLista
      id="cr-titulares"
      nome="titulares"
      rotuloTexto={tx('titulares')}
      opcoes={opcoes('titularesOpcoes')}
      valor={valor('titulares')}
      aoMudar={mudar('titulares')}
      obrigatorio
      vazio={tx('escolher')}
    />
  );
  const campoSituacao = (
    <CampoLista
      id="cr-situacao"
      nome="situacao"
      rotuloTexto={tx('situacao')}
      opcoes={opcoes('situacoes')}
      valor={valor('situacao')}
      aoMudar={mudar('situacao')}
      vazio={tx('escolherOpcao')}
    />
  );

  // Campos da coluna da esquerda, um conjunto por objetivo (pela ordem dos cartões).
  const camposPorObjetivo = [
    // Comprar um imóvel
    <>
      <CampoLista
        id="cr-fase"
        nome="fase"
        rotuloTexto={tx('fase')}
        opcoes={opcoes('fases')}
        valor={valor('fase')}
        aoMudar={mudar('fase')}
        obrigatorio
        vazio={tx('escolherOpcao')}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        {campoValor}
        {campoTitulares}
      </div>
      <CampoEscolha nome="vender" rotuloTexto={tx('vender')} opcoes={opcoes('simNao')} valor={valor('vender')} aoMudar={mudar('vender')} />
    </>,
    // Rever o crédito atual
    <>
      <CampoBanco
        rotuloTexto={tx('banco')}
        exemplo={tx('bancoExemplo')}
        bancos={opcoes('bancos')}
        outro={tx('outroBanco')}
        valor={valor('banco')}
        aoMudar={mudar('banco')}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <CampoTexto
          id="cr-spread"
          name="spread"
          rotuloTexto={tx('spread')}
          inputMode="decimal"
          autoComplete="off"
          placeholder={tx('spreadExemplo')}
          value={valor('spread')}
          onChange={(e) => mudar('spread')(e.target.value)}
        />
        <CampoTexto
          id="cr-capital"
          name="capital"
          rotuloTexto={tx('capital')}
          obrigatorio
          inputMode="numeric"
          autoComplete="off"
          placeholder={tx('capitalExemplo')}
          value={valor('capital')}
          onChange={(e) => mudar('capital')(e.target.value)}
        />
      </div>
      {campoTitulares}
      {campoSituacao}
    </>,
    // Construir a minha casa
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        {campoValor}
        {campoTitulares}
      </div>
      <CampoEscolha
        nome="terreno"
        rotuloTexto={tx('terreno')}
        opcoes={opcoes('terrenoOpcoes')}
        valor={valor('terreno')}
        aoMudar={mudar('terreno')}
      />
      {campoSituacao}
    </>,
  ];

  return (
    <motion.form
      onSubmit={enviar}
      className="mt-8 overflow-hidden rounded-2xl bg-white shadow-[0_18px_44px_rgba(0,0,0,0.22)] md:mt-10"
      {...aparecer(0.1)}
    >
      {/* Objetivos: três cartões que se escolhem, sem título por cima (o nome do grupo só para leitores de ecrã) */}
      <fieldset className="min-w-0 border-b border-[#e6edf3] p-5 lg:px-7 lg:py-6">
        <legend className="sr-only">{tx('objetivoLegenda')}</legend>
        <div className="grid gap-3 md:grid-cols-3 md:gap-4">
          {objetivos.map((item, indice) => {
            const Icone = ICONES_OBJETIVOS[indice] ?? Check;
            const escolhido = indice === objetivo;
            return (
              <label
                key={item.titulo}
                className={`cr-objetivo flex cursor-pointer items-center gap-3.5 rounded-xl border p-4 ${
                  escolhido
                    ? 'cr-objetivo-escolhido border-[#0d2233] bg-[#0d2233] shadow-[0_12px_26px_-12px_rgba(13,34,51,0.55)]'
                    : 'border-[#e2ebf3] bg-white'
                }`}
              >
                <input
                  type="radio"
                  name="objetivo"
                  value={item.titulo}
                  checked={escolhido}
                  onChange={() => setObjetivo(indice)}
                  className="sr-only"
                />
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-colors duration-200 ${
                    escolhido ? 'bg-white/10 text-[#79b2e9]' : 'bg-[#eaf4fc] text-[#1689cd]'
                  }`}
                >
                  <Icone className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span
                    className={`block text-[15px] font-bold leading-snug transition-colors duration-200 ${
                      escolhido ? 'text-white' : 'text-[#0d2233]'
                    }`}
                  >
                    {item.titulo}
                  </span>
                  <span
                    className={`mt-0.5 block text-[13px] leading-snug transition-colors duration-200 ${
                      escolhido ? 'text-white/75' : 'text-gray-500'
                    }`}
                  >
                    {item.texto}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Duas colunas no computador (uma no telemóvel): o pedido à esquerda, o contacto à direita */}
      <div data-nosnippet className="grid bg-[#fbfcfd] lg:grid-cols-2">
        <div role="group" aria-labelledby="cr-form-pedido" className="min-w-0 p-5 lg:p-7">
          <TituloColuna id="cr-form-pedido" numero={1}>
            {tx('pedidoTitulo')}
          </TituloColuna>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={objetivo}
              className="mt-5 space-y-4"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
            >
              {camposPorObjetivo[objetivo]}
            </motion.div>
          </AnimatePresence>
        </div>

        <div
          role="group"
          aria-labelledby="cr-form-contacto"
          className="min-w-0 border-t border-[#e6edf3] p-5 lg:border-l lg:border-t-0 lg:p-7"
        >
          <TituloColuna id="cr-form-contacto" numero={2}>
            {tx('contactoTitulo')}
          </TituloColuna>
          <div className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <CampoTexto
                id="cr-nome"
                name="nome"
                type="text"
                rotuloTexto={tx('nome')}
                obrigatorio
                autoComplete="given-name"
                placeholder={tx('nomeExemplo')}
              />
              <CampoTexto
                id="cr-apelido"
                name="apelido"
                type="text"
                rotuloTexto={tx('apelido')}
                obrigatorio
                autoComplete="family-name"
                placeholder={tx('apelidoExemplo')}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <CampoTexto
                id="cr-email"
                name="email"
                type="email"
                rotuloTexto={tx('email')}
                obrigatorio
                autoComplete="email"
                placeholder={tx('emailExemplo')}
              />
              <CampoTexto
                id="cr-telefone"
                name="telefone"
                type="tel"
                rotuloTexto={tx('telefone')}
                obrigatorio
                autoComplete="tel"
                inputMode="tel"
                pattern="[0-9+\(\)\s\-]{9,}"
                title={tx('telefoneInvalido')}
                placeholder={tx('telefoneExemplo')}
              />
            </div>
            <CampoLista
              id="cr-horario"
              nome="horario"
              rotuloTexto={tx('horario')}
              opcoes={horarios}
              valor={valor('horario') || horarios[0] || ''}
              aoMudar={mudar('horario')}
            />
          </div>
        </div>
      </div>

      {/* Zona de baixo (Opção 2): no computador a metade esquerda fica vazia de propósito; à direita, a autorização e, logo
          por baixo, o botão a toda a largura da coluna. No telemóvel, ambos a toda a largura, por baixo dos campos. */}
      <div data-nosnippet className="grid border-t border-[#e6edf3] lg:grid-cols-2">
        <div className="hidden lg:block" aria-hidden="true" />
        <div className="px-5 py-4 lg:px-7">
          <label className="flex items-start gap-3 text-sm leading-relaxed text-gray-600">
            <input
              type="checkbox"
              name="consentimento"
              required
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#b7c9da]"
              style={{ accentColor: AZUL_ESCURO }}
            />
            <span>
              {tx('aceitoAntes')}{' '}
              <Link to="/politica-privacidade" className="font-medium text-[#0d2233] underline underline-offset-2">
                {tx('aceitoLigacao')}
              </Link>{' '}
              {tx('aceitoDepois')}
            </span>
          </label>
          <button
            type="submit"
            disabled={estado === 'aEnviar'}
            className="mt-3 w-full rounded-lg bg-[#0d2233] px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-[#163a55] disabled:cursor-wait disabled:opacity-70"
          >
            {estado === 'aEnviar' ? tx('aEnviar') : tx('botao')}
          </button>
          {estado === 'sucesso' && (
            <p role="status" className="mt-3 rounded-lg bg-[#eef5fc] px-4 py-3 text-sm text-[#0d2233]">
              <span className="font-semibold">{tx('sucessoTitulo')}</span> {tx('sucesso')}
            </p>
          )}
          {estado === 'erro' && (
            <p role="alert" className="mt-3 rounded-lg bg-[#fdf0f0] px-4 py-3 text-sm font-medium text-[#8a1f1f]">
              {tx('erroEnvio')}
            </p>
          )}
        </div>
      </div>
    </motion.form>
  );
};

const CreditoPage: React.FC = () => {
  const { t } = useTranslation();
  const tx = (chave: string) => t(`creditoPagina.${chave}`);
  const objeto = (chave: string) => t(`creditoPagina.${chave}`, { returnObjects: true }) as unknown;

  const vantagens = lista<Cartao>(objeto('vantagens'));
  const ajuda = lista<Cartao>(objeto('ajuda'));
  const analise = lista<Cartao>(objeto('analise'));
  const passos = lista<Cartao>(objeto('passos'));
  const gruposProposta = lista<GrupoProposta>(objeto('propostaGrupos'));
  const documentos = lista<CategoriaDocumentos>(objeto('documentos'));
  const categoriasFaq = lista<CategoriaFaq>(objeto('faq.categorias'));

  // FAQ: categoria escolhida nos separadores (computador) e a resposta aberta em cada categoria (só uma de cada vez).
  const [categoriaAtiva, setCategoriaAtiva] = useState(0);
  const [abertas, setAbertas] = useState<Record<number, number | undefined>>({});

  // «Pedir análise gratuita» no resultado de um simulador: desce ao formulário e põe o foco no primeiro campo.
  const pedirAnaliseDosSimuladores = () => {
    document
      .getElementById('pedir-analise')
      ?.scrollIntoView({ behavior: semMovimento() ? 'auto' : 'smooth', block: 'start' });
    document.querySelector<HTMLInputElement>('#pedir-analise input[name="objetivo"]:checked')?.focus({ preventScroll: true });
  };

  const alternarPergunta = (categoria: number, pergunta: number) =>
    setAbertas((atuais) => ({ ...atuais, [categoria]: atuais[categoria] === pergunta ? undefined : pergunta }));

  // Separadores do FAQ com o teclado: setas, Início e Fim.
  const teclasCategorias = (evento: React.KeyboardEvent<HTMLButtonElement>, indice: number) => {
    const total = categoriasFaq.length;
    const destinos: Record<string, number> = {
      ArrowDown: (indice + 1) % total,
      ArrowRight: (indice + 1) % total,
      ArrowUp: (indice - 1 + total) % total,
      ArrowLeft: (indice - 1 + total) % total,
      Home: 0,
      End: total - 1,
    };
    if (!(evento.key in destinos)) return;
    evento.preventDefault();
    const destino = destinos[evento.key];
    setCategoriaAtiva(destino);
    document.getElementById(`cr-faq-separador-${destino}`)?.focus();
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-white">
        {/* 1. Topo: fotografia com gradiente azul-escuro (sem botões, 5.ª versão) */}
        <section className="relative overflow-hidden bg-[#0d2233] text-white">
          <img
            src={FOTO_TOPO}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover object-[65%_center]"
          />
          <div className="absolute inset-0 bg-[#0d2233]/80 md:hidden" />
          <div
            className="absolute inset-0 hidden md:block"
            style={{
              background:
                'linear-gradient(90deg, rgba(13,34,51,0.96) 0%, rgba(13,34,51,0.9) 36%, rgba(13,34,51,0.5) 64%, rgba(13,34,51,0.18) 100%)',
            }}
          />
          <div className={`relative ${MARGENS} pb-14 pt-32 md:pb-16 md:pt-40`}>
            <div className="max-w-[700px]">
              <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[#79b2e9]">{tx('etiqueta')}</p>
              <h1 className="mt-3 text-balance text-[34px] font-bold leading-[1.12] md:text-[44px] lg:text-[46px]">{tx('titulo')}</h1>
              <p className="mt-4 max-w-[620px] text-lg leading-relaxed text-white/85 md:text-xl">{tx('subtitulo')}</p>
              <p className="mt-6 text-xs leading-relaxed text-white/70 md:text-sm">{tx('nota')}</p>
            </div>
          </div>
        </section>

        {/* 2. Vantagens: quatro elementos; no computador um de cada vez em destaque, no telemóvel um carrossel */}
        <div className={`${MARGENS} pt-8 md:pt-10`}>
          <Vantagens itens={vantagens} />
        </div>

        {/* 3. Em que podemos ajudar? */}
        <section className="pb-14 pt-12 md:pb-[72px] md:pt-16">
          <div className={MARGENS}>
            <CabecalhoSeccao titulo={tx('ajudaTitulo')}>
              <p>{tx('ajudaIntro')}</p>
            </CabecalhoSeccao>
            <motion.div className="mt-8 grid gap-4 md:mt-10 md:auto-rows-fr md:grid-cols-2 md:gap-5 lg:grid-cols-4" {...aparecer(0.1)}>
              {ajuda.map((cartao, indice) => (
                <CartaoInfo key={cartao.titulo} id={`cr-ajuda-${indice}`} titulo={cartao.titulo} Icone={ICONES_AJUDA[indice]}>
                  <p>{cartao.texto}</p>
                </CartaoInfo>
              ))}
            </motion.div>
          </div>
        </section>

        {/* 4. O que é analisado antes de pedir um crédito? — quatro áreas num só bloco, em duas colunas */}
        <section className={`bg-[#f5f9fd] ${ESPACO}`}>
          <div className={MARGENS}>
            <CabecalhoSeccao titulo={tx('analiseTitulo')}>
              <p>{tx('analiseIntro')}</p>
            </CabecalhoSeccao>
            <motion.ul
              className="mt-8 grid overflow-hidden rounded-2xl border border-[#e3edf7] bg-white md:mt-10 md:grid-cols-2"
              {...aparecer(0.1)}
            >
              {analise.map((area, i) => {
                const Icone = ICONES_ANALISE[i] ?? Check;
                return (
                  <li
                    key={area.titulo}
                    className={`flex gap-4 px-5 py-5 md:px-7 md:py-6 ${i > 0 ? 'border-t border-[#e3edf7]' : ''} ${
                      i === 1 ? 'md:border-t-0' : ''
                    } ${i % 2 === 1 ? 'md:border-l md:border-[#e3edf7]' : ''}`}
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#eef5fc] text-[#1689cd]">
                      <Icone className="h-5 w-5" strokeWidth={1.7} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-[17px] font-bold leading-snug text-[#0d2233]">{area.titulo}</h3>
                      <p className="mt-1 text-[15px] leading-relaxed text-gray-600">{area.texto}</p>
                    </div>
                  </li>
                );
              })}
            </motion.ul>
          </div>
        </section>

        {/* 5. Instituições financeiras: só o título (centrado) e o carrossel dos dez bancos */}
        <section className={ESPACO}>
          <div className={MARGENS}>
            <CabecalhoSeccao centrado titulo={tx('bancosTitulo')} />
            <motion.div className="mt-8 md:mt-10" {...aparecer(0.1)}>
              <CarrosselBancos rotuloAnterior={tx('bancosAnterior')} rotuloSeguinte={tx('bancosSeguinte')} />
            </motion.div>
          </div>
        </section>

        {/* 6. Simuladores: bloco a toda a largura, fotografia discreta com azul-escuro por cima; separadores e o simulador
            escolhido em caixas claras, na própria página */}
        <section aria-labelledby="cr-simuladores-titulo" className="relative isolate overflow-hidden bg-[#0d2233] py-14 md:py-20">
          <img
            src={FOTO_SIMULADORES}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
          />
          <span aria-hidden="true" className="absolute inset-0 -z-10 md:hidden" style={{ backgroundImage: AZUL_SIMULADORES_TELEMOVEL }} />
          <span aria-hidden="true" className="absolute inset-0 -z-10 hidden md:block" style={{ backgroundImage: AZUL_SIMULADORES_COMPUTADOR }} />
          <div className={MARGENS}>
            <CabecalhoSeccao id="cr-simuladores-titulo" claro etiqueta={tx('simuladoresEtiqueta')} titulo={tx('simuladoresTitulo')}>
              <p>{tx('simuladoresTexto')}</p>
            </CabecalhoSeccao>
            <motion.div className="mt-8 md:mt-10" {...aparecer(0.1)}>
              <SimuladoresCredito icones={ICONES_SIMULADORES} aoPedirAnalise={pedirAnaliseDosSimuladores} />
            </motion.div>
          </div>
        </section>

        {/* 7. Do primeiro contacto à escritura — no estilo de «O nosso método» (página Vender): número grande em azul-claro,
            linha vertical, título e texto; duas colunas no computador, um cartão por linha no telemóvel */}
        <section className={`bg-[#f5f9fd] ${ESPACO}`}>
          <div className={MARGENS}>
            <CabecalhoSeccao titulo={tx('funcionaTitulo')}>
              <p>{tx('funcionaIntro')}</p>
            </CabecalhoSeccao>
            <motion.ol className="mt-8 grid grid-cols-1 gap-4 sm:gap-5 md:mt-10 lg:grid-cols-2 lg:gap-6" {...aparecer(0.1)}>
              {passos.map((passo, i) => (
                <li
                  key={passo.titulo}
                  className="cr-cartao flex items-center rounded-2xl border border-[#e2ebf3] bg-white px-5 py-6 shadow-[0_1px_3px_rgba(13,34,51,0.04)] sm:px-7 sm:py-7 xl:px-8 xl:py-8"
                >
                  <span
                    aria-hidden="true"
                    className="cr-numero w-[1.3em] flex-none text-[44px] font-bold leading-none tracking-tight text-[#79b2e9] tabular-nums sm:text-[56px] lg:text-[54px] xl:text-[64px]"
                  >
                    {numero(i)}
                  </span>
                  <span aria-hidden="true" className="mx-4 w-px flex-none self-stretch bg-[#d5e3f0] sm:mx-6 xl:mx-7" />
                  <div className="min-w-0">
                    <h3 className="text-[17px] font-semibold leading-snug text-gray-900 sm:text-[19px] xl:text-xl">{passo.titulo}</h3>
                    <p className="mt-1.5 text-[15px] leading-relaxed text-gray-700 sm:text-base">{passo.texto}</p>
                  </div>
                </li>
              ))}
            </motion.ol>
          </div>
        </section>

        {/* 8. O que deve comparar numa proposta de crédito? — um só bloco claro; duas colunas no computador, com linhas finas;
            no telemóvel, tudo numa coluna e sempre à vista */}
        <section className={ESPACO}>
          <div className={MARGENS}>
            <CabecalhoSeccao titulo={tx('propostaTitulo')}>
              <p>{tx('propostaIntro')}</p>
            </CabecalhoSeccao>
            <motion.div
              className="mt-8 grid rounded-2xl border border-[#e3edf7] bg-[#f7fafd] md:mt-10 lg:grid-cols-2"
              {...aparecer(0.1)}
            >
              {gruposProposta.map((grupo, g) => (
                <div
                  key={grupo.titulo}
                  className={`px-5 py-5 md:px-8 md:py-7 ${g > 0 ? 'border-t border-[#e3edf7] lg:border-l lg:border-t-0' : ''}`}
                >
                  <h3 className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[#1689cd]">{grupo.titulo}</h3>
                  <dl className="mt-2 divide-y divide-[#e3edf7]">
                    {lista<Cartao>(grupo.itens).map((item) => (
                      <div key={item.titulo} className="py-3.5 last:pb-0">
                        <dt className="text-base font-bold text-[#0d2233]">{item.titulo}</dt>
                        <dd className="mt-1 text-[15px] leading-relaxed text-gray-600">{item.texto}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* 9. Que documentação poderá ser necessária? — navegação e painéis (computador), acordeão (telemóvel).
            ESCONDIDA para já (MOSTRAR_DOCUMENTACAO): sem a secção, a seguir à proposta vem logo o formulário. */}
        {MOSTRAR_DOCUMENTACAO && (
          <section className={`bg-[#f5f9fd] ${ESPACO}`}>
            <div className={MARGENS}>
              <CabecalhoSeccao titulo={tx('documentosTitulo')}>
                <p>{tx('documentosIntro')}</p>
              </CabecalhoSeccao>
              <motion.div className="mt-8 md:mt-10" {...aparecer(0.1)}>
                <Documentacao categorias={documentos} etiqueta={tx('documentosEtiqueta')} rotulo={tx('documentosTitulo')} />
              </motion.div>
            </div>
          </section>
        )}

        {/* 10. Formulário «Vamos analisar o seu caso?» — Opção 2 (21/12): a mesma fotografia com o azul-escuro por cima,
            título e texto à esquerda e, por baixo, o formulário num cartão branco a toda a largura (FormularioPedido) */}
        <section
          id="pedir-analise"
          aria-labelledby="cr-form-titulo"
          className="relative isolate scroll-mt-20 overflow-hidden bg-[#0d2233] pb-12 pt-14 md:pb-20 md:pt-20"
        >
          <img
            src={FOTO_FORMULARIO}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="absolute inset-x-0 top-0 -z-20 h-[300px] w-full object-cover object-[70%_35%] lg:inset-y-0 lg:h-full lg:object-[60%_center]"
          />
          <span aria-hidden="true" className="absolute inset-0 -z-10 lg:hidden" style={{ backgroundImage: AZUL_FORMULARIO_TELEMOVEL }} />
          <span aria-hidden="true" className="absolute inset-0 -z-10 hidden lg:block" style={{ backgroundImage: AZUL_FORMULARIO_COMPUTADOR }} />

          <div className={MARGENS}>
            <motion.div {...aparecer()}>
              <h2 id="cr-form-titulo" className="text-3xl font-bold leading-tight text-white md:text-[40px]">
                {tx('formTitulo')}
              </h2>
              <p className="mt-4 max-w-2xl text-lg leading-relaxed text-white/85">{tx('formTexto')}</p>
            </motion.div>
            <FormularioPedido />
          </div>
        </section>

        {/* 11. Perguntas frequentes, no estilo do FAQ do site: 5 categorias. Título e introdução à esquerda, na mesma linha dos
            separadores e das perguntas. No computador, separadores à esquerda e as perguntas da categoria escolhida à
            direita; no telemóvel, as categorias umas por baixo das outras. Em cada categoria só fica aberta uma resposta
            de cada vez. No fim, a nota legal e a data de revisão; logo a seguir, o rodapé (com o mesmo azul-escuro). */}
        <section aria-labelledby="cr-faq-titulo" className="border-b border-t border-white/10 bg-[#0d2233] pb-10 pt-14 md:pb-12 md:pt-[72px]">
          <div className={MARGENS}>
            <motion.div className="mb-8" {...aparecer()}>
              <h2 id="cr-faq-titulo" className="text-3xl font-bold leading-tight text-white md:text-4xl">
                {tx('faq.titulo')}
              </h2>
              <div className="mt-3 max-w-3xl space-y-3 text-base leading-relaxed text-gray-300 md:text-[17px]">
                {paragrafos(objeto('faq.intro')).map((paragrafo) => (
                  <p key={paragrafo}>{paragrafo}</p>
                ))}
              </div>
            </motion.div>

            <motion.div className="lg:grid lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start lg:gap-10" {...aparecer(0.1)}>
              <div
                role="tablist"
                aria-orientation="vertical"
                aria-labelledby="cr-faq-titulo"
                className="hidden lg:flex lg:flex-col lg:gap-2"
              >
                {categoriasFaq.map((categoria, c) => {
                  const ativa = c === categoriaAtiva;
                  return (
                    <button
                      key={categoria.titulo}
                      type="button"
                      role="tab"
                      id={`cr-faq-separador-${c}`}
                      aria-selected={ativa}
                      aria-controls={`cr-faq-categoria-${c}`}
                      tabIndex={ativa ? 0 : -1}
                      onClick={() => setCategoriaAtiva(c)}
                      onKeyDown={(evento) => teclasCategorias(evento, c)}
                      className={`rounded-lg px-5 py-4 text-left text-[15px] font-semibold leading-snug transition-colors ${
                        ativa
                          ? 'bg-white text-gray-900 shadow-md'
                          : 'text-gray-300 ring-1 ring-inset ring-white/15 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {categoria.titulo}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-12 lg:space-y-0">
                {categoriasFaq.map((categoria, c) => (
                  <div
                    key={categoria.titulo}
                    role="tabpanel"
                    id={`cr-faq-categoria-${c}`}
                    aria-labelledby={`cr-faq-separador-${c}`}
                    className={c === categoriaAtiva ? '' : 'lg:hidden'}
                  >
                    <h3 className="mb-4 border-l-4 border-[#79b2e9] pl-3 text-xl font-bold text-white lg:sr-only">
                      {categoria.titulo}
                    </h3>
                    <div className="space-y-4">
                      {lista<PerguntaFaq>(categoria.perguntas).map((item, q) => {
                        const aberta = abertas[c] === q;
                        const Seta = aberta ? ChevronUp : ChevronDown;
                        return (
                          <div key={item.pergunta} className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-md">
                            <h4>
                              <button
                                type="button"
                                id={`cr-faq-pergunta-${c}-${q}`}
                                aria-expanded={aberta}
                                aria-controls={`cr-faq-resposta-${c}-${q}`}
                                onClick={() => alternarPergunta(c, q)}
                                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-gray-50 md:px-6"
                              >
                                <span className="font-semibold text-gray-900">{item.pergunta}</span>
                                <Seta className="h-5 w-5 shrink-0 text-[#0d2233]" aria-hidden="true" />
                              </button>
                            </h4>
                            <div
                              id={`cr-faq-resposta-${c}-${q}`}
                              role="region"
                              aria-labelledby={`cr-faq-pergunta-${c}-${q}`}
                              hidden={!aberta}
                              className="px-5 pb-5 md:px-6"
                            >
                              <ConteudoResposta blocos={item.resposta} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* aviso legal (texto do Carlos, 19/12): retirado da página a 22/12 (ver MOSTRAR_AVISO_LEGAL) */}
            {MOSTRAR_AVISO_LEGAL && (
              <div className="mt-10 border-t border-white/10 pt-6 md:mt-12">
                <div className="max-w-4xl space-y-2.5 text-[15px] leading-relaxed text-white/80">
                  {paragrafos(objeto('faq.notaLegal')).map((paragrafo) => (
                    <p key={paragrafo}>{paragrafo}</p>
                  ))}
                </div>
                <p className="mt-4 text-xs leading-relaxed text-gray-400">{tx('faq.revisao')}</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </MotionConfig>
  );
};

export default CreditoPage;
