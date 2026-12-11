/**
 * As avaliações do Google da Globalead Portugal (página /vender, «O que dizem os proprietários»; pedido de 08/12).
 * GET /api/avaliacoes-google
 *
 * Lê, no servidor, a ficha oficial e verificada da Globalead Portugal no Perfil de Empresa do Google, com a API oficial do
 * Google (Google Business Profile API):
 *   - a classificação média e o número total de avaliações;
 *   - as quatro avaliações mais recentes que têm comentário escrito: o texto original de quem as escreveu (sem nenhuma
 *     mudança), o nome e a fotografia do perfil Google, as estrelas e a data.
 * Nada é escrito à mão no código: sem a ligação ao Google, a resposta diz só que as avaliações não estão disponíveis (e
 * porquê, por um código), e a página mostra essa mensagem. Nunca há nomes, avaliações ou números inventados.
 *
 * As credenciais só existem aqui, no servidor (Cloudflare → Worker → Settings → Variables and Secrets, tipo "Secret").
 * O navegador recebe apenas o resultado; nenhuma chave, token ou segredo vai na resposta, nos registos ou no site.
 *
 * Variáveis de ambiente:
 *   GOOGLE_BUSINESS_CLIENT_ID       (obrigatória) — o ID do cliente OAuth do projeto Google Cloud
 *   GOOGLE_BUSINESS_CLIENT_SECRET   (obrigatória, secreta) — o segredo desse cliente OAuth
 *   GOOGLE_BUSINESS_REFRESH_TOKEN   (obrigatória, secreta) — a autorização da conta Google que gere a ficha
 *                                   (âmbito https://www.googleapis.com/auth/business.manage)
 *   GOOGLE_BUSINESS_LOCATION        (opcional) — a ficha, na forma «accounts/<número>/locations/<número>». Sem ela, a
 *                                   função procura a ficha nas contas autorizadas (se houver uma só, ou uma só com
 *                                   «Globalead» no nome).
 *
 * As APIs do Google usadas (têm de estar ativas no projeto e o acesso tem de estar aprovado pelo Google; ver
 * https://developers.google.com/my-business/content/prereqs):
 *   - My Business Account Management API  (as contas: accounts.list)
 *   - My Business Business Information API (a ficha: o nome e a ligação para o Google Maps, metadata.mapsUri)
 *   - Google My Business API, v4           (as avaliações: accounts.locations.reviews.list)
 *
 * Atualização automática, sem mexer no CRM nem voltar a publicar o site: a resposta fica guardada na cache da Cloudflare;
 * passadas 3 horas, o pedido seguinte mostra a cópia guardada e lê o Google outra vez em segundo plano. Se o Google falhar,
 * fica a última cópia boa (até 7 dias, marcada «desatualizado»); sem nenhuma, a resposta é «indisponível». Uma falha fica
 * registada 5 minutos, para não se repetir o pedido ao Google a cada visita.
 *
 * Respostas (JSON):
 *   200 { estado: 'ok', nota, total, ligacao, avaliacoes: [{ id, autor, foto, estrelas, texto, data }], atualizado_em,
 *         desatualizado? }
 *   503 { estado: 'por_configurar', falta: [nomes das variáveis em falta] }
 *   503 { estado: 'indisponivel', motivo: 'token_recusado' | 'cliente_recusado' | 'api_desativada' | 'sem_quota' |
 *         'sem_permissao' | 'sem_local' | 'varias_fichas' | 'sem_resposta' | 'resposta_invalida' | 'erro_google' }
 */
import type { Env } from './og';

type Ctx = { waitUntil(promessa: Promise<unknown>): void };
// o pouco que usamos da Cache API da Cloudflare (caches.default)
type CacheCF = {
  match(chave: string): Promise<Response | undefined>;
  put(chave: string, resposta: Response): Promise<void>;
  delete(chave: string): Promise<boolean>;
};

export type AvaliacaoGoogle = {
  id: string;
  autor: string | null; // null: avaliação anónima (a página mostra «Utilizador do Google»)
  foto: string | null;
  estrelas: number; // 1 a 5
  texto: string; // o texto original, tal como foi escrito (só sem os espaços das pontas)
  data: string; // a data da avaliação (ISO 8601)
};
export type DadosAvaliacoes = {
  estado: 'ok';
  nota: number | null; // a classificação média (1 a 5); null quando ainda não há avaliações
  total: number;
  ligacao: string | null; // a ficha no Google Maps (onde estão todas as avaliações)
  avaliacoes: AvaliacaoGoogle[];
  atualizado_em: string;
  desatualizado?: boolean;
};

