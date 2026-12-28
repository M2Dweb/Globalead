import { lazy } from 'react';

declare global {
  interface Window {
    /** Definida no index.html: volta a pedir os ficheiros e recarrega a página. Devolve false quando já tentou vezes a mais. */
    __recuperarVersao?: (erro?: unknown) => boolean;
    /** Definida no index.html: há um ficheiro de estilos do site ligado à página, mas vazio? */
    __faltaAspeto?: () => boolean;
  }
}

/**
 * Em cada publicação desaparecem os ficheiros da versão anterior. Quem tinha o site aberto e mudava de página via-a em branco, porque o
 * ficheiro dessa página já não existia (28/12). Agora a página recarrega sozinha: o endereço já é o certo e a versão nova abre-a.
 * Enquanto isso não acontece, a promessa fica por cumprir, para o React manter no ecrã o que lá está.
 */
export const semFicheiro = (erro: unknown): Promise<never> =>
  window.__recuperarVersao?.(erro) ? new Promise<never>(() => {}) : Promise.reject(erro);

/** Uma página carregada à parte (o lazy do React) que sabe recuperar quando falta o ficheiro dela ou o dos estilos. */
export const lazyPagina: typeof lazy = (carregar) =>
  lazy(() =>
    carregar().then(
      // sem os estilos, tenta recuperar; se já não puder, a página abre na mesma
      (pagina) => (window.__faltaAspeto?.() && window.__recuperarVersao?.() ? new Promise<never>(() => {}) : pagina),
      semFicheiro,
    ),
  );
