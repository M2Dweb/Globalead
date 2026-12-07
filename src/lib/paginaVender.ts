import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { supabase } from './supabase';
import ORIGEM from '../data/vender-padrao.json';

/**
 * Conteúdos da página /vender, editáveis no CRM (Site globalead.pt › Vender). Cada «Guardar e publicar» do CRM grava a
 * linha 'vender' da tabela site_paginas (`conteudo`, em português, com `_origem` = a versão do CRM).
 *
 * - O ponto de partida são as traduções (paginaVender, pedidoVenda, …) e src/data/vender-padrao.json.
 * - O que estiver publicado vai por cima. Em inglês: o texto que continua igual ao de partida mostra a tradução de partida;
 *   o texto mudado no CRM aparece em português até ser traduzido (`translations.en`, que a publicação do CRM não apaga).
 * - Sem a tabela, sem a linha ou sem ligação, a página mostra os conteúdos de origem: nunca fica vazia.
 * - A página espera pela resposta (no máximo ESPERA_MS) antes de aparecer: nunca se vê um texto antigo por um instante.
 *
 * O CRM usa a mesma forma (ferramentas/site/vender_editavel/crm_0712: ven_padrao.js e ven_comum.js, VEN_ESQUEMA).
 * Mudar um campo aqui = mudar lá também (os textos de partida de lá são iguais aos de origem daqui, em português).
 */
export type TemaVender = { id: string; icone: string; titulo: string; texto: string };
export type PessoaVender = { id: string; frase: string };
export type TestemunhoVender = { id: string; nome: string; foto: string; origem: string; excerto: string; texto: string };
export type DuvidaVender = { id: string; pergunta: string; resposta: string };

// Os textos do formulário e a tradução de onde vem cada um (os tipos de imóvel e a frase sobre os dados são os do formulário
// «Fale connosco» do site; os avisos são os do pedidoVenda.erros)
const CHAVES_FORMULARIO = {
  cartaoTitulo: 'pedidoVenda.cartaoTitulo', obrigatorios: 'pedidoVenda.obrigatorios', nome: 'pedidoVenda.nome',
  nomePlaceholder: 'pedidoVenda.nomePlaceholder', telefone: 'pedidoVenda.telefone', email: 'pedidoVenda.email',
  emailPlaceholder: 'pedidoVenda.emailPlaceholder', contactoAjuda: 'pedidoVenda.contactoAjuda', concelho: 'pedidoVenda.concelho',
  concelhoPlaceholder: 'pedidoVenda.concelhoPlaceholder', freguesia: 'pedidoVenda.freguesia', freguesiaPlaceholder: 'pedidoVenda.freguesiaPlaceholder',
  tipoImovel: 'pedidoVenda.tipoImovel', mensagem: 'pedidoVenda.mensagem', mensagemPlaceholder: 'pedidoVenda.mensagemPlaceholder',
  comprar: 'pedidoVenda.comprar', autorizaContacto: 'pedidoVenda.autorizaContacto', newsletter: 'pedidoVenda.newsletter',
  enviar: 'pedidoVenda.enviar', depoisEnvio: 'pedidoVenda.depoisEnvio', sucessoTitulo: 'pedidoVenda.sucessoTitulo', sucesso: 'pedidoVenda.sucesso',
  tipoApartamento: 'formulario.apartamento', tipoMoradia: 'formulario.moradia', tipoTerreno: 'formulario.terreno',
  tipoPredio: 'formulario.predio', tipoOutros: 'imoveis.contacto.outro', rgpd: 'formulario.rgpdProtecao',
  privacidade: 'pedidoVenda.privacidade', aEnviar: 'pedidoVenda.aEnviar', outroPedido: 'pedidoVenda.outroPedido', erroEnvio: 'pedidoVenda.erroEnvio',
  erroNome: 'pedidoVenda.erros.nome', erroContacto: 'pedidoVenda.erros.contacto', erroTelefone: 'pedidoVenda.erros.telefone',
  erroEmail: 'pedidoVenda.erros.email', erroConcelho: 'pedidoVenda.erros.concelho', erroTipo: 'pedidoVenda.erros.tipo',
  erroAutoriza: 'pedidoVenda.erros.autoriza'
} as const;
export type CampoFormulario = keyof typeof CHAVES_FORMULARIO;
export const CAMPOS_FORMULARIO = Object.keys(CHAVES_FORMULARIO) as CampoFormulario[];
export const chaveFormulario = (c: CampoFormulario) => CHAVES_FORMULARIO[c];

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
    titulo: string; texto: string; prefere: string; telefone: string; whatsapp: string; whatsappTexto: string; custoChamada: string;
    escritorio: string; morada: string; direcoes: string; direcoesUrl: string;
  };
  formulario: Record<CampoFormulario, string>;
  partilha: { titulo: string; descricao: string; imagem: string };
};

