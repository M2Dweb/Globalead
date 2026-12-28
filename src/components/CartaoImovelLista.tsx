import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Bath, Bed, Check, Heart, MapPin, Maximize, Share2 } from 'lucide-react';
import { formatarPreco } from '../lib/filtrosImoveis';
import {
  areasDoImovel, emConstrucao, fotosDoCartao, informacaoDoImovel, novidade, ondeFica, precoDoImovel, resumoDoImovel, tipologiasDoImovel, type Imovel
} from '../lib/imoveisLista';
import { useTranslatedRow } from '../lib/translations';
import { pathForLang, type Lang } from '../i18n/languages';
import FotosImovel from './FotosImovel';
import StatusBadge from './StatusBadge';

/**
 * Cartão de um imóvel na listagem (/imoveis/lista): fotografias, etiquetas, onde fica, nome completo, preço, um ou dois dados da
 * ficha (garagem ou ano previsto, classe energética) e medidas; igual para imóveis e empreendimentos (nestes, «Desde …», as
 * tipologias e as áreas por vender). O cartão inteiro é uma ligação verdadeira: abre com o teclado, noutro separador, e o Google
 * segue-a.
 *
 * formato: 'normal' (a grelha); 'destaque' (o primeiro da lista e o primeiro empreendimento: a partir do tablet ocupa a linha
 * toda, com o começo da descrição; no telemóvel é igual aos outros. O empreendimento em destaque, por pedido do Carlos, tem mais
 * descrição em vez das medidas, também no telemóvel, e só o nome dele: «Vila Jardim», sem «Empreendimento»); 'linha' (ao lado do mapa: fotografia à esquerda); 'largo'
 * (dois empreendimentos lado a lado, com a fotografia larga); 'vendido' (pequeno, só com a fotografia, o nome, o local e o preço).
 */
type Props = {
  imovel: Imovel;
  formato?: 'normal' | 'destaque' | 'linha' | 'largo' | 'vendido';
  /** as fotografias do primeiro ecrã carregam logo */
  prioridade?: boolean;
  favorito?: boolean;
  trocarFavorito?: () => void;
};

const REDONDO =
  'flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-[#0d2233] shadow-[0_2px_10px_rgba(13,34,51,0.22)] ' +
  'transition-colors hover:bg-white hover:text-[#1f5d99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';
// as etiquetas têm a forma da de «Vendido» (StatusBadge)
const ETIQUETA = 'inline-flex items-center whitespace-nowrap px-3 py-1.5 text-[12.5px] font-semibold leading-none tracking-wide md:max-lg:px-2';

