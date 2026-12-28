import { useSyncExternalStore } from 'react';

/**
 * Os imóveis que a pessoa marcou com o coração. Ficam guardados só no navegador dela (nada é enviado): quando voltar ao site,
 * continuam marcados. Sem acesso ao armazenamento (navegação privada), valem enquanto a página estiver aberta.
 */
const CHAVE = 'globalead-favoritos';

const ler = (): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(CHAVE) || '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
};

let atuais = ler();
const ouvintes = new Set<() => void>();
const subscrever = (f: () => void) => {
  ouvintes.add(f);
  return () => {
    ouvintes.delete(f);
  };
};

export function trocarFavorito(id: string) {
  atuais = atuais.includes(id) ? atuais.filter(x => x !== id) : [...atuais, id];
  try {
    localStorage.setItem(CHAVE, JSON.stringify(atuais));
  } catch {
    /* sem armazenamento: fica só nesta visita */
  }
  ouvintes.forEach(f => f());
}

export const useFavoritos = () => useSyncExternalStore(subscrever, () => atuais, () => atuais);
