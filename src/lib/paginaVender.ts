import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { supabase } from './supabase';
import { dadosIniciais } from './dadosIniciais';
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
 *   28/12: quem entra diretamente na página (ou na inicial) já recebe a versão publicada no HTML (server/pagina.ts) e não
 *   espera por nada.
 *
 * O CRM usa a mesma forma (ferramentas/site/vender_editavel/crm_0712: ven_padrao.js e ven_comum.js, VEN_ESQUEMA).
 * Mudar um campo aqui = mudar lá também (os textos de partida de lá são iguais aos de origem daqui, em português).
 */
export type TemaVender = { id: string; icone: string; titulo: string; texto: string };
// O ponto focal de uma fotografia (em %, de 0 a 100): a parte que fica sempre à vista quando a página a recorta (como na
// página Recrutamento). 07/12: um para o computador e outro para o telemóvel, na fotografia do topo.
export type Foco = { x: number; y: number };
// 07/12 (novo design): cada pessoa pode ter uma fotografia só desta página (vazia = a da Equipa) e o texto alternativo dela
export type PessoaVender = { id: string; frase: string; foto: string; fotoAlt: string };
// 07/12 (noite): cada testemunho tem também a localização (ou identificação) e a ligação para o testemunho completo (a
// origem passa a ligação); um testemunho sem texto ou sem nome não aparece (até ser completado no CRM). 11/12: a data (opcional,
// escrita no CRM como aparece no cartão, por exemplo «12 de março de 2024»; vazia = não aparece)
export type TestemunhoVender = {
  id: string; nome: string; local: string; foto: string; origem: string; data: string; ligacao: string; excerto: string; texto: string;
};
// 07/12 (noite): a galeria de fotografias reais do Carlos com proprietários (dentro dos testemunhos). Só aparece uma fotografia
// com a autorização das pessoas identificáveis confirmada no CRM («autorizada»); sem nenhuma, a galeria não aparece.
export type FotoGaleriaVender = { id: string; foto: string; alt: string; legenda: string; focoPc: Foco; focoTm: Foco; autorizada: boolean };
// 07/12 (noite): os dois formulários (o intermédio, depois de «Como ajudamos», e o final): título, texto, a fotografia de fundo
// opcional (com o gradiente azul por cima e um ponto focal para cada aparelho) e a origem que fica no pedido, no CRM
export const ORIGEM_INTERMEDIO = 'Formulário intermédio';
export const ORIGEM_FINAL = 'Formulário final';
// 12/12 (ponto H-03 do documento de 08/12): o mesmo formulário intermédio na página inicial, com a sua origem no CRM
export const ORIGEM_INICIO = 'Homepage — Estudo de mercado';
export type DuvidaVender = { id: string; pergunta: string; resposta: string };
export type PassoVender = { id: string; icone: string; titulo: string; texto: string };