const CartaoImovelLista: React.FC<Props> = ({ imovel, formato = 'normal', prioridade = false, favorito = false, trocarFavorito }) => {
  const { t, i18n } = useTranslation();
  const tr = useTranslatedRow();
  const [copiado, setCopiado] = useState(false);
  const vendido = formato === 'vendido', linha = formato === 'linha', destaque = formato === 'destaque', largo = formato === 'largo';

  const titulo = String(tr(imovel, 'title') || '').replace(/\s+/g, ' ').trim() || t('imovel.generico');
  const endereco = `/imoveis/${imovel.ref || imovel.id}`;
  const empreendimento = imovel.type === 'empreendimento';
  const maisTexto = destaque && empreendimento;
  const preco = precoDoImovel(imovel);
  const estado = imovel.availability_status;

  const medidas: { Icone: typeof Bed; texto: string }[] = [];
  if (empreendimento) {
    const tipologias = tipologiasDoImovel(imovel), areas = areasDoImovel(imovel);
    if (tipologias) {
      const [min, max] = tipologias;
      medidas.push({ Icone: Bed, texto: min === max ? t('lista.tipologiaUma', { n: min }) : t('lista.tipologiaIntervalo', { min, max }) });
    }
    if (areas) {
      const [min, max] = areas.map(a => Math.round(a));
      medidas.push({ Icone: Maximize, texto: min === max ? `${min} m²` : t('lista.areaIntervalo', { min, max }) });
    }
  } else {
    const quartos = Number(imovel.bedrooms) || 0, wc = Number(imovel.bathrooms) || 0, area = Number(imovel.area) || 0;
    if (quartos) medidas.push({ Icone: Bed, texto: quartos === 1 ? t('lista.quartosUm') : t('lista.quartos', { n: quartos }) });
    if (wc) medidas.push({ Icone: Bath, texto: t('lista.wc', { n: wc }) });
    if (area) medidas.push({ Icone: Maximize, texto: `${area} m²` });
  }
  const informacao = informacaoDoImovel(imovel).map(([chave, valores]) => t(chave, valores)).join(' · ');

  // partilhar: a janela do telemóvel ou, no computador, copiar a ligação
  const partilhar = async () => {
    const url = `${window.location.origin}${pathForLang(i18n.language as Lang, endereco)}`;
    try {
      if (navigator.share) await navigator.share({ title: titulo, text: titulo, url });
      else {
        await navigator.clipboard.writeText(url);
        setCopiado(true);
        window.setTimeout(() => setCopiado(false), 1800);
      }
    } catch {
      /* a pessoa fechou a janela de partilha */
    }
  };

  const listaMedidas = (
    <ul className={`flex flex-wrap items-center gap-y-1.5 text-[#3f5261] ${linha ? 'gap-x-3.5 text-[13.5px]' : destaque ? 'gap-x-4 text-[14px] lg:gap-x-6 lg:text-[16px]' : 'gap-x-4 text-[14px]'}`}>
      {medidas.map(({ Icone, texto }) => (
        <li key={texto} className="flex items-center gap-1.5 whitespace-nowrap">
          <Icone className={`flex-none text-[#0d2233] ${destaque ? 'h-[17px] w-[17px] lg:h-5 lg:w-5' : 'h-[17px] w-[17px]'}`} strokeWidth={1.8} aria-hidden="true" />
          {texto}
        </li>
      ))}
    </ul>
  );
  const valor = preco > 0 ? (
    <>
      {empreendimento && <span className={`mr-1.5 font-medium text-[#5b6b77] ${vendido || linha ? 'text-[13px]' : destaque ? 'mb-0.5 block text-[14px] lg:text-[15px]' : 'text-[14px]'}`}>{t('lista.desde')}</span>}
      {formatarPreco(preco)}
    </>
  ) : (
    t('imovel.sobConsulta')
  );

  const local = (imovel.location || '') && (
    <p className={`flex items-center gap-1.5 text-[#5b6b77] ${vendido ? 'text-[12.5px]' : destaque ? 'text-[13.5px] lg:text-[15px]' : 'text-[13.5px]'}`}>
      <MapPin className="h-3.5 w-3.5 flex-none text-[#1689cd]" aria-hidden="true" />
      <span className="truncate">{vendido ? imovel.location : ondeFica(imovel)}</span>
    </p>
  );
  const nome = (
    <h3
      className={`font-bold text-[#0d2233] ${
        vendido ? 'mt-1.5 line-clamp-2 text-[14.5px] leading-[1.3] sm:text-[15px]'
        : linha ? 'mt-1 text-[16px] leading-[1.3] xl:text-[17px]'
        : destaque ? 'mt-1.5 text-[17px] leading-[1.3] sm:text-[23px] sm:leading-[1.2] lg:mt-2.5 lg:text-[30px] lg:leading-[1.18] lg:tracking-[-0.015em] xl:text-[33px]'
        : largo ? 'mt-1 text-[17px] leading-[1.3] lg:text-[19px]'
        : 'mt-1.5 text-[17px] leading-[1.3] lg:text-[18px]'
      }`}
    >
      {/* a ligação cobre o cartão inteiro; as fotografias e os botões ficam por cima */}
      <Link
        to={endereco}
        className="transition-colors after:absolute after:inset-0 after:rounded-[14px] after:content-[''] focus-visible:outline-none focus-visible:after:outline focus-visible:after:z-[4] focus-visible:after:pointer-events-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-[#1689cd] group-hover:text-[#1f5d99]"
      >
        {maisTexto ? titulo.replace(/^empreendimento\s+(d[aeo]s?\s+)?|\s+development$/i, '') : titulo}
      </Link>
    </h3>
  );

  return (
    <article
      className={`group relative isolate flex w-full overflow-hidden rounded-[14px] border border-[#e0e7ee] bg-white transition-shadow duration-300 hover:shadow-[0_16px_38px_-12px_rgba(13,34,51,0.28)] ${
        linha ? 'min-h-[196px]' : destaque ? 'flex-col sm:min-h-[330px] sm:flex-row lg:min-h-[440px]' : 'flex-col'
      }`}
    >
      <div className={`relative overflow-hidden bg-[#eef2f6] ${linha ? 'w-[42%] flex-none' : destaque ? 'aspect-[4/3] sm:aspect-auto sm:w-1/2 sm:flex-none lg:w-[59%]' : largo ? 'aspect-[16/9] lg:aspect-[21/9]' : 'aspect-[4/3]'}`}>
        <FotosImovel fotos={fotosDoCartao(imovel)} titulo={titulo} endereco={endereco} prioridade={prioridade} video={!!imovel.video_url} simples={vendido} semPontos={linha} />
        <div className={`pointer-events-none absolute z-[2] flex flex-wrap items-center gap-1.5 ${vendido ? 'left-3 top-3' : linha ? 'left-2.5 top-2.5 max-w-[calc(100%-64px)]' : 'left-3 top-3 max-w-[calc(100%-112px)]'}`}>
          {estado === 'reservado' || estado === 'vendido' ? (
            <StatusBadge status={estado} size={vendido ? 'sm' : 'md'} />
          ) : (
            <>
              {novidade(imovel) && <span className={`${ETIQUETA} bg-[#1f5d99] text-white`}>{t('lista.novidade')}</span>}
              {emConstrucao(imovel) && <span className={`${ETIQUETA} bg-white/95 text-[#0d2233]`}>{t('lista.emConstrucao')}</span>}
            </>
          )}
        </div>
        {!vendido && (
          <div className={`absolute z-[3] flex gap-2 ${linha ? 'right-2.5 top-2.5' : 'right-3 top-3'}`}>
            {!linha && (
              <button type="button" onClick={partilhar} aria-label={t('imovel.partilhar')} className={REDONDO}>
                {copiado ? <Check className="h-[18px] w-[18px] text-green-700" aria-hidden="true" /> : <Share2 className="h-[18px] w-[18px]" aria-hidden="true" />}
              </button>
            )}
            <button
              type="button"
              onClick={trocarFavorito}
              aria-pressed={favorito}
              aria-label={favorito ? t('lista.retirarFavorito') : t('imovel.favorito')}
              className={REDONDO}
            >
              <Heart className={`h-[18px] w-[18px] ${favorito ? 'fill-[#1f5d99] text-[#1f5d99]' : ''}`} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      <div className={`flex min-w-0 flex-1 flex-col ${vendido ? 'p-3.5 sm:p-4' : linha ? 'justify-center px-5 py-4' : destaque ? 'p-5 sm:justify-center sm:p-6 lg:px-10 lg:py-9 xl:px-12' : largo ? 'p-4 sm:p-5' : 'p-5'}`}>
        {largo ? (
          <>
            <div className="lg:flex lg:items-end lg:justify-between lg:gap-5">
              <div className="min-w-0">
                {local}
                {nome}
              </div>
              <p className="mt-2 text-[20px] font-bold leading-tight tabular-nums text-[#0d2233] lg:mt-0 lg:flex-none lg:text-[22px]">{valor}</p>
            </div>
            <div className="mt-auto pt-3.5">
              <div className="flex items-center justify-between gap-3 border-t border-[#e8eef3] pt-3.5">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  {listaMedidas}
                  {informacao && <p className="text-[13.5px] text-[#5b6b77]">{informacao}</p>}
                </div>
                <ArrowRight className="h-5 w-5 flex-none text-[#1f5d99] transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
              </div>
            </div>
          </>
        ) : (
          <>
            {local}
            {nome}
            {destaque && (
              <div className={`mt-3 lg:mt-4 ${maisTexto ? '' : 'hidden sm:block'}`}>
                <p className={`text-[14.5px] leading-[1.6] text-[#4b5b67] lg:text-[15.5px] lg:leading-[1.7] ${maisTexto ? 'sm:line-clamp-[9] lg:line-clamp-[10]' : 'line-clamp-3 lg:line-clamp-4'}`}>
                  {resumoDoImovel(tr(imovel, 'description'), maisTexto ? 420 : 0)}
                </p>
                {!maisTexto && (
                  <>
                    <div className="mt-4 lg:mt-6">{listaMedidas}</div>
                    {informacao && <p className="mt-2 text-[13.5px] text-[#5b6b77] lg:mt-2.5 lg:text-[15px]">{informacao}</p>}
                  </>
                )}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-[#e8eef3] pt-4 lg:mt-6 lg:pt-6">
                  <p className="text-[23px] font-bold leading-tight tabular-nums text-[#0d2233] lg:text-[28px] xl:text-[30px]">{valor}</p>
                  <span className="inline-flex h-11 flex-none items-center justify-center gap-2 rounded-[10px] bg-[#0d2233] px-4 text-[14.5px] font-semibold text-white transition-colors group-hover:bg-[#163a55] max-sm:w-full lg:h-12 lg:px-5 lg:text-[15px]" aria-hidden="true">
                    {t(empreendimento ? 'lista.verEmpreendimento' : 'lista.verImovel')}
                    <ArrowRight className="h-[18px] w-[18px] transition-transform duration-200 group-hover:translate-x-1" />
                  </span>
                </div>
              </div>
            )}

            {!maisTexto && (
              <div className={`flex flex-col ${destaque ? 'flex-1 sm:hidden' : linha ? '' : 'flex-1'}`}>
                <p
                  className={`font-bold tabular-nums text-[#0d2233] ${
                    vendido ? 'mt-1 text-[14.5px] font-semibold sm:text-[15px]' : linha ? 'mt-1.5 text-[19px] leading-tight' : 'mt-2 text-[21px] leading-tight'
                  }`}
                >
                  {valor}
                </p>
                {!vendido && informacao && <p className={`text-[#5b6b77] ${linha ? 'mt-1 text-[13px]' : 'mb-4 mt-1.5 text-[13.5px]'}`}>{informacao}</p>}
                {!vendido && (
                  <div className={`flex items-center justify-between gap-3 border-t border-[#e8eef3] ${linha ? 'mt-3 pt-3' : 'mt-auto pt-4'}`}>
                    {listaMedidas}
                    <ArrowRight className="h-5 w-5 flex-none text-[#1f5d99] transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </article>
  );
};

export default CartaoImovelLista;
