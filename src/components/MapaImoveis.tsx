import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import '../styles/MapaImoveis.css';
import { ArrowRight, X } from 'lucide-react';
import { formatarPreco } from '../lib/filtrosImoveis';
import { fotosDoCartao, ondeFica, precoDoImovel, type Imovel } from '../lib/imoveisLista';
import { imageUrl, onImageCdnError } from '../lib/imageUrl';
import { pontosDoMapa, porRegiao, type Ponto } from '../lib/mapaImoveis';
import { useTranslatedRow } from '../lib/translations';

/**
 * O mapa da listagem de imóveis (só é carregado quando a pessoa o abre). Cada imóvel é uma etiqueta com o preço; os que ficariam
 * uns em cima dos outros juntam-se numa («3 imóveis»), que ao carregar se aproxima até os separar. Carregar num preço mostra um
 * cartão pequeno, com a ligação para o imóvel.
 * Abre na região com mais imóveis; com imóveis em mais do que uma região, há um botão para cada.
 * Mapa: OpenStreetMap (com a atribuição obrigatória). Para mudar de fornecedor, basta trocar MOSAICOS.
 */
const MOSAICOS = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATRIBUICAO = '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>';
// o tamanho das etiquetas, em píxeis: as que se tocariam juntam-se numa só
const ALTURA = 40;
const larguraDe = (ps: Ponto[]) => (ps.length > 1 ? 96 : ps[0].imovel.type === 'empreendimento' ? 142 : 104);

type Props = {
  imoveis: Imovel[];
  /** o imóvel por onde passa o rato na lista */
  marcado?: string | null;
};

