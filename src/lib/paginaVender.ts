import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { supabase } from './supabase';
import ORIGEM from '../data/vender-padrao.json';

/**
 * Conteúdos da página /vender, editáveis no painel do site (separador «Página Vender», tabela site_paginas, linha 'vender').
 *
 * - O ponto de partida são as traduções (paginaVender, pedidoVenda) e src/data/vender-padrao.json.
 * - O que estiver gravado no painel vai por cima (`conteudo`, em português; `translations.en`, os textos em inglês).
 * - Sem a tabela, sem a linha ou sem ligação, a página mostra os conteúdos de origem: nunca fica vazia.
 *
 * O painel usa a mesma forma (painel-site/src/painel/paginaVender.ts). Mudar um campo aqui = mudar lá também.
 */
export type TemaVender = { id: string; titulo: string; texto: string };
export type PessoaVender = { id: string; frase: string };
export type TestemunhoVender = { id: string; nome: string; foto: string; origem: string; excerto: string; texto: string };
export type DuvidaVender = { id: string; pergunta: string; resposta: string };

export const CAMPOS_FORMULARIO = [
  'cartaoTitulo', 'obrigatorios', 'nome', 'nomePlaceholder', 'telefone', 'email', 'emailPlaceholder', 'contactoAjuda',
  'concelho', 'concelhoPlaceholder', 'freguesia', 'freguesiaPlaceholder', 'tipoImovel', 'mensagem', 'mensagemPlaceholder',
  'comprar', 'autorizaContacto', 'newsletter', 'enviar', 'depoisEnvio', 'sucessoTitulo', 'sucesso'
] as const;
export type CampoFormulario = (typeof CAMPOS_FORMULARIO)[number];

export type ConteudoVender = {
  abertura: { etiqueta: string; titulo: string; texto: string; botao: string; foto: string; fotoAlt: string; legenda: string };
  equipa: { titulo: string; apoio: string; pessoas: PessoaVender[] };
  como: { titulo: string; temas: TemaVender[]; incluido: string };
  videos: { etiqueta: string; titulo: string; intro: string; refs: string[] };
  testemunhos: {
    titulo: string; googleNota: string; googleTexto: string; googleLigacaoTexto: string; googleLigacao: string;
    lerTudo: string; lerMenos: string; itens: TestemunhoVender[];
  };
  duvidas: { titulo: string; itens: DuvidaVender[] };
  final: {
    titulo: string; texto: string; prefere: string; telefone: string; whatsapp: string; custoChamada: string;
    escritorio: string; morada: string; direcoes: string; direcoesUrl: string;
  };
  formulario: Record<CampoFormulario, string>;
  partilha: { titulo: string; descricao: string; imagem: string };
};

const IDS_TEMAS = ['analise', 'apresentacao', 'divulgacao', 'acompanhamento'];