// Os textos do formulário e a tradução de onde vem cada um (os tipos de imóvel e a frase sobre os dados são os do formulário
// «Fale connosco» do site; os avisos são os do pedidoVenda.erros). 12/12 (pedidos do Carlos): autorizaComputador é a única caixa do
// formulário final no computador; erroSemTelefone e erroSemEmail, porque os dois contactos passaram a ser obrigatórios.
// contactoAjuda, depoisEnvio e erroContacto já não aparecem na página (ficam guardados nas versões do CRM).
const CHAVES_FORMULARIO = {
  cartaoTitulo: 'pedidoVenda.cartaoTitulo', obrigatorios: 'pedidoVenda.obrigatorios', nome: 'pedidoVenda.nome',
  nomePlaceholder: 'pedidoVenda.nomePlaceholder', telefone: 'pedidoVenda.telefone', email: 'pedidoVenda.email',
  emailPlaceholder: 'pedidoVenda.emailPlaceholder', contactoAjuda: 'pedidoVenda.contactoAjuda', concelho: 'pedidoVenda.concelho',
  concelhoPlaceholder: 'pedidoVenda.concelhoPlaceholder', freguesia: 'pedidoVenda.freguesia', freguesiaPlaceholder: 'pedidoVenda.freguesiaPlaceholder',
  tipoImovel: 'pedidoVenda.tipoImovel', mensagem: 'pedidoVenda.mensagem', mensagemPlaceholder: 'pedidoVenda.mensagemPlaceholder',
  comprar: 'pedidoVenda.comprar', autorizaContacto: 'pedidoVenda.autorizaContacto', autorizaComputador: 'pedidoVenda.autorizaComputador',
  newsletter: 'pedidoVenda.newsletter',
  enviar: 'pedidoVenda.enviar', depoisEnvio: 'pedidoVenda.depoisEnvio', sucessoTitulo: 'pedidoVenda.sucessoTitulo', sucesso: 'pedidoVenda.sucesso',
  tipoApartamento: 'formulario.apartamento', tipoMoradia: 'formulario.moradia', tipoTerreno: 'formulario.terreno',
  tipoPredio: 'formulario.predio', tipoOutros: 'imoveis.contacto.outro', rgpd: 'formulario.rgpdProtecao',
  privacidade: 'pedidoVenda.privacidade', aEnviar: 'pedidoVenda.aEnviar', outroPedido: 'pedidoVenda.outroPedido', erroEnvio: 'pedidoVenda.erroEnvio',
  erroNome: 'pedidoVenda.erros.nome', erroContacto: 'pedidoVenda.erros.contacto', erroTelefone: 'pedidoVenda.erros.telefone',
  erroSemTelefone: 'pedidoVenda.erros.semTelefone', erroSemEmail: 'pedidoVenda.erros.semEmail',
  erroEmail: 'pedidoVenda.erros.email', erroConcelho: 'pedidoVenda.erros.concelho', erroTipo: 'pedidoVenda.erros.tipo',
  erroAutoriza: 'pedidoVenda.erros.autoriza'
} as const;
export type CampoFormulario = keyof typeof CHAVES_FORMULARIO;
export const CAMPOS_FORMULARIO = Object.keys(CHAVES_FORMULARIO) as CampoFormulario[];
export const chaveFormulario = (c: CampoFormulario) => CHAVES_FORMULARIO[c];

