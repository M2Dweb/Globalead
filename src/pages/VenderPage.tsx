import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Aperture, BarChart3, CalendarCheck, Camera, Check, ChevronDown, ClipboardCheck, FileCheck, FileText, Gauge, Handshake, Home, KeyRound,
  Landmark, ListChecks, MapPin, Megaphone, MessageCircle, PaintRoller, Phone, Rocket, Scale, Search, Share2, ShieldCheck, Star, Target,
  TrendingUp, UserCheck, Users, type LucideIcon
} from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';
import LoadingSpinner from '../components/LoadingSpinner';
import SEOHead from '../components/SEOHead';
import VenderForm, { ID_FORMULARIO, ID_FORMULARIO_FINAL } from '../components/VenderForm';
import VideoPortfolioCarousel from '../components/VideoPortfolioCarousel';
import { DEFAULT_LANG, LANGUAGES, pathForLang, type Lang } from '../i18n/languages';
import { supabase } from '../lib/supabase';
import { imageUrl, onImageCdnError } from '../lib/imageUrl';
import { getTranslated, type TranslatableRow } from '../lib/translations';
import {
  ligacaoTelefone, ligacaoWhatsapp, useConteudoVender, ORIGEM_FINAL, ORIGEM_INTERMEDIO,
  type Foco, type FotoGaleriaVender, type TemaVender, type TestemunhoVender
} from '../lib/paginaVender';

// Página /vender: a apresentação do serviço aos proprietários e o pedido de estudo de mercado (em dois formulários).
// É a página dos QR codes (?o=escritorio|montra|cartoes|folhetos|placas) e dos links de recomendação (?r=<código>) gerados no CRM;
// a origem fica guardada na visita e segue com o formulário.
// Ordem (pedido do Carlos, 07/12 à noite): 1. topo · 2. estratégia · 3. como ajudamos a vender · 4. formulário intermédio ·
// 5. como acompanhamos a venda · 6. vídeos (o componente da página Imóveis) · 7. o que dizem os proprietários (até quatro
// testemunhos e a galeria de fotografias) · 8. a visão · 9. formulário final · 10. principais dúvidas · 11. rodapé (o do site).
// As secções sem conteúdo não aparecem. «Quem o vai acompanhar» e «Serviços» saíram da página (os dados continuam guardados).
// Design: uma página leve, com espaço entre as secções — o topo escuro com a fotografia e o gradiente azul-escuro (como na página
// Recrutamento) → secções claras com apontamentos azuis (números e ícones de linha do mesmo azul-claro) → os formulários com o
// gradiente azul (e uma fotografia opcional) → a visão numa caixa azul-marinho isolada → as dúvidas e o rodapé.
// Os dois formulários são o mesmo componente (VenderForm: os mesmos campos, validações, autorizações, envio e mensagens), cada um
// com os seus ids e a sua origem («Formulário intermédio» / «Formulário final»), que segue com o pedido para o CRM.
// TODO O CONTEÚDO É EDITÁVEL no CRM (Site globalead.pt › Vender; «Guardar e publicar»): ver src/lib/paginaVender.ts.
//   Quem assina a visão: nome, função e fotografia da Equipa. O botão do WhatsApp da visão usa o número que o CRM põe na versão
//   (o número de trabalho da pessoa escolhida, nas definições do CRM): não há números no código.

// os ícones que se podem escolher (os mesmos nomes do editor do CRM); um nome desconhecido fica com o gráfico
const ICONES: Record<string, LucideIcon> = {
  'bar-chart-3': BarChart3, camera: Camera, 'share-2': Share2, handshake: Handshake, home: Home, 'key-round': KeyRound,
  'file-text': FileText, scale: Scale, users: Users, search: Search, megaphone: Megaphone, 'shield-check': ShieldCheck,
  'calendar-check': CalendarCheck, 'paint-roller': PaintRoller, 'trending-up': TrendingUp, 'message-circle': MessageCircle,
  aperture: Aperture, rocket: Rocket, 'user-check': UserCheck, gauge: Gauge, 'file-check': FileCheck, landmark: Landmark,
  target: Target, 'clipboard-check': ClipboardCheck, 'list-checks': ListChecks
};

interface Membro extends TranslatableRow {
  id: string;
  name: string;
  role: string;
  photo_url: string | null;
}

const fotoSrc = (url: string) => imageUrl(url.replace(/^https:\/\/(www\.)?globalead\.pt(?=\/)/, ''));
const texto = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

const tituloSeccao = 'text-3xl font-bold text-gray-900 md:text-4xl';
// o espaço de cada secção (07/12: maior, para as secções ficarem mais separadas) e as margens do resto do site
const ESPACO = 'py-20 md:py-28';
const MARGENS = 'mx-auto max-w-7xl px-4 sm:px-6 lg:px-8';
// fundo azul muito claro (Como ajudamos a vender); os apontamentos azuis são os azuis do site
const AZUL_CLARO = '#f4f8fc';
// 07/12 (noite, imagem de referência do Carlos): o azul-claro dos números e de todos os ícones de linha (Estratégia e Como
// ajudamos), todos com a mesma espessura de linha; a linha vertical fina que separa as partes de cada cartão
const AZUL_ICONE = '#4a9fdc';
const TRACO = 1.5;
const LINHA = 'w-px flex-none self-stretch bg-[#d5e3f0]';
const numero = (i: number) => String(i + 1).padStart(2, '0');
// os parágrafos de um texto (separados por uma linha em branco)
const paragrafos = (t: string) => t.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);

