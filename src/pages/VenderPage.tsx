import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  BarChart3, CalendarCheck, Camera, Check, ChevronDown, FileText, Handshake, Home, KeyRound, MapPin, Megaphone, MessageCircle,
  PaintRoller, Phone, Scale, Search, Share2, ShieldCheck, Star, TrendingUp, Users, type LucideIcon
} from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';
import LoadingSpinner from '../components/LoadingSpinner';
import SEOHead from '../components/SEOHead';
import VenderForm from '../components/VenderForm';
import VideoPortfolioCarousel from '../components/VideoPortfolioCarousel';
import { DEFAULT_LANG, LANGUAGES, pathForLang, type Lang } from '../i18n/languages';
import { supabase } from '../lib/supabase';
import { imageUrl, onImageCdnError } from '../lib/imageUrl';
import { getTranslated, type TranslatableRow } from '../lib/translations';
import { ligacaoTelefone, ligacaoWhatsapp, useConteudoVender, type TestemunhoVender } from '../lib/paginaVender';

// Página /vender: a apresentação do serviço aos proprietários e, no fim, o pedido de estudo de mercado.
// É a página dos QR codes (?o=escritorio|montra|cartoes|folhetos|placas) e dos links de recomendação (?r=<código>) gerados no CRM;
// a origem fica guardada na visita e segue com o formulário.
// Ordem: 1. abertura · 2. como trabalhamos · 3. vídeos (o componente da página Imóveis) · 4. testemunhos (e a equipa, quando a
// abertura tem fotografia) · 5. principais dúvidas · 6. convite final e formulário.
// TODO O CONTEÚDO É EDITÁVEL no CRM (Site globalead.pt › Vender; «Guardar e publicar»): ver src/lib/paginaVender.ts.
//   Abertura sem fotografia: os retratos da Equipa (fotografia, nome e função vêm da tabela da equipa).
//   Abertura com fotografia: a fotografia à direita; a equipa passa para o bloco dos testemunhos, sem repetir fotografias.

// os ícones que se podem escolher para os temas (os mesmos nomes do editor do CRM); um nome desconhecido fica com o primeiro
const ICONES: Record<string, LucideIcon> = {
  'bar-chart-3': BarChart3, camera: Camera, 'share-2': Share2, handshake: Handshake, home: Home, 'key-round': KeyRound,
  'file-text': FileText, scale: Scale, users: Users, search: Search, megaphone: Megaphone, 'shield-check': ShieldCheck,
  'calendar-check': CalendarCheck, 'paint-roller': PaintRoller, 'trending-up': TrendingUp, 'message-circle': MessageCircle
};

interface Membro extends TranslatableRow {
  id: string;
  name: string;
  role: string;
  photo_url: string | null;
}

const fotoSrc = (url: string) => imageUrl(url.replace(/^https:\/\/(www\.)?globalead\.pt(?=\/)/, ''));

const tituloSeccao = 'text-3xl font-bold text-gray-900 md:text-4xl';
const tituloBloco = 'text-2xl font-bold text-gray-900 md:text-[28px]';

const Testemunho: React.FC<{ x: TestemunhoVender; lerTudo: string; lerMenos: string }> = ({ x, lerTudo, lerMenos }) => {
  const [aberto, setAberto] = useState(false);
  const temMais = !!x.texto && x.texto.trim() !== x.excerto.trim();
  return (
    <figure className="flex flex-col rounded-xl bg-gray-50 p-6">
      <div className="flex text-yellow-400" aria-hidden="true">
        {[...Array(5)].map((_, i) => <Star key={i} className="h-4 w-4 fill-current" />)}
      </div>
      <blockquote className="mt-3 flex-grow whitespace-pre-line leading-relaxed text-gray-700">“{aberto && temMais ? x.texto : x.excerto}”</blockquote>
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
        {x.foto && <img src={x.foto} alt="" loading="lazy" className="h-11 w-11 flex-none rounded-full object-cover object-[50%_18%]" />}
        <div>
          <p className="font-semibold text-gray-900">{x.nome}</p>
          {x.origem && <p className="text-sm text-gray-500">{x.origem}</p>}
        </div>
      </figcaption>
    </figure>
  );
};