export const VARIAVEIS_OBRIGATORIAS = ['GOOGLE_BUSINESS_CLIENT_ID', 'GOOGLE_BUSINESS_CLIENT_SECRET', 'GOOGLE_BUSINESS_REFRESH_TOKEN'];
const MOSTRAR = 4;
const FRESCO_MS = 3 * 60 * 60 * 1000;
const GUARDAR_S = 7 * 24 * 60 * 60;
const FALHA_S = 5 * 60;
const TEMPO_LIMITE_MS = 8000;
const PAGINAS_MAX = 4;
// a pré-visualização do CRM (Site globalead.pt › Vender) também mostra as avaliações
const ORIGENS_CORS = ['https://crm.globalead.pt'];

const TOKEN = 'https://oauth2.googleapis.com/token';
const CONTAS = 'https://mybusinessaccountmanagement.googleapis.com/v1';
const FICHAS = 'https://mybusinessbusinessinformation.googleapis.com/v1';
const AVALIACOES = 'https://mybusiness.googleapis.com/v4';
const RE_LOCAL = /^accounts\/(\d+)\/locations\/(\d+)$/;
const ESTRELAS: Record<string, number> = { ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5 };

export class ErroGoogle extends Error {
  constructor(readonly motivo: string, detalhe: string) {
    super(detalhe);
  }
}

// ---------- o texto, a fotografia e a ligação ----------

// Quando a avaliação foi escrita noutra língua, o Google junta-lhe a tradução automática: «(Translated by Google) tradução
// (Original) original» ou «original (Translated by Google) tradução». Fica só o original, sem mais nenhuma mudança.
const TRADUCAO = /\(\s*(?:Translated by Google|Traduzido pelo Google|Traduzida pelo Google|Tradução do Google)\s*\)/i;
const ORIGINAL = /\(\s*Original\s*\)/i;
export function textoOriginal(comentario: string): string {
  const iT = comentario.search(TRADUCAO);
  if (iT < 0) return comentario.trim();
  const o = ORIGINAL.exec(comentario);
  const original = o
    ? o.index > iT
      ? comentario.slice(o.index + o[0].length)
      : comentario.slice(o.index + o[0].length, iT)
    : comentario.slice(0, iT);
  return original.trim() || comentario.trim();
}

// a fotografia do perfil Google de quem avaliou: só endereços das imagens do Google, sempre em https
export function fotoGoogle(v: unknown): string | null {
  if (typeof v !== 'string' || !v.trim()) return null;
  const s = v.trim();
  try {
    const u = new URL(s.startsWith('//') ? `https:${s}` : s);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
    if (!/(^|\.)(googleusercontent\.com|ggpht\.com)$/.test(u.hostname)) return null;
    u.protocol = 'https:';
    return u.toString();
  } catch {
    return null;
  }
}

// a ligação para a ficha no Google (a que a API dá, metadata.mapsUri): só endereços do Google, em https
export function ligacaoGoogle(v: unknown): string | null {
  if (typeof v !== 'string' || !v.trim()) return null;
  try {
    const u = new URL(v.trim());
    if (u.protocol !== 'https:') return null;
    if (!/(^|\.)google\.[a-z]{2,3}(\.[a-z]{2})?$|^maps\.app\.goo\.gl$|^g\.page$/.test(u.hostname)) return null;
    return u.toString();
  } catch {
    return null;
  }
}

type ReviewGoogle = {
  reviewId?: unknown;
  name?: unknown;
  reviewer?: { displayName?: unknown; profilePhotoUrl?: unknown; isAnonymous?: unknown };
  starRating?: unknown;
  comment?: unknown;
  createTime?: unknown;
  updateTime?: unknown;
};