/** Os conteúdos de origem (traduções + vender-padrao.json), no idioma do t(). */
export function conteudoDeOrigem(t: TFunction): ConteudoVender {
  const lista = <T,>(chave: string) => {
    const v = t(chave, { returnObjects: true }) as unknown;
    return (Array.isArray(v) ? v : []) as T[];
  };
  const temas = lista<{ titulo: string; texto: string }>('paginaVender.como.temas');
  const duvidas = lista<{ pergunta: string; resposta: string }>('paginaVender.duvidas.itens');
  const formulario = Object.fromEntries(CAMPOS_FORMULARIO.map(c => [c, t(`pedidoVenda.${c}`)])) as Record<CampoFormulario, string>;
  return {
    abertura: {
      etiqueta: t('paginaVender.abertura.etiqueta'), titulo: t('paginaVender.abertura.titulo'), texto: t('paginaVender.abertura.texto'),
      botao: t('paginaVender.abertura.botao'), foto: '', fotoAlt: '', legenda: ''
    },
    equipa: {
      titulo: t('paginaVender.equipa.titulo'), apoio: t('paginaVender.equipa.apoio'),
      pessoas: ORIGEM.equipa.pessoas.map(p => ({ id: p.id, frase: t(`paginaVender.equipa.${p.chave}`) }))
    },
    como: {
      titulo: t('paginaVender.como.titulo'), incluido: t('paginaVender.como.incluido'),
      temas: temas.map((x, i) => ({ id: IDS_TEMAS[i] || `tema${i + 1}`, titulo: x.titulo, texto: x.texto }))
    },
    videos: { etiqueta: t('imoveis.videos.etiqueta'), titulo: t('imoveis.videos.titulo'), intro: t('paginaVender.videos.intro'), refs: [...ORIGEM.videos.refs] },
    testemunhos: {
      titulo: t('paginaVender.testemunhos.titulo'), googleNota: ORIGEM.testemunhos.googleNota, googleTexto: t('paginaVender.testemunhos.google'),
      googleLigacaoTexto: t('paginaVender.testemunhos.googleLigacao'), googleLigacao: ORIGEM.testemunhos.googleLigacao,
      lerTudo: t('paginaVender.testemunhos.lerTudo'), lerMenos: t('paginaVender.testemunhos.lerMenos'),
      itens: ORIGEM.testemunhos.itens.map(x => ({
        id: x.id, nome: x.nome, foto: x.foto, origem: t('paginaVender.testemunhos.origem', { plataforma: x.plataforma }),
        excerto: t(`paginaVender.testemunhos.${x.excerto}`), texto: t(`testemunhos.${x.chave}`)
      }))
    },
    duvidas: {
      titulo: t('paginaVender.duvidas.titulo'),
      itens: duvidas.map((x, i) => ({ id: `duvida${i + 1}`, pergunta: x.pergunta, resposta: x.resposta }))
    },
    final: {
      titulo: t('paginaVender.final.titulo'), texto: t('paginaVender.final.texto'), prefere: t('paginaVender.final.prefere'),
      telefone: ORIGEM.final.telefone, whatsapp: ORIGEM.final.whatsapp, custoChamada: t('paginaVender.final.custoChamada'),
      escritorio: t('paginaVender.final.escritorio'), morada: ORIGEM.final.morada, direcoes: t('paginaVender.final.direcoes'),
      direcoesUrl: ORIGEM.final.direcoesUrl
    },
    formulario,
    partilha: { titulo: t('seo.vender.title'), descricao: t('seo.vender.description'), imagem: ORIGEM.partilha.imagem }
  };
}

type Obj = Record<string, unknown>;
const ehObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);

/**
 * O que foi gravado por cima da origem. Objetos: campo a campo. Listas: a gravada manda (ordem e itens), e cada item
 * com o mesmo id completa-se com o de origem (campos que só existam no código). Valores de outro tipo são ignorados.
 */
export function fundir<T>(base: T, sobre: unknown): T {
  if (sobre === undefined || sobre === null) return base;
  if (Array.isArray(base)) {
    if (!Array.isArray(sobre)) return base;
    return sobre.map(item => {
      if (ehObj(item) && typeof item.id === 'string') {
        const orig = (base as unknown[]).find(b => ehObj(b) && b.id === item.id);
        return orig ? fundir(orig, item) : item;
      }
      return item;
    }) as T;
  }
  if (ehObj(base)) {
    if (!ehObj(sobre)) return base;
    const out: Obj = { ...base };
    for (const [k, v] of Object.entries(sobre)) out[k] = k in base ? fundir((base as Obj)[k], v) : v;
    return out as T;
  }
  return (typeof sobre === typeof base ? sobre : base) as T;
}

/**
 * Os textos em inglês por cima do português: só os textos preenchidos contam; as listas ficam com a ordem e os itens
 * do português (o inglês de cada item encontra-se pelo id). O que não estiver traduzido aparece em português.
 */
export function traduzir<T>(pt: T, en: unknown): T {
  if (en === undefined || en === null) return pt;
  if (Array.isArray(pt)) {
    if (!Array.isArray(en)) return pt;
    return (pt as unknown[]).map(item => {
      if (ehObj(item) && typeof item.id === 'string') {
        const tr = (en as unknown[]).find(e => ehObj(e) && e.id === item.id);
        return tr ? traduzir(item, tr) : item;
      }
      return item;
    }) as T;
  }
  if (ehObj(pt)) {
    if (!ehObj(en)) return pt;
    const out: Obj = { ...pt };
    for (const k of Object.keys(pt)) if (k in en) out[k] = traduzir((pt as Obj)[k], (en as Obj)[k]);
    return out as T;
  }
  return (typeof pt === 'string' && typeof en === 'string' && en.trim() ? en : pt) as T;
}