// Topo: o mesmo azul e os mesmos gradientes da página Recrutamento (o azul integra a fotografia com o texto, sem a esconder)
const AZUL_TOPO = '#0d2233';
const GRADIENTE_TOPO_PC =
  'linear-gradient(90deg, #0d2233 0%, rgba(13,34,51,0.96) 10%, rgba(13,34,51,0.86) 20%, rgba(13,34,51,0.66) 31%, ' +
  'rgba(13,34,51,0.42) 42%, rgba(13,34,51,0.2) 53%, rgba(13,34,51,0.06) 62%, rgba(13,34,51,0) 70%)';
const GRADIENTE_TOPO_TM =
  'linear-gradient(180deg, #0d2233 0%, rgba(13,34,51,0.82) 12%, rgba(13,34,51,0.45) 28%, rgba(13,34,51,0.14) 42%, rgba(13,34,51,0) 55%)';
// o ponto focal escolhido no CRM (em %, de 0 a 100; sem ele, o centro)
const posicao = (f?: Foco) => {
  const n = (v: unknown) => {
    const x = Number(v);
    return Number.isFinite(x) ? Math.min(100, Math.max(0, x)) : 50;
  };
  return `${n(f?.x)}% ${n(f?.y)}%`;
};
// a fotografia com um ponto focal para o computador e outro para o telemóvel (o mesmo corte que as pré-visualizações do CRM)
const focos = (pc?: Foco, tm?: Foco) => ({ '--foco-pc': posicao(pc), '--foco-tm': posicao(tm) }) as React.CSSProperties;
const OBJ_FOCO = 'object-cover object-[var(--foco-tm)] lg:object-[var(--foco-pc)]';

// Um passo da «Estratégia» (07/12, à noite, como na imagem de referência): o número grande, a linha vertical, o ícone de linha
// numa área própria e o conteúdo; as larguras são fixas, por isso os títulos e os textos começam no mesmo sítio em todos os
// cartões. No telemóvel, tudo mais pequeno, na mesma disposição.
const Passo: React.FC<{ x: TemaVender; i: number }> = ({ x, i }) => {
  const Icone = ICONES[x.icone] || BarChart3;
  return (
    <li className="flex items-center rounded-2xl border border-[#e2ebf3] bg-[#f7fafd] px-4 py-5 sm:px-6 sm:py-6 xl:px-7 xl:py-7">
      <span
        aria-hidden="true"
        className="w-10 flex-none text-[32px] font-bold leading-none tracking-tight tabular-nums sm:w-[60px] sm:text-[46px] lg:w-14 lg:text-[44px] xl:w-[72px] xl:text-[56px]"
        style={{ color: AZUL_ICONE }}
      >
        {numero(i)}
      </span>
      <span aria-hidden="true" className={`mx-3 sm:mx-5 lg:mx-4 xl:mx-6 ${LINHA}`} />
      <span aria-hidden="true" className="flex w-7 flex-none justify-center sm:w-10 xl:w-[52px]">
        <Icone className="h-7 w-7 sm:h-10 sm:w-10 xl:h-[52px] xl:w-[52px]" style={{ color: AZUL_ICONE }} strokeWidth={TRACO} />
      </span>
      <div className="ml-3.5 min-w-0 sm:ml-5 lg:ml-4 xl:ml-6">
        <h3 className="text-[17px] font-semibold leading-snug text-gray-900 sm:text-[19px] xl:text-xl">{x.titulo}</h3>
        <p className="mt-1.5 whitespace-pre-line text-[15px] leading-relaxed text-gray-700 sm:text-base">{x.texto}</p>
      </div>
    </li>
  );
};

// Um bloco de «Como ajudamos a vender» (07/12, à noite): o ícone de linha numa coluna própria, centrado na vertical, a linha
// vertical a seguir e o conteúdo (o título e o texto começam sempre no mesmo sítio). Blocos claros com texto escuro.
const Bloco: React.FC<{ x: TemaVender }> = ({ x }) => {
  const Icone = ICONES[x.icone] || BarChart3;
  return (
    <div className="flex items-center rounded-2xl border border-[#e2ebf3] bg-white px-4 py-5 shadow-[0_1px_3px_rgba(13,34,51,0.04)] sm:px-6 sm:py-6 xl:px-7 xl:py-7">
      <span aria-hidden="true" className="flex w-8 flex-none justify-center self-stretch sm:w-11 xl:w-12">
        <Icone className="h-8 w-8 self-center sm:h-10 sm:w-10 xl:h-11 xl:w-11" style={{ color: AZUL_ICONE }} strokeWidth={TRACO} />
      </span>
      <span aria-hidden="true" className={`mx-3.5 sm:mx-5 xl:mx-6 ${LINHA}`} />
      <div className="min-w-0">
        <h3 className="text-[17px] font-semibold leading-snug text-gray-900 sm:text-[19px] xl:text-xl">{x.titulo}</h3>
        <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-gray-700 sm:text-base">{x.texto}</p>
      </div>
    </div>
  );
};