// uma avaliação do Google na forma da página; sem comentário escrito, sem estrelas ou sem data, fica de fora
export function avaliacaoDe(r: ReviewGoogle): AvaliacaoGoogle | null {
  if (!r || typeof r !== 'object') return null;
  const estrelas = typeof r.starRating === 'string' ? ESTRELAS[r.starRating] : undefined;
  const texto = typeof r.comment === 'string' ? textoOriginal(r.comment) : '';
  const data = typeof r.createTime === 'string' && Number.isFinite(Date.parse(r.createTime)) ? new Date(r.createTime).toISOString() : '';
  const id = typeof r.reviewId === 'string' && r.reviewId ? r.reviewId : typeof r.name === 'string' ? r.name : '';
  if (!estrelas || !texto || !data || !id) return null;
  const quem = r.reviewer && typeof r.reviewer === 'object' ? r.reviewer : {};
  const anonimo = quem.isAnonymous === true;
  const autor = !anonimo && typeof quem.displayName === 'string' && quem.displayName.trim() ? quem.displayName.trim() : null;
  return { id, autor, foto: anonimo ? null : fotoGoogle(quem.profilePhotoUrl), estrelas, texto, data };
}

// as quatro mais recentes (pela data da avaliação) com comentário escrito
export function escolher(reviews: ReviewGoogle[]): AvaliacaoGoogle[] {
  const vistas = new Set<string>();
  return reviews
    .map(avaliacaoDe)
    .filter((a): a is AvaliacaoGoogle => !!a && !vistas.has(a.id) && !!vistas.add(a.id))
    .sort((a, b) => Date.parse(b.data) - Date.parse(a.data))
    .slice(0, MOSTRAR);
}

// ---------- os pedidos ao Google ----------

export function motivoDoErro(status: number, corpo: string): string {
  if (status === 401) return 'token_recusado';
  if (/SERVICE_DISABLED|accessNotConfigured|has not been used in project|it is disabled/i.test(corpo)) return 'api_desativada';
  if (status === 429 || /RATE_LIMIT_EXCEEDED|RESOURCE_EXHAUSTED|Quota exceeded/i.test(corpo)) return 'sem_quota';
  if (status === 403) return 'sem_permissao';
  if (status === 404) return 'sem_local';
  return 'erro_google';
}

async function pedirGoogle(url: string, token: string, passo: string): Promise<Record<string, unknown>> {
  let r: Response;
  try {
    r = await fetch(url, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' }, signal: AbortSignal.timeout(TEMPO_LIMITE_MS) });
  } catch {
    throw new ErroGoogle('sem_resposta', `${passo}: sem resposta do Google`);
  }
  if (!r.ok) {
    const corpo = await r.text().catch(() => '');
    throw new ErroGoogle(motivoDoErro(r.status, corpo), `${passo}: HTTP ${r.status}`);
  }
  const j = await r.json().catch(() => null);
  if (!j || typeof j !== 'object' || Array.isArray(j)) throw new ErroGoogle('resposta_invalida', `${passo}: resposta inválida`);
  return j as Record<string, unknown>;
}

async function obterToken(env: Env): Promise<string> {
  let r: Response;
  try {
    r = await fetch(TOKEN, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: (env.GOOGLE_BUSINESS_CLIENT_ID || '').trim(),
        client_secret: (env.GOOGLE_BUSINESS_CLIENT_SECRET || '').trim(),
        refresh_token: (env.GOOGLE_BUSINESS_REFRESH_TOKEN || '').trim(),
        grant_type: 'refresh_token',
      }).toString(),
      signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
    });
  } catch {
    throw new ErroGoogle('sem_resposta', 'token: sem resposta do Google');
  }
  const j = (await r.json().catch(() => null)) as { access_token?: unknown; error?: unknown } | null;
  if (r.ok && j && typeof j.access_token === 'string' && j.access_token) return j.access_token;
  // invalid_client: o ID ou o segredo do cliente OAuth não estão certos; invalid_grant: a autorização (refresh token)
  // expirou ou foi retirada (por exemplo, com o ecrã de consentimento em «Teste», ao fim de 7 dias)
  const erro = j && typeof j.error === 'string' ? j.error : `HTTP ${r.status}`;
  throw new ErroGoogle(erro === 'invalid_client' || erro === 'unauthorized_client' ? 'cliente_recusado' : 'token_recusado', `token: ${erro}`);
}

type Local = { conta: string; local: string; ligacao: string | null };

