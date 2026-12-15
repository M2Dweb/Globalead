import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { supabase } from '../lib/supabase';

/**
 * Faixa «Está a pensar vender o seu imóvel?» da página /imoveis (documento «Alterações website», ponto I-02, 08/12).
 *
 * Compacta (mais ou menos a altura da faixa da newsletter). Desde 15/12 (pedido do Carlos) fica por baixo de «Empreendimentos em
 * destaque» e por cima de «Simplificamos a venda do seu imóvel» (ImoveisPage); antes estava a meio de «Imóveis em destaque».
 * Uma fotografia imobiliária por trás, toda coberta por um gradiente azul-escuro, para
 * se ver só como textura; o título e o texto à esquerda e o botão «Quero vender o meu imóvel» à direita (no telemóvel, uns por
 * baixo dos outros). O botão abre a /vender na mesma janela.
 *
 * A fotografia pode ser trocada no CRM: linha 'imoveis' da tabela site_paginas, em conteudo.faixaVender.foto (o endereço da
 * imagem). Sem essa linha, fica a fotografia de origem. A fotografia é só decoração: não tem texto alternativo.
 */
const FOTO_ORIGEM = '/fotos/estudo-mercado.webp';
const GRADIENTE =
  'linear-gradient(100deg, rgba(13,34,51,0.97) 0%, rgba(13,34,51,0.93) 45%, rgba(13,34,51,0.85) 100%)';

// a fotografia publicada no CRM (lida uma vez por visita; enquanto não chega, ou se falhar, fica a de origem)
let fotoPublicada: Promise<string | null> | null = null;
function lerFotoDoCrm(): Promise<string | null> {
  if (!fotoPublicada) {
    fotoPublicada = Promise.resolve(
      supabase.from('site_paginas').select('conteudo').eq('id', 'imoveis').maybeSingle()
    ).then(({ data, error }) => {
      if (error || !data) return null;
      const foto = (data.conteudo as { faixaVender?: { foto?: unknown } } | null)?.faixaVender?.foto;
      return typeof foto === 'string' && /^(https:\/\/|\/)/.test(foto.trim()) ? foto.trim() : null;
    }, () => null);
  }
  return fotoPublicada;
}

const FaixaVenderImoveis: React.FC<{ idTitulo: string }> = ({ idTitulo }) => {
  const { t } = useTranslation();
  const [foto, setFoto] = useState(FOTO_ORIGEM);

  useEffect(() => {
    let ativo = true;
    lerFotoDoCrm().then(f => { if (ativo && f) setFoto(f); });
    return () => { ativo = false; };
  }, []);

  return (
    <section
      aria-labelledby={idTitulo}
      className="relative isolate overflow-hidden rounded-2xl bg-[#0d2233] text-white"
      data-faixa-vender
    >
      <img
        src={foto}
        alt=""
        loading="lazy"
        decoding="async"
        onError={() => setFoto(FOTO_ORIGEM)}
        className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
      />
      <span aria-hidden="true" className="absolute inset-0 -z-10" style={{ backgroundImage: GRADIENTE }} />
      <div className="flex flex-col items-start gap-5 px-6 py-8 sm:px-10 md:flex-row md:items-center md:justify-between md:gap-8 md:py-9 lg:px-12">
        <div className="max-w-2xl">
          <h2 id={idTitulo} className="text-xl font-bold leading-tight md:text-2xl">
            {t('imoveis.faixaVender.titulo')}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-gray-300 md:text-[15px]">{t('imoveis.faixaVender.texto')}</p>
        </div>
        <Link
          to="/vender"
          className="inline-flex h-12 shrink-0 items-center justify-center rounded bg-white px-6 text-xs font-semibold uppercase tracking-[0.15em] text-[#0d2233] transition-colors hover:bg-[#79b2e9] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          {t('imoveis.faixaVender.botao')}
        </Link>
      </div>
    </section>
  );
};

export default FaixaVenderImoveis;