// Um testemunho (07/12, à noite): as estrelas, o texto (com «ler tudo» se houver o completo) e, em baixo, a fotografia (se
// houver), o nome, a localização e a origem (com a ligação para o testemunho completo, se houver)
const Testemunho: React.FC<{ x: TestemunhoVender; lerTudo: string; lerMenos: string }> = ({ x, lerTudo, lerMenos }) => {
  const [aberto, setAberto] = useState(false);
  const curto = texto(x.excerto) || texto(x.texto);
  const completo = texto(x.texto);
  const temMais = !!completo && completo !== curto;
  const local = texto(x.local), origem = texto(x.origem), ligacao = texto(x.ligacao);
  return (
    <figure className="flex h-full flex-col rounded-2xl border border-[#edf1f5] bg-gray-50 p-6 sm:p-7">
      <div className="flex text-yellow-400" aria-hidden="true">
        {[...Array(5)].map((_, i) => <Star key={i} className="h-4 w-4 fill-current" />)}
      </div>
      <blockquote className="mt-3 flex-grow whitespace-pre-line leading-relaxed text-gray-700">“{aberto && temMais ? completo : curto}”</blockquote>
      {temMais && (
        <button
          type="button"
          onClick={() => setAberto(v => !v)}
          aria-expanded={aberto}
          className="mt-3 self-start text-sm font-semibold text-[#1689cd] hover:underline"
        >
          {aberto ? lerMenos : lerTudo}
        </button>
      )}
      <figcaption className="mt-5 flex items-center gap-3 border-t border-gray-200 pt-4">
        {texto(x.foto) && (
          <img
            src={fotoSrc(x.foto)}
            onError={onImageCdnError}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-11 w-11 flex-none rounded-full object-cover object-[50%_18%]"
          />
        )}
        <div className="min-w-0">
          <p className="font-semibold text-gray-900">{x.nome}</p>
          {(local || origem || ligacao) && (
            <p className="text-sm text-gray-500">
              {local}
              {local && (origem || ligacao) ? ' · ' : ''}
              {ligacao ? (
                <a href={ligacao} target="_blank" rel="noopener noreferrer" className="font-medium text-[#1689cd] hover:underline">
                  {origem || lerTudo} <span aria-hidden="true">↗</span>
                </a>
              ) : origem}
            </p>
          )}
        </div>
      </figcaption>
    </figure>
  );
};

// A galeria (07/12, à noite): até quatro fotografias reais do Carlos com proprietários; só aparecem as que têm a autorização das
// pessoas confirmada no CRM. No computador, numa linha, em alturas alternadas (dinâmica, sem pesar); no telemóvel, em duas
// colunas. Cada fotografia tem o texto alternativo, a legenda (opcional) e um ponto focal para cada aparelho.
const COLUNAS_GALERIA = ['', 'lg:grid-cols-2', 'lg:grid-cols-2', 'lg:grid-cols-3', 'lg:grid-cols-4'];
const Galeria: React.FC<{ fotos: FotoGaleriaVender[] }> = ({ fotos }) => (
  <div className={`mt-12 grid grid-cols-2 gap-3 sm:gap-4 md:mt-14 lg:items-start lg:gap-5 ${COLUNAS_GALERIA[fotos.length] || 'lg:grid-cols-4'}`}>
    {fotos.map((g, i) => (
      <figure key={g.id || i} className={`min-w-0 ${fotos.length === 1 ? 'col-span-2 lg:col-span-1' : ''} ${i % 2 === 1 ? 'lg:mt-8' : ''}`}>
        <div className="aspect-square overflow-hidden rounded-xl bg-gray-100 lg:aspect-[4/3]">
          <img
            src={fotoSrc(g.foto)}
            onError={onImageCdnError}
            alt={texto(g.alt)}
            loading="lazy"
            decoding="async"
            className={`h-full w-full ${OBJ_FOCO}`}
            style={focos(g.focoPc, g.focoTm)}
          />
        </div>
        {texto(g.legenda) && <figcaption className="mt-2.5 text-[13px] leading-snug text-gray-600">{texto(g.legenda)}</figcaption>}
      </figure>
    ))}
  </div>
);

