import { useEffect, useState } from 'react';
import { supabase } from './supabase';
import { imageUrl } from './imageUrl';
import { comDestaquePrimeiro, ehCasa, ehEmpreendimento, type Imovel } from './imoveisLista';
import { getPropertyCover } from './propertyImages';
import { translationSelect, withTranslations } from './translations';

/** Os imóveis do site que aparecem nos desenhos da /recrutamento (a marca pessoal e a carteira): os que estão publicados e disponíveis. */
const CAMPOS = `id, ref, type, title, location, state, availability_status, created_at, cover_image, images, ${translationSelect(['title'])}`;

/** Primeiro os empreendimentos, com o Vila Jardim à cabeça, como na lista do site; depois as casas e os apartamentos, do mais recente para o mais antigo. */
export function useCarteira(): Imovel[] {
  const [l, setL] = useState<Imovel[]>([]);
  useEffect(() => {
    let ativo = true;
    supabase.from('properties').select(CAMPOS).eq('is_published', true).order('created_at', { ascending: false }).then(({ data, error }) => {
      if (!ativo) return;
      if (error) console.error('Carteira de imóveis:', error.message);
      const todos = (withTranslations((data || []) as unknown as Record<string, unknown>[]) as unknown as Imovel[]).filter(i => i.availability_status === 'disponivel' && !!getPropertyCover(i));
      setL([...comDestaquePrimeiro(todos.filter(ehEmpreendimento)), ...todos.filter(ehCasa)]);
    });
    return () => { ativo = false; };
  }, []);
  return l;
}

/**
 * As fotografias de capa que têm uma cópia de 720 px em public/fotos/recrutamento/imoveis (o nome é o do ficheiro original). Nestes desenhos aparecem com
 * 40 a 260 px de largura e as originais chegam a pesar 1,2 MB. Uma capa sem cópia, de um imóvel novo, por exemplo, mostra-se com a original.
 */
const COM_COPIA = new Set([
  '1777066329343_0', '1777400746152_1', '1786186606638_0', '1789333814628_0', '1791592194878_0', '1796001310970', '1798059716001',
]);
export function fotoPequena(i: Imovel): string {
  const capa = getPropertyCover(i) || '';
  const nome = /([^/]+)\.[a-z]+$/i.exec(capa)?.[1] || '';
  return COM_COPIA.has(nome) ? `/fotos/recrutamento/imoveis/${nome}.jpg` : imageUrl(capa);
}

/** «Empreendimento Vila Jardim» fica «Vila Jardim», como no site; «Empreendimento da Chaminé» fica inteiro */
export const nomeCurto = (t: unknown) => String(t || '').replace(/\s+/g, ' ').replace(/^Empreendimento\s+(?!d[aeo]s?\s)/i, '').trim();