// a ficha: a da variável GOOGLE_BUSINESS_LOCATION ou, sem ela, a que se encontra nas contas autorizadas
async function encontrarLocal(env: Env, token: string): Promise<Local> {
  const fixo = RE_LOCAL.exec((env.GOOGLE_BUSINESS_LOCATION || '').trim());
  if (fixo) {
    let ligacao: string | null = null;
    try {
      const ficha = await pedirGoogle(`${FICHAS}/locations/${fixo[2]}?readMask=name,title,metadata`, token, 'ficha');
      ligacao = ligacaoGoogle((ficha.metadata as { mapsUri?: unknown } | undefined)?.mapsUri);
    } catch (e) {
      // a ligação é um extra (a página usa a do CRM); o que conta são as avaliações
      console.warn('[avaliacoes-google] sem a ligação da ficha:', e instanceof Error ? e.message : 'erro');
    }
    return { conta: fixo[1], local: fixo[2], ligacao };
  }
  const contas = await pedirGoogle(`${CONTAS}/accounts?pageSize=20`, token, 'contas');
  const encontradas = new Map<string, Local & { titulo: string }>();
  for (const conta of (Array.isArray(contas.accounts) ? contas.accounts : []).slice(0, 10)) {
    const mc = /^accounts\/(\d+)$/.exec(typeof conta?.name === 'string' ? conta.name : '');
    if (!mc) continue;
    const r = await pedirGoogle(`${FICHAS}/accounts/${mc[1]}/locations?readMask=name,title,metadata&pageSize=100`, token, 'fichas');
    for (const l of Array.isArray(r.locations) ? r.locations : []) {
      const ml = /^locations\/(\d+)$/.exec(typeof l?.name === 'string' ? l.name : '');
      if (!ml || encontradas.has(ml[1])) continue;
      encontradas.set(ml[1], {
        conta: mc[1], local: ml[1], ligacao: ligacaoGoogle(l?.metadata?.mapsUri), titulo: typeof l?.title === 'string' ? l.title : '',
      });
    }
  }
  const todas = [...encontradas.values()];
  const globalead = todas.filter(l => /globalead/i.test(l.titulo));
  const escolhida = todas.length === 1 ? todas[0] : globalead.length === 1 ? globalead[0] : null;
  if (!escolhida) {
    throw new ErroGoogle(todas.length ? 'varias_fichas' : 'sem_local', `fichas: ${todas.length} encontradas, ${globalead.length} com «Globalead»`);
  }
  return { conta: escolhida.conta, local: escolhida.local, ligacao: escolhida.ligacao };
}

async function lerAvaliacoes(token: string, l: Local) {
  const base = `${AVALIACOES}/accounts/${l.conta}/locations/${l.local}/reviews?pageSize=50&orderBy=${encodeURIComponent('updateTime desc')}`;
  const todas: ReviewGoogle[] = [];
  let nota: number | null = null;
  let total = 0;
  let pagina = '';
  for (let n = 0; n < PAGINAS_MAX; n++) {
    const r = await pedirGoogle(pagina ? `${base}&pageToken=${encodeURIComponent(pagina)}` : base, token, 'avaliacoes');
    if (n === 0) {
      const m = Number(r.averageRating);
      const t = Number(r.totalReviewCount ?? 0);
      if (!Number.isInteger(t) || t < 0) throw new ErroGoogle('resposta_invalida', 'avaliacoes: total inválido');
      total = t;
      nota = t > 0 && Number.isFinite(m) && m >= 1 && m <= 5 ? Math.round(m * 100) / 100 : null;
    }
    const lista = (Array.isArray(r.reviews) ? r.reviews : []) as ReviewGoogle[];
    todas.push(...lista);
    pagina = typeof r.nextPageToken === 'string' ? r.nextPageToken : '';
    if (!pagina || !lista.length) break;
    // as avaliações vêm da última alteração para a mais antiga: quando as quatro escolhidas (pela data da avaliação) já são
    // mais recentes do que a última alteração desta página, as páginas seguintes já não as podem mudar
    const escolhidas = escolher(todas);
    const ultima = Date.parse(String(lista[lista.length - 1]?.updateTime ?? ''));
    if (escolhidas.length === MOSTRAR && Number.isFinite(ultima) && Date.parse(escolhidas[MOSTRAR - 1].data) >= ultima) break;
  }
  return { nota, total, avaliacoes: escolher(todas) };
}

export async function lerGoogle(env: Env, agora = new Date()): Promise<DadosAvaliacoes> {
  const token = await obterToken(env);
  const local = await encontrarLocal(env, token);
  const { nota, total, avaliacoes } = await lerAvaliacoes(token, local);
  return { estado: 'ok', nota, total, ligacao: local.ligacao, avaliacoes, atualizado_em: agora.toISOString() };
}

