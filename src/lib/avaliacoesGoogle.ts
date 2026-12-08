import { useEffect, useState } from 'react';

/**
 * As avaliações do Google da Globalead Portugal (página /vender, «O que dizem os proprietários»; pedido de 08/12).
 *
 * Vêm sempre do servidor do site (GET /api/avaliacoes-google, server/avaliacoes-google.ts), que as lê na ficha oficial do
 * Google com a API oficial; as credenciais nunca chegam ao navegador. Aqui só se confirma que a resposta tem a forma certa:
 * o que não tiver fica de fora e, sem resposta válida, a página diz que as avaliações não estão disponíveis (nunca mostra
 * nada escrito à mão).
 */
export type AvaliacaoGoogle = {
  id: string;
  autor: string | null;
  foto: string | null;
  estrelas: number;
  texto: string;
  data: string;
};
export type AvaliacoesGoogle =
  | { estado: 'carregar' }
  | { estado: 'indisponivel' }
  | { estado: 'ok'; nota: number | null; total: number; ligacao: string | null; avaliacoes: AvaliacaoGoogle[] };

export const ENDERECO_AVALIACOES = '/api/avaliacoes-google';
const MOSTRAR = 4;
const ESPERA_MS = 10000;

type Obj = Record<string, unknown>;
const ehObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);
const https = (v: unknown, hosts: RegExp): string | null => {
  if (typeof v !== 'string' || !v) return null;
  try {
    const u = new URL(v);
    return u.protocol === 'https:' && hosts.test(u.hostname) ? u.toString() : null;
  } catch {
    return null;
  }
};
const HOSTS_FOTO = /(^|\.)(googleusercontent\.com|ggpht\.com)$/;
const HOSTS_LIGACAO = /(^|\.)google\.[a-z]{2,3}(\.[a-z]{2})?$|^maps\.app\.goo\.gl$|^g\.page$/;

/** A resposta do servidor, confirmada campo a campo (o que não tiver a forma certa fica de fora). */
export function lerResposta(v: unknown): AvaliacoesGoogle {
  if (!ehObj(v) || v.estado !== 'ok') return { estado: 'indisponivel' };
  const total = Number(v.total);
  if (!Number.isInteger(total) || total < 0) return { estado: 'indisponivel' };
  const n = v.nota === null || v.nota === undefined ? null : Number(v.nota);
  const nota = n !== null && Number.isFinite(n) && n >= 1 && n <= 5 ? n : null;
  const avaliacoes = (Array.isArray(v.avaliacoes) ? v.avaliacoes : [])
    .filter(ehObj)
    .map(a => ({
      id: typeof a.id === 'string' ? a.id : '',
      autor: typeof a.autor === 'string' && a.autor.trim() ? a.autor : null,
      foto: https(a.foto, HOSTS_FOTO),
      estrelas: Number(a.estrelas),
      texto: typeof a.texto === 'string' ? a.texto : '',
      data: typeof a.data === 'string' ? a.data : ''
    }))
    .filter(a => a.id && a.texto.trim() && Number.isInteger(a.estrelas) && a.estrelas >= 1 && a.estrelas <= 5 && Number.isFinite(Date.parse(a.data)))
    .slice(0, MOSTRAR);
  return { estado: 'ok', nota, total, ligacao: https(v.ligacao, HOSTS_LIGACAO), avaliacoes };
}

/** As avaliações, lidas uma vez quando a página abre (o servidor guarda-as em cache e atualiza-as sozinho). */
export function useAvaliacoesGoogle(): AvaliacoesGoogle {
  const [estado, setEstado] = useState<AvaliacoesGoogle>({ estado: 'carregar' });
  useEffect(() => {
    let ativo = true;
    const ctl = new AbortController();
    const limite = window.setTimeout(() => ctl.abort(), ESPERA_MS);
    fetch(ENDERECO_AVALIACOES, { headers: { Accept: 'application/json' }, signal: ctl.signal })
      .then(r => (r.ok ? r.json() : null))
      .then(j => ativo && setEstado(lerResposta(j)))
      .catch(() => ativo && setEstado({ estado: 'indisponivel' }))
      .finally(() => window.clearTimeout(limite));
    return () => {
      ativo = false;
      ctl.abort();
      window.clearTimeout(limite);
    };
  }, []);
  return estado;
}

/** «5» → «5,0»; «4.86» → «4,9» (como no Google). */
export const formatarNota = (n: number) => new Intl.NumberFormat('pt-PT', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n);
/** «2024-03-12T…» → «12 de março de 2024». */
export const formatarData = (iso: string) =>
  new Intl.DateTimeFormat('pt-PT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Lisbon' }).format(new Date(iso));
/** «Com base em {n} avaliações» com o número; uma só avaliação usa o texto do singular. */
export const textoContagem = (total: number, plural: string, singular: string) =>
  (total === 1 && singular.trim() ? singular : plural).split('{n}').join(new Intl.NumberFormat('pt-PT').format(total));