const IDS_TEMAS = ['analise', 'apresentacao', 'divulgacao', 'acompanhamento'];
// o ícone de cada tema (os nomes do lucide-react, os mesmos da lista de ícones do editor do CRM)
const ICONES_TEMAS = ['bar-chart-3', 'camera', 'share-2', 'handshake'];

/** Os conteúdos de origem (traduções + vender-padrao.json), no idioma do t(). */
export function conteudoDeOrigem(t: TFunction): ConteudoVender {
  const lista = <T,>(chave: string) => {
    const v = t(chave, { returnObjects: true }) as unknown;
    return (Array.isArray(v) ? v : []) as T[];
  };
  const temas = lista<{ titulo: string; texto: string }>('paginaVender.como.temas');
  const duvidas = lista<{ pergunta: string; resposta: string }>('paginaVender.duvidas.itens');
  const formulario = Object.fromEntries(CAMPOS_FORMULARIO.map(c => [c, t(CHAVES_FORMULARIO[c])])) as Record<CampoFormulario, string>;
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
      temas: temas.map((x, i) => ({ id: IDS_TEMAS[i] || `tema${i + 1}`, icone: ICONES_TEMAS[i] || ICONES_TEMAS[0], titulo: x.titulo, texto: x.texto }))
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
      telefone: ORIGEM.final.telefone, whatsapp: ORIGEM.final.whatsapp, whatsappTexto: 'WhatsApp', custoChamada: t('paginaVender.final.custoChamada'),
      escritorio: t('paginaVender.final.escritorio'), morada: ORIGEM.final.morada, direcoes: t('paginaVender.final.direcoes'),
      direcoesUrl: ORIGEM.final.direcoesUrl
    },
    formulario,
    partilha: { titulo: t('seo.vender.title'), descricao: t('seo.vender.description'), imagem: ORIGEM.partilha.imagem }
  };
}

type Obj = Record<string, unknown>;
const ehObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);
// a forma vazia de um item de uma lista (os textos vazios): um item novo (sem igual na origem) completa-se com ela, para ter
// sempre todos os campos e do tipo certo
const molde = (v: unknown): unknown =>
  Array.isArray(v) ? [] : ehObj(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, molde(x)])) : typeof v === 'string' ? '' : v;

/**
 * O que foi publicado por cima da origem. Objetos: campo a campo. Listas: a publicada manda (ordem e itens); cada item com o
 * mesmo id completa-se com o de origem e um item novo com a forma vazia dos itens de origem. Valores de outro tipo são ignorados.
 */
