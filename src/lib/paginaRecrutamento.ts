import { useEffect, useMemo, useState } from 'react';
import { supabase } from './supabase';
import ORIGEM from '../data/recrutamento.json';

// Os textos e as fotografias da página /recrutamento são editados no CRM da Globalead (Site globalead.pt › Recrutamento).
// Cada «Guardar e publicar» do CRM grava a versão na tabela site_paginas (id 'recrutamento', com «_origem»: o número da
// versão do CRM) e a página mostra-a logo, sem publicar o site de novo. Sem a tabela (migração por correr), sem ligação ou
// sem nada publicado: os textos de src/data/recrutamento.json (a versão aprovada a 05/12/2026).
// A página espera pela resposta (no máximo ESPERA_MS) antes de aparecer: assim nunca se vê um texto antigo por um instante.

type Obj = Record<string, unknown>;
type Linha = { conteudo: unknown };
const ehObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);
const ESPERA_MS = 3000;

// a forma de um item de lista (para um item novo): os mesmos campos, vazios
const molde = (v: unknown): unknown =>
  Array.isArray(v) ? [] : ehObj(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, molde(x)])) : typeof v === 'string' ? '' : v;

/** O que o CRM publicou por cima dos textos de origem: cada campo com o tipo certo; uma lista publicada substitui a de
 *  origem (pela ordem publicada) e cada item fica com todos os campos (o que faltar fica vazio). */
export function fundir<T>(base: T, sobre: unknown): T {
  if (sobre === undefined || sobre === null) return base;
  if (Array.isArray(base)) {
    if (!Array.isArray(sobre)) return base;
    if (!base.length) return sobre as T;
    const forma = molde(base[0]);
    return sobre.flatMap(item => {
      if (!ehObj(forma)) return typeof item === typeof forma ? [item] : [];
      return ehObj(item) ? [fundir(forma, item)] : [];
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

/** A versão dos textos aceites (vai com cada candidatura): «recrutamento-v<n>», n = a versão do CRM que está na página. */
export const versaoDosTextos = (c: unknown): string => {
  const origem = ehObj(c) ? c._origem : undefined;
  const n = ehObj(origem) ? Number(origem.versao) : 0;
  return `recrutamento-v${Number.isInteger(n) && n > 0 ? n : 0}`;
};

export function useConteudoRecrutamento<T>(): { c: T; versao: string; pronto: boolean } {
  const [linha, setLinha] = useState<Linha | null>(null);
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    let ativo = true;
    const limite = window.setTimeout(() => ativo && setPronto(true), ESPERA_MS);
    supabase
      .from('site_paginas')
      .select('conteudo')
      .eq('id', 'recrutamento')
      .then(
        ({ data, error }) => {
          if (!ativo) return;
          // com erro (sem a tabela ou sem ligação), ficam os textos de origem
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

  const c = useMemo(() => fundir(ORIGEM as unknown as T, linha?.conteudo), [linha]);
  return { c, versao: versaoDosTextos(c), pronto };
}