// O formulário final (07/12, à noite; até 08/12 também o intermédio): o gradiente azul (como na página Recrutamento) e, se houver, a fotografia por baixo dele
// (decorativa, com um ponto focal para cada aparelho, sempre coberta pelo azul, para o texto se ler bem); o cartão branco do
// formulário fica por cima, sem nada atrás dos campos. No computador: o texto à esquerda e o cartão à direita; no telemóvel: o
// texto e, por baixo, o cartão.
type DadosFormulario = { titulo: string; texto: string; foto: string; focoPc: Foco; focoTm: Foco };
const GRADIENTE_FORM_PC = 'linear-gradient(90deg, #0a2d49 0%, #0b3354 52%, #10466f 100%)';
const GRADIENTE_FORM_TM = 'linear-gradient(180deg, #0a2d49 0%, #0c3456 55%, #0f426a 100%)';
// com fotografia: a camada azul da página Recrutamento (mais escura do lado do texto)
const CAMADA_FORM_PC = 'linear-gradient(90deg, rgba(10,45,73,0.94) 0%, rgba(10,45,73,0.86) 38%, rgba(10,45,73,0.78) 100%)';
const CAMADA_FORM_TM = 'linear-gradient(180deg, rgba(10,45,73,0.92) 0%, rgba(10,45,73,0.86) 45%, rgba(10,45,73,0.84) 100%)';
const FundoFormulario: React.FC<{ f: DadosFormulario }> = ({ f }) => (
  <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
    {texto(f.foto) ? (
      <>
        <img src={fotoSrc(f.foto)} onError={onImageCdnError} alt="" loading="lazy" decoding="async" className={`h-full w-full ${OBJ_FOCO}`} style={focos(f.focoPc, f.focoTm)} />
        <div className="absolute -inset-px lg:hidden" style={{ background: CAMADA_FORM_TM }} />
        <div className="absolute -inset-px hidden lg:block" style={{ background: CAMADA_FORM_PC }} />
      </>
    ) : (
      <>
        <div className="absolute inset-0 lg:hidden" style={{ background: GRADIENTE_FORM_TM }} />
        <div className="absolute inset-0 hidden lg:block" style={{ background: GRADIENTE_FORM_PC }} />
      </>
    )}
  </div>
);
const SeccaoFormulario: React.FC<{
  idTitulo: string; f: DadosFormulario; frase?: string; formulario: React.ReactNode; contactos?: React.ReactNode;
}> = ({ idTitulo, f, frase, formulario, contactos }) => (
  <section className="relative isolate overflow-hidden bg-[#0a2d49] py-20 text-white md:py-28" aria-labelledby={idTitulo}>
    <FundoFormulario f={f} />
    {frase && (
      <div className={MARGENS}>
        <p className="max-w-4xl border-b border-white/15 pb-10 text-2xl font-bold leading-snug md:pb-14 md:text-[34px] md:leading-tight">{frase}</p>
      </div>
    )}
    <div className={`mx-auto grid max-w-7xl grid-cols-1 gap-x-16 gap-y-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:grid-rows-[auto_1fr] lg:px-8 ${frase ? 'mt-10 md:mt-14' : ''}`}>
      <div className="lg:col-start-1 lg:row-start-1">
        <h2 id={idTitulo} className="text-3xl font-bold leading-tight md:text-4xl">{f.titulo}</h2>
        {f.texto && <p className="mt-5 max-w-xl whitespace-pre-line text-base leading-relaxed text-white/80 md:text-lg">{f.texto}</p>}
      </div>
      <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">{formulario}</div>
      {contactos && <div className="lg:col-start-1 lg:row-start-2 lg:self-end">{contactos}</div>}
    </div>
  </section>
);

// O formulário intermédio (08/12, briefing do Carlos): o fundo da página fica branco (nada de secção azul-marinho nem de espaço
// vazio dos lados). Em cima, o título, o texto e uma pequena linha azul-clara; por baixo, um só bloco com a faixa fotográfica
// estreita (opcional, editável no CRM: fotografia, texto alternativo e um ponto focal para cada aparelho; só com «gradiente», um
// azul muito suave por cima) e o formulário, em fundo cinzento muito claro (VenderForm, disposicao="faixa"). No telemóvel,
// tudo numa coluna.
type DadosIntermedio = DadosFormulario & { fotoAlt?: string; gradiente?: boolean };
const GRADIENTE_FAIXA = 'linear-gradient(90deg, rgba(121,178,233,0.30) 0%, rgba(121,178,233,0.12) 40%, rgba(121,178,233,0) 72%)';
const SeccaoIntermedia: React.FC<{ idTitulo: string; f: DadosIntermedio; formulario: React.ReactNode }> = ({ idTitulo, f, formulario }) => (
  <section className={`bg-white ${ESPACO}`} aria-labelledby={idTitulo}>
    <div className={MARGENS}>
      <h2 id={idTitulo} className={tituloSeccao}>{f.titulo}</h2>
      {f.texto && <p className="mt-4 max-w-2xl whitespace-pre-line text-base leading-relaxed text-gray-700 md:text-lg">{f.texto}</p>}
      <span aria-hidden="true" className="mt-7 block h-1 w-20 rounded-full bg-[#79b2e9]" />
      <div className="mt-9 overflow-hidden rounded-xl border border-[#e3e9ef] md:mt-10">
        {texto(f.foto) && (
          <div className="relative h-[112px] sm:h-[104px] lg:h-[88px]">
            <img
              src={fotoSrc(f.foto)}
              onError={onImageCdnError}
              alt={texto(f.fotoAlt)}
              loading="lazy"
              decoding="async"
              className={`h-full w-full ${OBJ_FOCO}`}
              style={focos(f.focoPc, f.focoTm)}
            />
            {f.gradiente === true && <span aria-hidden="true" className="absolute inset-0" style={{ background: GRADIENTE_FAIXA }} />}
          </div>
        )}
        {formulario}
      </div>
    </div>
  </section>
);