export type ConteudoVender = {
  abertura: {
    etiqueta: string; titulo: string; texto: string; botao: string; foto: string; fotoAlt: string; focoPc: Foco; focoTm: Foco; legenda: string;
  };
  equipa: { titulo: string; apoio: string; pessoas: PessoaVender[] };
  metodo: { titulo: string; passos: PassoVender[] };
  como: { titulo: string; temas: TemaVender[]; acompanhamentoTitulo: string; acompanhamento: TemaVender[]; incluido: string };
  // o formulário intermédio (08/12, briefing do Carlos): a fotografia é uma faixa estreita por cima do formulário, com o texto
  // alternativo, um ponto focal para cada aparelho e, só quando for preciso, um gradiente azul muito suave (gradiente: true)
  intermedio: { titulo: string; texto: string; foto: string; fotoAlt: string; focoPc: Foco; focoTm: Foco; gradiente: boolean; origem: string };
  videos: { etiqueta: string; titulo: string; intro: string; refs: string[] };
  // 08/12 (pedido do Carlos): «O que dizem os proprietários» mostra as avaliações do Google, lidas automaticamente da ficha
  // oficial (a classificação, o número de avaliações e as avaliações nunca ficam escritos aqui nem no CRM). Os textos fixos:
  // subtitulo; googleTodas (a ligação para todas as avaliações); googleContagem («{n}» = o número de avaliações) e
  // googleContagemUma (com uma só); googleLer (em cada cartão); googleAnonimo (o nome de uma avaliação anónima);
  // googleIndisponivel (quando o Google não responde); googleLigacao: a ficha no Google, usada quando o Google não a dá.
  // googleTexto, googleLigacaoTexto, lerTudo, lerMenos e galeria já não aparecem na página (ficam guardados nas versões do CRM).
  // 11/12 (pedido e imagem do Carlos): enquanto o Google não der as avaliações, a mesma caixa mostra o que está escrito no CRM:
  // googleNota (a classificação, «5,0»), googleTotal (o número de avaliações, só algarismos) e os testemunhos (itens: o texto
  // do cartão é o excerto ou, sem ele, o texto; a fotografia, o nome, a data e a origem). Vazios = não aparecem.
  testemunhos: {
    titulo: string; subtitulo: string; googleNota: string; googleTotal: string; googleTexto: string; googleLigacaoTexto: string; googleLigacao: string;
    googleTodas: string; googleContagem: string; googleContagemUma: string; googleLer: string; googleAnonimo: string; googleIndisponivel: string;
    lerTudo: string; lerMenos: string; itens: TestemunhoVender[]; galeria: FotoGaleriaVender[];
  };
  // (12/12, pedido do Carlos) «A visão» saiu da página: estes dados ficam só guardados nas versões do CRM.
  // visaoContacto: a pessoa da equipa do CRM cujo número de trabalho abre o WhatsApp (escolhida no CRM); visaoWhatsapp: esse
  // número, posto pelo CRM ao guardar (vem das definições do CRM, nunca do código); sem número, o botão não aparece
  quem: {
    titulo: string; texto: string; visaoTitulo: string; visaoTexto: string; visaoPessoa: string;
    visaoBotao: string; visaoContacto: string; visaoWhatsapp: string; visaoMensagem: string;
  };
  servicos: { titulo: string; itens: TemaVender[] };
  duvidas: { titulo: string; itens: DuvidaVender[] };
  final: {
    frase: string; titulo: string; texto: string; prefere: string; telefone: string; whatsapp: string; whatsappTexto: string; custoChamada: string;
    escritorio: string; morada: string; direcoes: string; direcoesUrl: string; foto: string; focoPc: Foco; focoTm: Foco; origem: string;
  };
  formulario: Record<CampoFormulario, string>;
  partilha: { titulo: string; descricao: string; imagem: string };
};

// os ids e os ícones de partida de cada lista (os ícones são os nomes do lucide-react, os mesmos da lista do editor do CRM);
// os textos (07/12: os da apresentação da Globalead) estão nas traduções, pela mesma ordem
const IDS_PASSOS = ['compreender', 'analisar', 'planear', 'preparar', 'executar', 'acompanhar'];
// 07/12 (novo design, «Estratégia»): um ícone de linha em cada cartão. 08/12 («O nosso método»): os cartões ficam só com a
// numeração; os ícones continuam nos dados (guardados nas versões do CRM), mas já não aparecem na página.
const ICONES_PASSOS = ['message-circle', 'bar-chart-3', 'target', 'clipboard-check', 'list-checks', 'handshake'];
const IDS_TEMAS = ['analise', 'preparacao', 'apresentacao', 'promocao'];
const ICONES_TEMAS = ['search', 'paint-roller', 'aperture', 'rocket'];
const IDS_ACOMPANHAMENTO = ['visitas', 'monitorizacao', 'propostas', 'escritura'];
const ICONES_ACOMPANHAMENTO = ['user-check', 'gauge', 'handshake', 'file-check'];
const IDS_SERVICOS = ['imobiliario', 'certificacao', 'credito', 'seguros'];
const ICONES_SERVICOS = ['home', 'file-check', 'landmark', 'shield-check'];
const comIcones = (xs: { titulo: string; texto: string }[], ids: string[], icones: string[], prefixo: string): TemaVender[] =>
  xs.map((x, i) => ({ id: ids[i] || `${prefixo}${i + 1}`, icone: icones[i] || icones[0], titulo: x.titulo, texto: x.texto }));