// ---------- o pedido do site ----------

export function emFalta(env: Env): string[] {
  const falta = VARIAVEIS_OBRIGATORIAS.filter(k => !(env[k] || '').trim());
  const local = (env.GOOGLE_BUSINESS_LOCATION || '').trim();
  if (local && !RE_LOCAL.test(local)) falta.push('GOOGLE_BUSINESS_LOCATION');
  return falta;
}

const cacheCF = (): CacheCF | null => (globalThis as { caches?: { default?: CacheCF } }).caches?.default ?? null;

function resposta(status: number, corpo: unknown, cabecalhos: Record<string, string>, maxAge: number): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': maxAge > 0 ? `public, max-age=${maxAge}` : 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...cabecalhos,
    },
  });
}
const guardar = (dados: unknown, segundos: number) =>
  new Response(JSON.stringify(dados), { headers: { 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${segundos}` } });

export async function avaliacoesGoogle(request: Request, env: Env, ctx?: Ctx, agora: () => Date = () => new Date()): Promise<Response> {
  const origem = request.headers.get('Origin') || '';
  const cors: Record<string, string> = ORIGENS_CORS.includes(origem) ? { 'Access-Control-Allow-Origin': origem, Vary: 'Origin' } : { Vary: 'Origin' };
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: { ...cors, 'Access-Control-Allow-Methods': 'GET', 'Access-Control-Max-Age': '86400' } });
  }
  if (request.method !== 'GET') return resposta(405, { estado: 'indisponivel', motivo: 'metodo' }, { ...cors, Allow: 'GET' }, 0);

  const falta = emFalta(env);
  if (falta.length) {
    console.warn('[avaliacoes-google] por configurar; faltam:', falta.join(', '));
    return resposta(503, { estado: 'por_configurar', falta }, cors, 60);
  }

  const cache = cacheCF();
  const chaveBoa = new URL('/api/avaliacoes-google?cache=v1', request.url).toString();
  const chaveFalha = new URL('/api/avaliacoes-google?cache=v1-falha', request.url).toString();
  const lerCache = async (chave: string) => {
    try {
      const r = cache ? await cache.match(chave) : undefined;
      return r ? ((await r.json()) as Record<string, unknown>) : null;
    } catch {
      return null;
    }
  };
  const atualizar = async (): Promise<DadosAvaliacoes> => {
    try {
      const dados = await lerGoogle(env, agora());
      if (cache) await Promise.all([cache.put(chaveBoa, guardar(dados, GUARDAR_S)), cache.delete(chaveFalha)]).catch(() => undefined);
      return dados;
    } catch (e) {
      const motivo = e instanceof ErroGoogle ? e.motivo : 'erro_google';
      console.error('[avaliacoes-google] falhou:', e instanceof Error ? e.message : 'erro', `(${motivo})`);
      if (cache) await cache.put(chaveFalha, guardar({ estado: 'indisponivel', motivo }, FALHA_S)).catch(() => undefined);
      throw new ErroGoogle(motivo, 'falhou');
    }
  };

  const boa = (await lerCache(chaveBoa)) as DadosAvaliacoes | null;
  const idade = boa && typeof boa.atualizado_em === 'string' ? agora().getTime() - Date.parse(boa.atualizado_em) : Infinity;
  if (boa && boa.estado === 'ok' && idade < FRESCO_MS) return resposta(200, boa, cors, 600);

  const falha = await lerCache(chaveFalha);
  const antiga = boa && boa.estado === 'ok' ? { ...boa, desatualizado: true } : null;
  if (falha) return antiga ? resposta(200, antiga, cors, 60) : resposta(503, falha, cors, 60);
  if (antiga && ctx) {
    // mostra já a última cópia boa e lê o Google em segundo plano (o pedido seguinte recebe a nova)
    ctx.waitUntil(atualizar().catch(() => undefined));
    return resposta(200, antiga, cors, 60);
  }
  try {
    return resposta(200, await atualizar(), cors, 600);
  } catch (e) {
    if (antiga) return resposta(200, antiga, cors, 60);
    return resposta(503, { estado: 'indisponivel', motivo: e instanceof ErroGoogle ? e.motivo : 'erro_google' }, cors, 60);
  }
}