export function fundir<T>(base: T, sobre: unknown): T {
  if (sobre === undefined || sobre === null) return base;
  if (Array.isArray(base)) {
    if (!Array.isArray(sobre)) return base;
    if (!base.length) return sobre as T;
    const forma = molde(base[0]);
    return sobre.flatMap(item => {
      if (!ehObj(forma)) return typeof item === typeof forma ? [item] : [];
      if (!ehObj(item)) return [];
      const orig = typeof item.id === 'string' ? (base as unknown[]).find(b => ehObj(b) && b.id === item.id) : undefined;
      return [fundir(orig ?? forma, item)];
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
 * Noutro idioma: o que foi publicado (em português) com a tradução de partida onde o texto continua igual ao de partida em
 * português; o que foi mudado no CRM fica como foi publicado. Listas: cada item pelo id; um item novo fica como foi publicado.
 */
export function emLingua<T>(publicado: T, origemPt: unknown, origemLingua: unknown): T {
  if (Array.isArray(publicado)) {
    if (!Array.isArray(origemPt) || !Array.isArray(origemLingua)) return publicado;
    if (!publicado.some(ehObj)) return (JSON.stringify(publicado) === JSON.stringify(origemPt) ? origemLingua : publicado) as T;
    return publicado.map(item => {
      if (!ehObj(item) || typeof item.id !== 'string') return item;
      const p = origemPt.find(b => ehObj(b) && b.id === item.id), l = origemLingua.find(b => ehObj(b) && b.id === item.id);
      return p && l ? emLingua(item, p, l) : item;
    }) as T;
  }
  if (ehObj(publicado)) {
    if (!ehObj(origemPt) || !ehObj(origemLingua)) return publicado;
    const out: Obj = { ...publicado };
    for (const k of Object.keys(publicado)) out[k] = emLingua(publicado[k], origemPt[k], origemLingua[k]);
    return out as T;
  }
  return (publicado === origemPt && typeof origemLingua === typeof publicado ? origemLingua : publicado) as T;
}

/**
 * Os textos em inglês por cima: só os textos preenchidos contam; as listas ficam com a ordem e os itens do português
 * (o inglês de cada item encontra-se pelo id). O que não estiver traduzido fica como estava.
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
 * A versão dos textos (a prova das autorizações do formulário, no CRM): a versão do CRM que está publicada (onde estão os
 * textos exatos dessa versão); publicado sem ela, a data e hora da publicação; sem nada publicado, a dos textos de origem.
 */
export function versaoDosTextos(linha: Linha | null): string {
  const origem = ehObj(linha?.conteudo) ? (linha!.conteudo as Obj)._origem : undefined;
  const n = ehObj(origem) ? Number(origem.versao) : 0;
  if (Number.isInteger(n) && n > 0) return `vender-v${n}`;
  return linha?.updated_at ? `vender-${String(linha.updated_at).slice(0, 19)}` : 'vender-2026-11-27';
}

/** Os conteúdos da página no idioma atual: os de origem com o que estiver publicado pelo CRM por cima. */
const ESPERA_MS = 3000;
export function useConteudoVender(): { c: ConteudoVender; versao: string; pronto: boolean } {
  const { t, i18n } = useTranslation();
  const [linha, setLinha] = useState<Linha | null>(null);
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    let ativo = true;
    const limite = window.setTimeout(() => ativo && setPronto(true), ESPERA_MS);
    supabase
      .from('site_paginas')
      .select('conteudo, translations, updated_at')
      .eq('id', 'vender')
      .then(
        ({ data, error }) => {
          if (!ativo) return;
          // Sem a tabela (migração por correr) ou sem ligação: ficam os conteúdos de origem
          if (!error) setLinha(((data || [])[0] as Linha) || null);
          setPronto(true);
        },
        () => ativo && setPronto(true)
      );
    return () => {
      ativo = false;
      window.clearTimeout(limite);
    };
  }, []);

  const lingua = (i18n.language || 'pt').slice(0, 2);
  const c = useMemo(() => {
    const origemPt = conteudoDeOrigem(lingua === 'pt' ? t : i18n.getFixedT('pt'));
    const pt = fundir(origemPt, linha?.conteudo);
    if (lingua === 'pt') return pt;
    return traduzir(emLingua(pt, origemPt, conteudoDeOrigem(t)), linha?.translations?.[lingua]);
  }, [t, i18n, lingua, linha]);
  return { c, versao: versaoDosTextos(linha), pronto };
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