type Linha = { conteudo?: unknown; translations?: Record<string, unknown> | null; updated_at?: string | null };

/**
 * Pré-visualização (botão «Pré-visualizar» do painel): o painel abre esta página com ?previsualizar=1 e, quando a página
 * pede, manda o que está no editor (postMessage). Só se aceita conteúdo vindo do endereço do painel; nada é gravado e o
 * formulário não envia. Aberta de outra forma (sem o painel), a página mostra a versão publicada, como sempre.
 */
const ORIGEM_PAINEL = ((import.meta.env.VITE_PAINEL_ORIGEM as string | undefined) || 'https://crm.globalead.pt').replace(/\/+$/, '');
const pedePrevisualizacao = () =>
  typeof window !== 'undefined' && !!window.opener && new URLSearchParams(window.location.search).has('previsualizar');

/** Os conteúdos da página no idioma atual: os de origem com o que estiver publicado no painel por cima. */
export function useConteudoVender(): { c: ConteudoVender; versao: string; previsualizacao: boolean } {
  const { t, i18n } = useTranslation();
  const [linha, setLinha] = useState<Linha | null>(null);
  const [previa, setPrevia] = useState<Linha | null>(null);

  useEffect(() => {
    let ativo = true;
    supabase
      .from('site_paginas')
      .select('conteudo, translations, updated_at')
      .eq('id', 'vender')
      .then(({ data, error }) => {
        if (!ativo) return;
        // Sem a tabela (migração por correr) ou sem ligação: ficam os conteúdos de origem
        if (error) return;
        setLinha(((data || [])[0] as Linha) || null);
      });
    return () => { ativo = false; };
  }, []);

  useEffect(() => {
    if (!pedePrevisualizacao()) return;
    const receber = (e: MessageEvent) => {
      if (e.origin !== ORIGEM_PAINEL) return;
      const d = e.data as { tipo?: string; pagina?: string; conteudo?: unknown; translations?: Record<string, unknown> } | null;
      if (!d || d.tipo !== 'globalead-previsualizar' || d.pagina !== 'vender') return;
      setPrevia({ conteudo: d.conteudo, translations: d.translations || {}, updated_at: null });
    };
    window.addEventListener('message', receber);
    // Pede o conteúdo ao painel que abriu esta janela (se quem a abriu não for o painel, a mensagem não chega a ninguém)
    window.opener.postMessage({ tipo: 'globalead-previsualizar-pronto', pagina: 'vender' }, ORIGEM_PAINEL);
    return () => window.removeEventListener('message', receber);
  }, []);

  const fonte = previa || linha;
  const lingua = (i18n.language || 'pt').slice(0, 2);
  const pt = fundir(conteudoDeOrigem(t), fonte?.conteudo);
  const c = lingua === 'pt' ? pt : traduzir(pt, fonte?.translations?.[lingua]);
  // a versão dos textos do formulário (prova das autorizações no CRM): a data e hora da publicação no painel, a mesma das
  // «Versões publicadas» (onde está o texto exato dessa versão); sem nada publicado, a dos textos de origem
  const versao = linha?.updated_at ? `vender-${String(linha.updated_at).slice(0, 19)}` : 'vender-2026-11-27';
  return { c, versao, previsualizacao: !!previa };
}

/** «910 647 620» → «tel:+351910647620»; «351910647620» → «https://wa.me/351910647620». */
export const ligacaoTelefone = (numero: string) => {
  const d = numero.replace(/\D/g, '');
  return `tel:+${d.length === 9 ? `351${d}` : d}`;
};
export const ligacaoWhatsapp = (numero: string) => {
  const d = numero.replace(/\D/g, '');
  return `https://wa.me/${d.length === 9 ? `351${d}` : d}`;
};