/** Os conteúdos de origem (traduções + vender-padrao.json), no idioma do t(). */
export function conteudoDeOrigem(t: TFunction): ConteudoVender {
  const lista = <T,>(chave: string) => {
    const v = t(chave, { returnObjects: true }) as unknown;
    return (Array.isArray(v) ? v : []) as T[];
  };
  const passos = lista<{ titulo: string; texto: string }>('paginaVender.metodo.passos');
  const temas = lista<{ titulo: string; texto: string }>('paginaVender.como.temas');
  const acompanhamento = lista<{ titulo: string; texto: string }>('paginaVender.como.acompanhamento');
  const servicos = lista<{ titulo: string; texto: string }>('paginaVender.servicos.itens');
  const duvidas = lista<{ pergunta: string; resposta: string }>('paginaVender.duvidas.itens');
  const formulario = Object.fromEntries(CAMPOS_FORMULARIO.map(c => [c, t(CHAVES_FORMULARIO[c])])) as Record<CampoFormulario, string>;
  return {
    abertura: {
      etiqueta: t('paginaVender.abertura.etiqueta'), titulo: t('paginaVender.abertura.titulo'), texto: t('paginaVender.abertura.texto'),
      botao: t('paginaVender.abertura.botao'), foto: '', fotoAlt: '', focoPc: { x: 50, y: 50 }, focoTm: { x: 50, y: 50 }, legenda: ''
    },
    equipa: {
      titulo: t('paginaVender.equipa.titulo'), apoio: t('paginaVender.equipa.apoio'),
      pessoas: ORIGEM.equipa.pessoas.map(p => ({ id: p.id, frase: t(`paginaVender.equipa.${p.chave}`), foto: '', fotoAlt: '' }))
    },
    metodo: {
      titulo: t('paginaVender.metodo.titulo'),
      passos: passos.map((x, i) => ({ id: IDS_PASSOS[i] || `passo${i + 1}`, icone: ICONES_PASSOS[i] || ICONES_PASSOS[0], titulo: x.titulo, texto: x.texto }))
    },
    como: {
      titulo: t('paginaVender.como.titulo'), incluido: t('paginaVender.como.incluido'),
      temas: comIcones(temas, IDS_TEMAS, ICONES_TEMAS, 'tema'),
      acompanhamentoTitulo: t('paginaVender.como.acompanhamentoTitulo'),
      acompanhamento: comIcones(acompanhamento, IDS_ACOMPANHAMENTO, ICONES_ACOMPANHAMENTO, 'acompanhamento')
    },
    intermedio: {
      titulo: t('paginaVender.intermedio.titulo'), texto: t('paginaVender.intermedio.texto'), foto: '', fotoAlt: '',
      focoPc: { x: 50, y: 50 }, focoTm: { x: 50, y: 50 }, gradiente: false, origem: ORIGEM_INTERMEDIO
    },
    videos: { etiqueta: t('imoveis.videos.etiqueta'), titulo: t('imoveis.videos.titulo'), intro: t('paginaVender.videos.intro'), refs: [...ORIGEM.videos.refs] },
    testemunhos: {
      titulo: t('paginaVender.testemunhos.titulo'), subtitulo: t('paginaVender.testemunhos.subtitulo'),
      googleNota: ORIGEM.testemunhos.googleNota, googleTotal: '', googleTexto: t('paginaVender.testemunhos.google'),
      googleLigacaoTexto: t('paginaVender.testemunhos.googleLigacao'), googleLigacao: ORIGEM.testemunhos.googleLigacao,
      googleTodas: t('paginaVender.testemunhos.googleTodas'), googleContagem: t('paginaVender.testemunhos.googleContagem'),
      googleContagemUma: t('paginaVender.testemunhos.googleContagemUma'), googleLer: t('paginaVender.testemunhos.googleLer'),
      googleAnonimo: t('paginaVender.testemunhos.googleAnonimo'), googleIndisponivel: t('paginaVender.testemunhos.googleIndisponivel'),
      lerTudo: t('paginaVender.testemunhos.lerTudo'), lerMenos: t('paginaVender.testemunhos.lerMenos'),
      itens: ORIGEM.testemunhos.itens.map(x => ({
        id: x.id, nome: x.nome, local: '', foto: x.foto, origem: t('paginaVender.testemunhos.origem', { plataforma: x.plataforma }), data: '',
        ligacao: '', excerto: t(`paginaVender.testemunhos.${x.excerto}`), texto: t(`testemunhos.${x.chave}`)
      })),
      galeria: []
    },
    quem: {
      titulo: t('paginaVender.quem.titulo'), texto: t('paginaVender.quem.texto'), visaoTitulo: t('paginaVender.quem.visaoTitulo'),
      visaoTexto: t('paginaVender.quem.visaoTexto'), visaoPessoa: ORIGEM.quem.visaoPessoa,
      visaoBotao: t('paginaVender.quem.visaoBotao'), visaoContacto: 'dono', visaoWhatsapp: '', visaoMensagem: t('paginaVender.quem.visaoMensagem')
    },
    servicos: { titulo: t('paginaVender.servicos.titulo'), itens: comIcones(servicos, IDS_SERVICOS, ICONES_SERVICOS, 'servico') },
    duvidas: {
      titulo: t('paginaVender.duvidas.titulo'),
      itens: duvidas.map((x, i) => ({ id: `duvida${i + 1}`, pergunta: x.pergunta, resposta: x.resposta }))
    },
    final: {
      frase: t('paginaVender.final.frase'), titulo: t('paginaVender.final.titulo'), texto: t('paginaVender.final.texto'), prefere: t('paginaVender.final.prefere'),
      telefone: ORIGEM.final.telefone, whatsapp: ORIGEM.final.whatsapp, whatsappTexto: 'WhatsApp', custoChamada: t('paginaVender.final.custoChamada'),
      escritorio: t('paginaVender.final.escritorio'), morada: ORIGEM.final.morada, direcoes: t('paginaVender.final.direcoes'),
      direcoesUrl: ORIGEM.final.direcoesUrl, foto: '', focoPc: { x: 50, y: 50 }, focoTm: { x: 50, y: 50 }, origem: ORIGEM_FINAL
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

/**
 * Os conteúdos da página no idioma atual: os de origem com o que estiver publicado pelo CRM por cima. (11/12) publicado: há
 * conteúdo publicado pelo CRM (só então a caixa das avaliações mostra o que está escrito à mão no CRM: nunca o do código).
 */
const ESPERA_MS = 3000;
export function useConteudoVender(): { c: ConteudoVender; versao: string; pronto: boolean; publicado: boolean } {
  const { t, i18n } = useTranslation();
  const [linha, setLinha] = useState<Linha | null>(() => dadosIniciais<Linha>('vender'));
  const [pronto, setPronto] = useState(() => !!dadosIniciais<Linha>('vender'));

  useEffect(() => {
    if (dadosIniciais<Linha>('vender')) return; // acabou de ser lida pelo servidor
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
    const origem = conteudoDeOrigem(t);
    const out = traduzir(emLingua(pt, origemPt, origem), linha?.translations?.[lingua]);
    // o título e a descrição do Google não se veem na página: sem tradução no CRM, ficam os do site nesse idioma (como no servidor)
    const semTraducao = (k: 'titulo' | 'descricao') => (out.partilha[k] === pt.partilha[k] ? origem.partilha[k] : out.partilha[k]);
    return { ...out, partilha: { ...out.partilha, titulo: semTraducao('titulo'), descricao: semTraducao('descricao') } };
  }, [t, i18n, lingua, linha]);
  return { c, versao: versaoDosTextos(linha), pronto, publicado: ehObj(linha?.conteudo) };
}

/** «910 647 620» → «tel:+351910647620»; «351910647620» → «https://wa.me/351910647620» (com texto: «…?text=…», a mensagem inicial). */
export const ligacaoTelefone = (numero: string) => {
  const d = numero.replace(/\D/g, '');
  return `tel:+${d.length === 9 ? `351${d}` : d}`;
};
export const ligacaoWhatsapp = (numero: string, texto = '') => {
  const d = numero.replace(/\D/g, '');
  const m = texto.trim();
  return `https://wa.me/${d.length === 9 ? `351${d}` : d}${m ? `?text=${encodeURIComponent(m)}` : ''}`;
};