const VenderPage: React.FC = () => {
  const { i18n } = useTranslation();
  const { c, versao, pronto } = useConteudoVender();
  const lingua: Lang = (LANGUAGES as readonly string[]).includes(i18n.language) ? (i18n.language as Lang) : DEFAULT_LANG;
  const [assina, setAssina] = useState<Membro | null>(null);

  // Quem assina a visão (escolhido no CRM): nome, função e fotografia vêm da Equipa
  const idAssina = c.quem.visaoPessoa;
  useEffect(() => {
    if (!idAssina) { setAssina(null); return; }
    supabase
      .from('team_members')
      .select('id, name, role, photo_url, translations')
      .eq('is_published', true)
      .eq('id', idAssina)
      .then(({ data, error }) => {
        if (error) console.error('Erro ao carregar a equipa:', error);
        setAssina(((data as Membro[]) || [])[0] || null);
      });
  }, [idAssina]);

  const comFoto = !!c.abertura.foto.trim();
  const [antes, depois] = (() => {
    const i = c.como.incluido.indexOf(': ');
    return i > 0 ? [c.como.incluido.slice(0, i + 1), c.como.incluido.slice(i + 2)] : ['', c.como.incluido];
  })();
  const etapas = c.como.acompanhamento;
  const colunas = Math.min(4, Math.max(1, etapas.length));
  const temContactos = !!(c.final.telefone || c.final.whatsapp || c.final.morada);
  // os testemunhos (até quatro): um cartão sem texto ou sem nome fica escondido até ser completado no CRM
  const testemunhos = c.testemunhos.itens.filter(x => (texto(x.excerto) || texto(x.texto)) && texto(x.nome)).slice(0, 4);
  // a galeria (até quatro): só as fotografias com a autorização das pessoas confirmada no CRM
  const galeria = (Array.isArray(c.testemunhos.galeria) ? c.testemunhos.galeria : [])
    .filter(g => g && texto(g.foto) && g.autorizada === true)
    .slice(0, 4);
  // o botão do WhatsApp da visão: só com o número (posto pelo CRM) e o texto do botão
  const whatsappVisao = texto(c.quem.visaoWhatsapp).replace(/\D/g, '').length >= 9 && texto(c.quem.visaoBotao)
    ? ligacaoWhatsapp(c.quem.visaoWhatsapp, c.quem.visaoMensagem)
    : '';
  // a visão (e, se tiver texto, o «Quem somos» antes dela), numa só coluna
  const partesVisao = [
    { titulo: c.quem.titulo, texto: c.quem.texto },
    { titulo: c.quem.visaoTitulo, texto: c.quem.visaoTexto }
  ].filter(p => texto(p.texto));

  // à espera da versão publicada no CRM (no máximo 3 s): nunca aparece um texto antigo por um instante
  if (!pronto) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white pt-[72px]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  // «Incluído …, sem custo adicional:» a negrito (o que vem antes dos dois pontos); o resto normal
  const incluido = c.como.incluido && (
    <p className="mt-12 flex items-start gap-3 leading-relaxed text-gray-700">
      <Check className="mt-0.5 h-5 w-5 flex-none text-[#79b2e9]" aria-hidden="true" />
      <span>
        {antes && <strong className="font-semibold text-[#0d2233]">{antes}</strong>}{antes ? ' ' : ''}{depois}
      </span>
    </p>
  );

  return (
    <div className="bg-white pt-[72px]">{/* o espaço do cabeçalho fixo (como na página Sobre) */}
      {/* O título e a descrição no Google e nas partilhas (CRM); por cima dos de origem, que o App.tsx põe */}
      <SEOHead
        title={c.partilha.titulo}
        description={c.partilha.descricao}
        image={c.partilha.imagem || undefined}
        url={`https://globalead.pt${pathForLang(lingua, '/vender')}`}
        lang={lingua}
      />

      {/* 1. Topo: o texto à esquerda e a fotografia à direita, com o gradiente azul-escuro (como na página Recrutamento).
          No telemóvel, a fotografia fica por baixo do texto. Cada aparelho tem o seu ponto focal (CRM). Sem fotografia: só o azul. */}
      <section className="relative isolate overflow-hidden text-white" style={{ backgroundColor: AZUL_TOPO }} aria-labelledby="vender-titulo">
        {comFoto && (
          <div className="absolute inset-y-0 right-0 hidden w-[64%] lg:block">
            <img
              src={imageUrl(c.abertura.foto)}
              onError={onImageCdnError}
              alt={c.abertura.fotoAlt}
              decoding="async"
              className="h-full w-full object-cover"
              style={{ objectPosition: posicao(c.abertura.focoPc) }}
            />
            <div aria-hidden="true" className="absolute -inset-px" style={{ background: GRADIENTE_TOPO_PC }} />
            {c.abertura.legenda && (
              <p className="absolute bottom-6 right-8 max-w-sm text-right text-[13px] leading-snug text-white/90 [text-shadow:0_1px_8px_rgba(0,0,0,0.55)]">
                {c.abertura.legenda}
              </p>
            )}
          </div>
        )}
        <div className="relative mx-auto max-w-7xl px-4 pb-12 pt-12 sm:px-6 md:pt-16 lg:flex lg:min-h-[600px] lg:items-center lg:px-8 lg:py-20">
          <div className={comFoto ? 'lg:w-[46%]' : 'max-w-3xl'}>
            {c.abertura.etiqueta && <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#83c9ed]">{c.abertura.etiqueta}</p>}
            <h1 id="vender-titulo" className={`text-[32px] font-bold leading-tight md:text-[42px] md:leading-[1.12] ${c.abertura.etiqueta ? 'mt-4' : ''}`}>
              {c.abertura.titulo}
            </h1>
            {c.abertura.texto && <p className="mt-5 max-w-xl whitespace-pre-line text-base leading-relaxed text-blue-100 md:text-lg">{c.abertura.texto}</p>}
            {c.abertura.botao && (
              <a
                href="#como-trabalhamos"
                className="mt-8 inline-flex min-h-[48px] items-center justify-center rounded-lg border border-white bg-white px-8 text-base font-semibold text-[#0d2233] transition-colors hover:border-[#79b2e9] hover:bg-[#79b2e9] hover:text-white"
              >
                {c.abertura.botao}
              </a>
            )}
          </div>
        </div>
        {comFoto && (
          <div className="relative aspect-[4/3] w-full sm:aspect-[16/9] lg:hidden">
            <img
              src={imageUrl(c.abertura.foto)}
              onError={onImageCdnError}
              alt={c.abertura.fotoAlt}
              decoding="async"
              className="h-full w-full object-cover"
              style={{ objectPosition: posicao(c.abertura.focoTm) }}
            />
            <div aria-hidden="true" className="absolute -inset-px" style={{ background: GRADIENTE_TOPO_TM }} />
            {c.abertura.legenda && (
              <p className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0d2233]/85 to-transparent px-4 pb-4 pt-10 text-[13px] text-white sm:px-6">
                {c.abertura.legenda}
              </p>
            )}
          </div>
        )}
      </section>

      {/* 2. e 3. Estratégia e Como ajudamos a vender (secções claras). O botão do topo leva aqui. */}
      <div id="como-trabalhamos" className="scroll-mt-20">
        {/* Estratégia: cartões numerados 01, 02, … (duas colunas no computador, uma no tablet e no telemóvel) */}
        {c.metodo.passos.length > 0 && (
          <section className={ESPACO} aria-labelledby="vender-metodo">
            <div className={MARGENS}>
              <h2 id="vender-metodo" className={tituloSeccao}>{c.metodo.titulo}</h2>
              <ol className="mt-12 grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2 lg:gap-6">
                {c.metodo.passos.map((p, i) => <Passo key={p.id} x={p} i={i} />)}
              </ol>
            </div>
          </section>
        )}

        {/* Como ajudamos a vender: com quatro blocos, os dois primeiros à esquerda (coluna mais estreita) e os outros dois à
            direita (mais larga), como na imagem de referência; no telemóvel, um por baixo do outro, pela ordem */}
        <section className={ESPACO} style={{ backgroundColor: AZUL_CLARO }} aria-labelledby="vender-como">
          <div className={MARGENS}>
            <h2 id="vender-como" className={tituloSeccao}>{c.como.titulo}</h2>
            <div
              className={`mt-12 grid grid-cols-1 gap-4 sm:gap-5 lg:gap-6 ${
                c.como.temas.length === 4 ? 'lg:grid-flow-col lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] lg:grid-rows-2' : 'lg:grid-cols-2'
              }`}
            >
              {c.como.temas.map(x => <Bloco key={x.id} x={x} />)}
            </div>
            {!etapas.length && incluido}
          </div>
        </section>
      </div>

      {/* 4. Formulário intermédio (o botão do cabeçalho do site leva a este formulário: id «pedido-estudo») */}
      <SeccaoIntermedia
        idTitulo="vender-intermedio"
        f={c.intermedio}
        formulario={
          <VenderForm
            textos={c.formulario}
            versao={versao}
            prefixo="vdi"
            idFormulario={ID_FORMULARIO}
            origem={texto(c.intermedio.origem) || ORIGEM_INTERMEDIO}
            disposicao="faixa"
          />
        }
      />

      {/* 5. Como acompanhamos a venda: uma linha do tempo com os números centrados sobre cada coluna (no telemóvel, na vertical) */}
      {etapas.length > 0 && (
        <section className={ESPACO} aria-labelledby={c.como.acompanhamentoTitulo ? 'vender-acompanhamos' : undefined}>
          <div className={MARGENS}>
            {c.como.acompanhamentoTitulo && (
              <h2 id="vender-acompanhamos" className={`text-center ${tituloSeccao}`}>{c.como.acompanhamentoTitulo}</h2>
            )}
            <ol
              className="mt-14 grid grid-cols-1 lg:grid-cols-[repeat(var(--colunas),minmax(0,1fr))] lg:gap-y-14"
              style={{ '--colunas': colunas } as React.CSSProperties}
            >
              {etapas.map((x, i) => {
                const col = i % colunas;
                const ultimaDaLinha = col === colunas - 1 || i === etapas.length - 1;
                const linha = col === 0 && ultimaDaLinha ? '' : col === 0 ? 'left-1/2 right-0' : ultimaDaLinha ? 'left-0 right-1/2' : 'inset-x-0';
                const ponto = 'flex h-12 w-12 flex-none items-center justify-center rounded-full border border-[#79b2e9] bg-white text-sm font-semibold text-[#1689cd]';
                return (
                  <li key={x.id} className="flex gap-5 lg:block">
                    <div aria-hidden="true" className="flex flex-none flex-col items-center lg:hidden">
                      <span className={ponto}>{numero(i)}</span>
                      {i < etapas.length - 1 && <span className="mt-2 w-px flex-1 bg-[#cfe0ee]" />}
                    </div>
                    <div aria-hidden="true" className="relative hidden h-12 items-center justify-center lg:flex">
                      {linha && <span className={`absolute top-1/2 h-px bg-[#cfe0ee] ${linha}`} />}
                      <span className={`relative ${ponto}`}>{numero(i)}</span>
                    </div>
                    <div className={`min-w-0 ${i < etapas.length - 1 ? 'pb-10' : ''} lg:mt-8 lg:pb-0 lg:pl-7 lg:pr-7 ${col > 0 ? 'lg:border-l lg:border-[#e3ecf4]' : ''}`}>
                      <h3 className="text-lg font-semibold text-gray-900">{x.titulo}</h3>
                      <p className="mt-2 whitespace-pre-line leading-relaxed text-gray-700">{x.texto}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
            {incluido}
          </div>
        </section>
      )}

      {/* 6. Exemplos reais em vídeo (o componente da página Imóveis, com os anúncios escolhidos no CRM) */}
      {c.videos.refs.length > 0 && (
        <VideoPortfolioCarousel refs={c.videos.refs} etiqueta={c.videos.etiqueta} titulo={c.videos.titulo} intro={c.videos.intro} compacto />
      )}

      {/* 7. O que dizem os proprietários: toda a largura; a classificação em cima; até quatro testemunhos (2 × 2 no computador,
          um por baixo do outro no telemóvel) e a galeria de fotografias */}
      {(testemunhos.length > 0 || galeria.length > 0) && (
        <section className={ESPACO} aria-labelledby="vender-testemunhos">
          <div className={MARGENS}>
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
              <h2 id="vender-testemunhos" className={tituloSeccao}>{c.testemunhos.titulo}</h2>
              {c.testemunhos.googleNota && (
                <a href={c.testemunhos.googleLigacao} target="_blank" rel="noopener noreferrer" className="group inline-flex flex-wrap items-center gap-2 text-sm text-gray-600">
                  <strong className="text-base font-bold text-gray-900">{c.testemunhos.googleNota}</strong>
                  <span className="flex text-yellow-400" aria-hidden="true">
                    {[...Array(5)].map((_, i) => <Star key={i} className="h-4 w-4 fill-current" />)}
                  </span>
                  <span>{c.testemunhos.googleTexto}</span>
                  {c.testemunhos.googleLigacaoTexto && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#1689cd] group-hover:underline">{c.testemunhos.googleLigacaoTexto} ↗</span>
                    </>
                  )}
                </a>
              )}
            </div>
            {testemunhos.length > 0 && (
              <div className={`mt-10 grid grid-cols-1 gap-5 md:gap-6 ${testemunhos.length > 1 ? 'md:grid-cols-2' : ''}`}>
                {testemunhos.map(x => (
                  <Testemunho key={x.id} x={x} lerTudo={c.testemunhos.lerTudo} lerMenos={c.testemunhos.lerMenos} />
                ))}
              </div>
            )}
            {galeria.length > 0 && <Galeria fotos={galeria} />}
          </div>
        </section>
      )}

      {/* 8. A visão: uma caixa azul-marinho centrada, com espaço branco à volta; o título centrado e o texto numa só coluna, de
          largura limitada (alinhado à esquerda). Em baixo: quem assina (à esquerda) e o botão do WhatsApp (à direita); no
          telemóvel, um por baixo do outro, com o botão a toda a largura. */}
      {partesVisao.length > 0 && (
        <section className={ESPACO} aria-labelledby="vender-quem">
          <div className={MARGENS}>
            <div className="mx-auto max-w-[62rem] rounded-3xl px-6 py-12 text-white sm:px-10 md:px-14 md:py-16 lg:py-20" style={{ backgroundColor: AZUL_TOPO }}>
              <div className="mx-auto max-w-[44rem]">
                {partesVisao.map((p, n) => (
                  <div key={n} className={n > 0 ? 'mt-12' : ''}>
                    {n === 0
                      ? <h2 id="vender-quem" className="text-center text-3xl font-bold leading-tight md:text-4xl">{p.titulo}</h2>
                      : <h3 className="text-center text-2xl font-bold leading-tight md:text-[28px]">{p.titulo}</h3>}
                    <div className="mt-8 space-y-5 text-left">
                      {paragrafos(p.texto).map((t, i) => (
                        <p key={i} className="whitespace-pre-line text-base leading-relaxed text-white/90 md:text-lg">{t}</p>
                      ))}
                    </div>
                  </div>
                ))}
                {(assina || whatsappVisao) && (
                  <div className="mt-10 flex flex-col gap-6 border-t border-white/15 pt-8 sm:flex-row sm:items-center sm:justify-between">
                    {assina ? (
                      <div className="flex items-center gap-4">
                        {assina.photo_url && (
                          <img
                            src={fotoSrc(assina.photo_url)}
                            onError={onImageCdnError}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            className="h-16 w-16 flex-none rounded-full bg-white/10 object-cover object-top"
                          />
                        )}
                        <div>
                          <p className="font-semibold text-white">{assina.name}</p>
                          <p className="text-sm text-white/70">{getTranslated(assina, 'role', i18n.language)}</p>
                        </div>
                      </div>
                    ) : <span />}
                    {whatsappVisao && (
                      <a
                        href={whatsappVisao}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-lg border border-white bg-white px-7 text-base font-semibold text-[#0d2233] transition-colors hover:border-[#79b2e9] hover:bg-[#79b2e9] hover:text-white sm:w-auto"
                      >
                        <FaWhatsapp className="h-5 w-5 flex-none" aria-hidden="true" />
                        {c.quem.visaoBotao}
                        <span className="sr-only"> (WhatsApp)</span>
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 9. Formulário final: a frase em destaque (opcional), o convite, o formulário e os contactos (só se houver algum) */}
      <SeccaoFormulario
        idTitulo="vender-final"
        f={c.final}
        frase={c.final.frase}
        formulario={
          <VenderForm
            textos={c.formulario}
            versao={versao}
            prefixo="vdf"
            idFormulario={ID_FORMULARIO_FINAL}
            origem={texto(c.final.origem) || ORIGEM_FINAL}
          />
        }
        contactos={temContactos && (
          <div className="border-t border-white/15 pt-7 text-[15px] text-white/80">
            {c.final.prefere && <p className="font-semibold text-white">{c.final.prefere}</p>}
            <ul className="mt-4 space-y-3">
              {c.final.telefone && (
                <li>
                  <a href={ligacaoTelefone(c.final.telefone)} className="inline-flex items-center gap-3 hover:text-white">
                    <Phone className="h-4 w-4 text-[#83c9ed]" aria-hidden="true" />
                    <span>{c.final.telefone}{c.final.custoChamada && <span className="text-xs text-white/50"> ({c.final.custoChamada})</span>}</span>
                  </a>
                </li>
              )}
              {c.final.whatsapp && (
                <li>
                  <a href={ligacaoWhatsapp(c.final.whatsapp)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-3 hover:text-white">
                    <FaWhatsapp className="h-4 w-4 text-[#83c9ed]" aria-hidden="true" />
                    {c.final.whatsappTexto || 'WhatsApp'}
                  </a>
                </li>
              )}
              {c.final.morada && (
                <li className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 flex-none text-[#83c9ed]" aria-hidden="true" />
                  <span>
                    {c.final.escritorio ? `${c.final.escritorio}: ` : ''}{c.final.morada}
                    {c.final.direcoesUrl && c.final.direcoes && (
                      <>
                        {' · '}
                        <a href={c.final.direcoesUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-white">
                          {c.final.direcoes}
                        </a>
                      </>
                    )}
                  </span>
                </li>
              )}
            </ul>
          </div>
        )}
      />

      {/* 10. Principais dúvidas (fechadas por defeito; a última secção de conteúdo): toda a largura útil da página; cada pergunta
          abre e fecha com um clique, com o teclado (Enter ou espaço) e no telemóvel */}
      {c.duvidas.itens.length > 0 && (
        <section className={ESPACO} aria-labelledby="vender-duvidas">
          <div className={MARGENS}>
            <h2 id="vender-duvidas" className={tituloSeccao}>{c.duvidas.titulo}</h2>
            <div className="mt-10 divide-y divide-gray-200 border-y border-gray-200">
              {c.duvidas.itens.map(item => (
                <details key={item.id} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 rounded-sm py-5 text-left text-lg font-semibold text-gray-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1689cd] [&::-webkit-details-marker]:hidden">
                    <span>{item.pergunta}</span>
                    <ChevronDown className="h-5 w-5 flex-none text-[#1689cd] transition-transform group-open:rotate-180" aria-hidden="true" />
                  </summary>
                  <p className="whitespace-pre-line pb-6 pr-11 leading-relaxed text-gray-600">{item.resposta}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

export default VenderPage;