const MapaImoveis: React.FC<Props> = ({ imoveis, marcado = null }) => {
  const { t } = useTranslation();
  const tr = useTranslatedRow();
  const caixa = useRef<HTMLDivElement>(null);
  const mapa = useRef<L.Map | null>(null);
  const camada = useRef<L.LayerGroup | null>(null);
  const [zoom, setZoom] = useState(0);
  const [aberto, setAberto] = useState<string | null>(null);

  const { pontos, semSitio } = useMemo(() => pontosDoMapa(imoveis), [imoveis]);
  const regioes = useMemo(() => porRegiao(pontos), [pontos]);
  const [regiao, setRegiao] = useState('');
  const escolhido = pontos.find(p => p.id === aberto) || null;

  const parado = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const enquadrar = (ps: Ponto[], animar = true) => {
    const m = mapa.current;
    if (!m || !ps.length) return;
    const lado = m.getSize().x < 480 ? 44 : 70; // metade de uma etiqueta, para nenhuma ficar cortada
    m.fitBounds(L.latLngBounds(ps.map(p => [p.lat, p.lon] as [number, number])), {
      paddingTopLeft: [lado, 96], paddingBottomRight: [lado, 48], maxZoom: 14, animate: animar && !parado()
    });
  };

  // criar o mapa (uma vez)
  useEffect(() => {
    if (!caixa.current) return;
    const m = L.map(caixa.current, { zoomControl: false, attributionControl: false, minZoom: 5, maxZoom: 18, center: [41.25, -8.5], zoom: 9 });
    L.control.attribution({ prefix: false, position: 'bottomright' }).addAttribution(ATRIBUICAO).addTo(m);
    L.control.zoom({ position: 'topright', zoomInTitle: t('lista.mapa.aproximar'), zoomOutTitle: t('lista.mapa.afastar') }).addTo(m);
    L.tileLayer(MOSAICOS, { maxZoom: 19 }).addTo(m);
    camada.current = L.layerGroup().addTo(m);
    mapa.current = m;
    m.on('zoomend', () => setZoom(m.getZoom()));
    m.on('click', () => setAberto(null));
    setZoom(m.getZoom());
    // a caixa muda de tamanho (a janela, a barra de filtros): o mapa acompanha
    const medir = new ResizeObserver(() => m.invalidateSize({ animate: false }));
    medir.observe(caixa.current);
    return () => {
      medir.disconnect();
      m.remove();
      mapa.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // com outros imóveis (um filtro novo), o mapa enquadra a região com mais imóveis
  const chave = pontos.map(p => p.id).sort().join(',');
  const primeira = useRef(true);
  useEffect(() => {
    if (!regioes.length) return;
    setRegiao(regioes[0].regiao);
    enquadrar(regioes[0].pontos, !primeira.current);
    primeira.current = false;
  }, [chave]); // eslint-disable-line react-hooks/exhaustive-deps

  // as etiquetas, juntas quando ficariam umas em cima das outras com este zoom
  useEffect(() => {
    const m = mapa.current, c = camada.current;
    if (!m || !c) return;
    const grupos = pontos.map(p => ({ ps: [p], ...m.project([p.lat, p.lon], m.getZoom()) }));
    for (let i = 0; m.getZoom() < 17 && i < grupos.length; ) {
      const a = grupos[i];
      const k = grupos.findIndex(
        (b, j) => j > i && Math.abs(a.x - b.x) < (larguraDe(a.ps) + larguraDe(b.ps)) / 2 && Math.abs(a.y - b.y) < ALTURA
      );
      if (k < 0) { i++; continue; }
      const b = grupos[k];
      const [na, nb] = [a.ps.length, b.ps.length];
      grupos[i] = { ps: [...a.ps, ...b.ps], x: (a.x * na + b.x * nb) / (na + nb), y: (a.y * na + b.y * nb) / (na + nb) };
      grupos.splice(k, 1);
      i = 0; // o grupo novo pode tocar noutro que já tinha sido visto
    }
    c.clearLayers();
    for (const { ps } of grupos) {
      const meio: [number, number] = [ps.reduce((s, p) => s + p.lat, 0) / ps.length, ps.reduce((s, p) => s + p.lon, 0) / ps.length];
      const um = ps.length === 1 ? ps[0] : null;
      const etiqueta = document.createElement('span');
      if (um) {
        const preco = precoDoImovel(um.imovel);
        if (preco && um.imovel.type === 'empreendimento') {
          const desde = document.createElement('small');
          desde.textContent = t('lista.desde');
          etiqueta.append(desde);
        }
        etiqueta.append(preco ? formatarPreco(preco) : t('imovel.sobConsulta'));
      } else etiqueta.textContent = t('lista.imoveis', { n: ps.length });
      const ativo = ps.some(p => p.id === marcado || p.id === aberto);
      const marca = L.marker(meio, {
        icon: L.divIcon({ html: etiqueta, className: `mapa-pin${um ? '' : ' grupo'}${ativo ? ' ativo' : ''}`, iconSize: [0, 0] }),
        zIndexOffset: ativo ? 1000 : 0,
        riseOnHover: true
      }).addTo(c);
      const nome = ps.map(p => String(tr(p.imovel, 'title') || '')).join(', ');
      marca.getElement()?.setAttribute('aria-label', `${nome}: ${etiqueta.textContent}`);
      marca.on('click', () => {
        if (um) setAberto(um.id);
        else m.fitBounds(L.latLngBounds(ps.map(p => [p.lat, p.lon] as [number, number])), { padding: [90, 90], maxZoom: 17, animate: !parado() });
      });
    }
  }, [pontos, zoom, marcado, aberto, t, tr]);

  const naRegiao = (nome: string) => {
    const r = regioes.find(x => x.regiao === nome);
    if (!r) return;
    setAberto(null);
    setRegiao(nome);
    enquadrar(r.pontos);
  };

  const foto = escolhido && fotosDoCartao(escolhido.imovel)[0];
  const preco = escolhido ? precoDoImovel(escolhido.imovel) : 0;
  return (
    <div className="relative isolate h-full w-full overflow-hidden" role="region" aria-label={t('lista.mapa.nome')}>
      <div ref={caixa} className="mapa-imoveis h-full w-full" />

      {regioes.length > 1 && (
        <div className="absolute left-3 right-[64px] top-3 z-[500] flex flex-wrap gap-2">
          {regioes.map(r => (
            <button
              key={r.regiao}
              type="button"
              aria-pressed={regiao === r.regiao}
              onClick={() => naRegiao(r.regiao)}
              className={`inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[14px] font-semibold shadow-[0_4px_16px_-4px_rgba(13,34,51,0.35)] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1689cd] ${
                regiao === r.regiao ? 'bg-[#0d2233] text-white' : 'bg-white text-[#0d2233] hover:bg-[#eef4fa]'
              }`}
            >
              {t(`lista.mapa.regioes.${r.regiao}`)}
              <span className={`text-[13px] tabular-nums ${regiao === r.regiao ? 'text-white/70' : 'text-[#5b6b77]'}`}>{r.pontos.length}</span>
            </button>
          ))}
        </div>
      )}

      {pontos.length === 0 && (
        <p className="absolute inset-x-6 top-1/2 z-[500] -translate-y-1/2 rounded-[12px] bg-white px-5 py-4 text-center text-[15px] text-[#3f5261] shadow-lg">{t('lista.mapa.nenhum')}</p>
      )}

      {escolhido ? (
        <div className="absolute inset-x-3 bottom-3 z-[500] mx-auto max-w-[440px] sm:bottom-4">
          <div className="group relative flex overflow-hidden rounded-[14px] bg-white shadow-[0_18px_44px_-14px_rgba(13,34,51,0.55)]">
            <img
              src={foto ? imageUrl(foto, { width: 400 }) : '/placeholder.jpg'}
              alt=""
              onError={onImageCdnError}
              className="h-[124px] w-[136px] flex-none object-cover sm:w-[152px]"
            />
            <div className="flex min-w-0 flex-1 flex-col justify-center py-3 pl-4 pr-11">
              <p className="truncate text-[12.5px] text-[#5b6b77]">{ondeFica(escolhido.imovel)}</p>
              <Link
                to={`/imoveis/${escolhido.imovel.ref || escolhido.imovel.id}`}
                className="mt-0.5 line-clamp-2 text-[15px] font-bold leading-[1.3] text-[#0d2233] after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:rounded-[14px] focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-[#1689cd] group-hover:text-[#1f5d99]"
              >
                {String(tr(escolhido.imovel, 'title') || t('imovel.generico'))}
              </Link>
              <p className="mt-1 flex items-center justify-between gap-2 text-[16px] font-bold tabular-nums text-[#0d2233]">
                <span>
                  {preco > 0 && escolhido.imovel.type === 'empreendimento' && <span className="mr-1 text-[12.5px] font-medium text-[#5b6b77]">{t('lista.desde')}</span>}
                  {preco > 0 ? formatarPreco(preco) : t('imovel.sobConsulta')}
                </span>
                <ArrowRight className="h-5 w-5 flex-none text-[#1f5d99]" aria-hidden="true" />
              </p>
              {escolhido.centro && <p className="mt-1 text-[12px] leading-[1.35] text-[#5b6b77]">{t('lista.mapa.noCentro', { local: escolhido.centro })}</p>}
            </div>
            <button
              type="button"
              onClick={() => setAberto(null)}
              aria-label={t('lista.mapa.fecharCartao')}
              className="absolute right-1 top-1 z-[1] flex h-10 w-10 items-center justify-center rounded-full text-[#5b6b77] hover:text-[#0d2233] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#1689cd]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <p className="pointer-events-none absolute bottom-0 left-0 z-[500] max-w-[70%] rounded-tr-[8px] bg-white/85 px-2.5 py-1 text-[11.5px] leading-[1.4] text-[#4b5b67]">
          {t('lista.mapa.aproximada')}
          {semSitio > 0 && ` ${semSitio === 1 ? t('lista.mapa.foraUm') : t('lista.mapa.fora', { n: semSitio })}`}
        </p>
      )}
    </div>
  );
};

export default MapaImoveis;