const VenderPage: React.FC = () => {
  const { i18n } = useTranslation();
  const { c, versao, pronto } = useConteudoVender();
  const lingua: Lang = (LANGUAGES as readonly string[]).includes(i18n.language) ? (i18n.language as Lang) : DEFAULT_LANG;
  const [membros, setMembros] = useState<Membro[]>([]);

  // As pessoas escolhidas no CRM (pela ordem do CRM); fotografia, nome e função vêm da Equipa
  const idsPessoas = c.equipa.pessoas.map(p => p.id).join(',');
  useEffect(() => {
    const ids = idsPessoas.split(',').filter(Boolean);
    if (!ids.length) { setMembros([]); return; }
    supabase
      .from('team_members')
      .select('id, name, role, photo_url, translations')
      .eq('is_published', true)
      .in('id', ids)
      .then(({ data, error }) => {
        if (error) console.error('Erro ao carregar a equipa:', error);
        setMembros((data as Membro[]) || []);
      });
  }, [idsPessoas]);
  const pessoas = c.equipa.pessoas
    .map(p => ({ ...p, membro: membros.find(m => m.id === p.id) }))
    .filter((p): p is typeof p & { membro: Membro } => !!p.membro);

  const comFoto = !!c.abertura.foto.trim();
  const [antes, depois] = (() => {
    const i = c.como.incluido.indexOf(': ');
    return i > 0 ? [c.como.incluido.slice(0, i + 1), c.como.incluido.slice(i + 2)] : ['', c.como.incluido];
  })();

  // à espera da versão publicada no CRM (no máximo 3 s): nunca aparece um texto antigo por um instante
  if (!pronto) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white pt-[72px]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="bg-white pt-[72px]">{/* o espaço do cabeçalho fixo (como na página Sobre) */}
      {/* O título e a descrição no Google e nas partilhas (CRM, secção 9); por cima dos de origem, que o App.tsx põe */}
      <SEOHead
        title={c.partilha.titulo}
        description={c.partilha.descricao}
        image={c.partilha.imagem || undefined}
        url={`https://globalead.pt${pathForLang(lingua, '/vender')}`}
        lang={lingua}
      />

      {/* 1. Abertura: a nossa abordagem à venda e quem acompanha (sem formulário) */}
      <section className="relative overflow-hidden bg-[#0d2233] text-white lg:flex lg:min-h-[600px] lg:items-center" aria-labelledby="vender-titulo">
        <div className="relative mx-auto w-full max-w-7xl px-4 pb-10 pt-12 sm:px-6 md:pt-16 lg:px-8 lg:py-20">
          <div className="lg:w-1/2 lg:pr-14">
            {c.abertura.etiqueta && <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#83c9ed]">{c.abertura.etiqueta}</p>}
            <h1 id="vender-titulo" className="mt-4 text-[32px] font-bold leading-tight md:text-[42px] md:leading-[1.12]">{c.abertura.titulo}</h1>
            <p className="mt-5 max-w-xl whitespace-pre-line text-base leading-relaxed text-blue-100 md:text-lg">{c.abertura.texto}</p>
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

        {comFoto ? (
          // Fotografia escolhida no CRM: à direita no computador, por baixo do texto no telemóvel; a legenda (opcional) por cima
          <figure className="relative lg:absolute lg:inset-y-0 lg:right-0 lg:w-1/2">
            <img src={c.abertura.foto} alt={c.abertura.fotoAlt} className="aspect-[4/3] w-full object-cover sm:aspect-[16/9] lg:aspect-auto lg:h-full" />
            {c.abertura.legenda && (
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0d2233]/85 to-transparent px-4 pb-4 pt-10 text-[13px] text-white sm:px-6 lg:px-8">
                {c.abertura.legenda}
              </figcaption>
            )}
          </figure>
        ) : (
          // Sem fotografia: os retratos da Equipa, lado a lado, com o nome, a função e o papel de cada um.
          // No telemóvel ficam por baixo do texto; no computador, à direita.
          <div className="px-4 pb-14 sm:px-6 lg:absolute lg:inset-y-0 lg:right-0 lg:flex lg:w-1/2 lg:flex-col lg:items-center lg:justify-center lg:px-12 lg:pb-0">
            <p className="mx-auto mb-4 w-full max-w-md text-xs font-semibold uppercase tracking-[0.14em] text-[#83c9ed] lg:max-w-lg">{c.equipa.titulo}</p>
            <div className="mx-auto grid w-full max-w-md grid-cols-2 gap-4 lg:max-w-lg lg:gap-6">
              {pessoas.map(({ membro, frase }) => (
                <figure key={membro.id}>
                  {membro.photo_url && (
                    <img
                      src={fotoSrc(membro.photo_url)}
                      onError={onImageCdnError}
                      alt={membro.name}
                      decoding="async"
                      className="aspect-[4/5] w-full rounded-md bg-white/10 object-cover object-top"
                    />
                  )}
                  <figcaption className="mt-3">
                    <p className="font-semibold text-white">{membro.name}</p>
                    <p className="text-sm text-blue-100">{getTranslated(membro, 'role', i18n.language)}</p>
                    {frase && <p className="mt-1.5 text-[13px] leading-snug text-white/70">{frase}</p>}
                  </figcaption>
                </figure>
              ))}
            </div>
            {/* a equipa de apoio: só aqui (uma vez na página) */}
            {c.equipa.apoio && <p className="mx-auto mt-5 w-full max-w-md text-[13px] leading-snug text-blue-100 lg:max-w-lg">{c.equipa.apoio}</p>}
          </div>
        )}
      </section>

      {/* 2. Como trabalhamos: quatro temas e o que está incluído na mediação */}
      <section id="como-trabalhamos" className="scroll-mt-20 py-16 md:py-20" aria-labelledby="vender-como">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 id="vender-como" className={tituloSeccao}>{c.como.titulo}</h2>
          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-6">
            {c.como.temas.map(tema => {
              const Icone = ICONES[tema.icone] || BarChart3;
              return (
                <div key={tema.id} className="flex items-start gap-5 rounded-xl bg-gray-50 p-6">
                  <Icone className="h-10 w-10 flex-none text-[#79b2e9]" aria-hidden="true" />
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">{tema.titulo}</h3>
                    <p className="mt-1.5 whitespace-pre-line leading-relaxed text-gray-700">{tema.texto}</p>
                  </div>
                </div>
              );
            })}
          </div>
          {c.como.incluido && (
            <p className="mt-8 flex items-start gap-3 leading-relaxed text-gray-700">
              <Check className="mt-0.5 h-5 w-5 flex-none text-[#79b2e9]" aria-hidden="true" />
              {/* «Incluído …, sem custo adicional:» a negrito (o que vem antes dos dois pontos); o resto normal */}
              <span>
                {antes && <strong className="font-semibold text-[#0d2233]">{antes}</strong>}{antes ? ' ' : ''}{depois}
              </span>
            </p>
          )}
        </div>
      </section>

      {/* 3. Exemplos reais em vídeo (o componente da página Imóveis, com os anúncios escolhidos no CRM) */}
      {c.videos.refs.length > 0 && (
        <VideoPortfolioCarousel refs={c.videos.refs} etiqueta={c.videos.etiqueta} titulo={c.videos.titulo} intro={c.videos.intro} compacto />
      )}

      {/* 4. Testemunhos de proprietários (com fotografia na abertura, a equipa vem para aqui, sem fotografias) */}
      <section className="py-16 md:py-20" aria-labelledby="vender-testemunhos">
        <div className={`mx-auto grid max-w-7xl grid-cols-1 gap-12 px-4 sm:px-6 lg:gap-16 lg:px-8 ${comFoto ? 'lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]' : ''}`}>
          {comFoto && (
            <div>
              <h2 className={tituloBloco}>{c.equipa.titulo}</h2>
              {c.equipa.apoio && <p className="mt-3 max-w-md text-[15px] leading-relaxed text-gray-600">{c.equipa.apoio}</p>}
              <ul className="mt-7 space-y-6">
                {pessoas.map(({ membro, frase }) => (
                  <li key={membro.id}>
                    <p className="font-semibold text-gray-900">{membro.name}</p>
                    <p className="mt-0.5 text-sm text-gray-500">{getTranslated(membro, 'role', i18n.language)}</p>
                    {frase && <p className="mt-2 text-[15px] leading-relaxed text-gray-700">{frase}</p>}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
              <h2 id="vender-testemunhos" className={comFoto ? tituloBloco : tituloSeccao}>{c.testemunhos.titulo}</h2>
              {c.testemunhos.googleNota && (
                <a href={c.testemunhos.googleLigacao} target="_blank" rel="noopener noreferrer" className="group inline-flex items-center gap-2 text-sm text-gray-600">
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
            <div className={`mt-10 grid grid-cols-1 gap-5 md:gap-6 ${c.testemunhos.itens.length > 1 ? 'md:grid-cols-2' : ''}`}>
              {c.testemunhos.itens.map(x => (
                <Testemunho key={x.id} x={x} lerTudo={c.testemunhos.lerTudo} lerMenos={c.testemunhos.lerMenos} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. Principais dúvidas (fechadas por defeito), alinhadas à esquerda como os outros blocos */}
      {c.duvidas.itens.length > 0 && (
        <section className="bg-gray-50 py-16 md:py-20" aria-labelledby="vender-duvidas">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 id="vender-duvidas" className={tituloSeccao}>{c.duvidas.titulo}</h2>
            <div className="mt-10 max-w-4xl divide-y divide-gray-200 border-y border-gray-200">
              {c.duvidas.itens.map(item => (
                <details key={item.id} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold text-gray-900 [&::-webkit-details-marker]:hidden">
                    {item.pergunta}
                    <ChevronDown className="h-5 w-5 flex-none text-[#0d2233] transition-transform group-open:rotate-180" aria-hidden="true" />
                  </summary>
                  <p className="mt-3 max-w-3xl whitespace-pre-line leading-relaxed text-gray-600">{item.resposta}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 6. Convite final e formulário (o mesmo fundo e o mesmo cartão do «Fale connosco» do site) */}
      <section className="bg-[#0a2d49] py-14 text-white md:py-20" aria-labelledby="vender-final">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-x-16 gap-y-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:grid-rows-[auto_1fr] lg:px-8">
          <div className="lg:col-start-1 lg:row-start-1">
            <h2 id="vender-final" className="text-3xl font-bold leading-tight md:text-4xl">{c.final.titulo}</h2>
            <p className="mt-5 max-w-xl whitespace-pre-line text-base leading-relaxed text-white/75 md:text-lg">{c.final.texto}</p>
          </div>
          <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <VenderForm textos={c.formulario} versao={versao} />
          </div>
          <div className="lg:col-start-1 lg:row-start-2 lg:self-end">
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
          </div>
        </div>
      </section>
    </div>
  );
};

export default VenderPage;
