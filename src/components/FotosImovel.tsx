import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Camera, ChevronLeft, ChevronRight, Play } from 'lucide-react';
import { imageUrl, onImageCdnError } from '../lib/imageUrl';

/**
 * As fotografias de um cartão da listagem: no telemóvel passam-se com o dedo; no computador, com as setas, que aparecem ao passar
 * o rato. Percorrem-se as primeiras seis (as restantes veem-se na página do imóvel; o número total está no canto) e cada uma só é
 * pedida quando a pessoa lá está a chegar. Carregar numa fotografia abre o imóvel.
 */
type Props = {
  fotos: string[];
  titulo: string;
  endereco: string;
  /** as fotografias do primeiro ecrã carregam logo */
  prioridade?: boolean;
  video?: boolean;
  /** sem o número de fotografias nem os pontos (cartões pequenos) */
  simples?: boolean;
  /** sem os pontos (fotografias pequenas, ao lado do mapa) */
  semPontos?: boolean;
};

const SETA =
  'absolute top-1/2 z-[3] hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-[#0d2233] ' +
  'shadow-[0_2px_10px_rgba(13,34,51,0.22)] transition-opacity duration-200 focus-visible:opacity-100 focus-visible:outline ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white [@media(hover:hover)]:flex [@media(hover:hover)]:opacity-0 ' +
  '[@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:focus-visible:opacity-100';
const NOTA = 'flex items-center gap-1.5 rounded-[5px] bg-[#0d2233]/70 px-2 py-1 text-[12px] font-medium leading-none tabular-nums text-white';

const FotosImovel: React.FC<Props> = ({ fotos, titulo, endereco, prioridade = false, video = false, simples = false, semPontos = false }) => {
  const { t } = useTranslation();
  const tira = useRef<HTMLDivElement>(null);
  const [indice, setIndice] = useState(0);
  const [pedidas, setPedidas] = useState<number[]>([0]);
  const visiveis = fotos.slice(0, simples ? 1 : 6);
  const n = visiveis.length;

  const pedir = (...quais: number[]) =>
    setPedidas(a => (quais.every(q => a.includes(q)) ? a : [...new Set([...a, ...quais])]));
  const aoDeslizar = () => {
    const e = tira.current;
    if (!e || !e.clientWidth) return;
    const i = Math.min(n - 1, Math.max(0, Math.round(e.scrollLeft / e.clientWidth)));
    setIndice(i);
    pedir(i, Math.min(n - 1, i + 1));
  };
  const passar = (passo: number) => {
    const e = tira.current;
    if (!e) return;
    const alvo = (indice + passo + n) % n;
    pedir(alvo);
    // da última para a primeira (e ao contrário) muda logo, sem passar por todas
    const suave = Math.abs(alvo - indice) === 1 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    e.scrollTo({ left: alvo * e.clientWidth, behavior: suave ? 'smooth' : 'auto' });
  };
  const preparar = () => n > 1 && pedir(1);

  return (
    <div className="absolute inset-0" onPointerEnter={preparar} onTouchStart={preparar}>
      {/* a ligação para o imóvel está no nome; esta repete-a, para se poder carregar na fotografia sem impedir o dedo de a passar */}
      <Link to={endereco} tabIndex={-1} aria-hidden="true" className="absolute inset-0 z-[1] block">
        <div
          ref={tira}
          onScroll={aoDeslizar}
          className="flex h-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {(n ? visiveis : ['']).map((f, i) => (
            <span key={`${i}-${f}`} className="block h-full w-full flex-none snap-center overflow-hidden">
              {pedidas.includes(i) && (
                <img
                  src={f ? imageUrl(f, { width: 900 }) : '/placeholder.jpg'}
                  alt={i ? '' : titulo}
                  loading={prioridade || i ? 'eager' : 'lazy'}
                  decoding="async"
                  onError={onImageCdnError}
                  className="h-full w-full scale-[1.018] object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.045]"
                />
              )}
            </span>
          ))}
        </div>
      </Link>
      {!simples && n > 1 && (
        <>
          <button type="button" onClick={() => passar(-1)} aria-label={t('imovel.fotoAnterior')} className={`${SETA} left-3`}>
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => passar(1)} aria-label={t('imovel.fotoSeguinte')} className={`${SETA} right-3`}>
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
          <span aria-hidden="true" className={`pointer-events-none absolute bottom-[18px] left-1/2 z-[2] -translate-x-1/2 gap-1.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)] ${semPontos ? 'hidden' : 'flex'}`}>
            {visiveis.map((f, i) => (
              <span key={`${i}-${f}`} className={`h-1.5 rounded-full transition-all ${i === indice ? 'w-4 bg-white' : 'w-1.5 bg-white/65'}`} />
            ))}
          </span>
        </>
      )}
      {!simples && (
        <div className="pointer-events-none absolute inset-x-3 bottom-3 z-[2] flex items-end justify-between">
          {video ? <span className={NOTA}><Play className="h-3 w-3 fill-white" aria-hidden="true" />{t('lista.video')}</span> : <span />}
          {fotos.length > 1 && (
            <span className={NOTA}>
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              {fotos.length}
              <span className="sr-only"> {t('lista.fotografias')}</span>
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default FotosImovel;
