import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import pt from './locales/pt.json';
import { DEFAULT_LANG, getLangFromPathname } from './languages';
import { semFicheiro } from '../lib/versaoNova';

/**
 * O idioma é lido do endereço no arranque e não volta a mudar durante a
 * sessão: trocar de idioma navega para o outro endereço e a página recarrega.
 * É de propósito — assim o seletor é um link verdadeiro, que o Google segue e
 * que se pode partilhar.
 */
const lang =
  typeof window !== 'undefined' ? getLangFromPathname(window.location.pathname) : DEFAULT_LANG;

i18n.use(initReactI18next).init({
  resources: {
    pt: { translation: pt },
  },
  lng: lang,
  // Se uma chave ainda não estiver traduzida, mostra o português em vez de
  // mostrar o nome da chave. Permite ir traduzindo por partes sem partir nada.
  fallbackLng: DEFAULT_LANG,
  interpolation: { escapeValue: false },
});

/**
 * Pronto quando os textos do idioma da página estão carregados (o main.tsx espera por isto).
 * 28/12: os textos ingleses só são descarregados em /en. Quem abre o site em português deixa de carregar um ficheiro que
 * não vai ler, e a página aparece mais cedo no telemóvel. Se o ficheiro inglês falhar, a página abre em português.
 */
export const textosProntos: Promise<void> =
  lang === DEFAULT_LANG
    ? Promise.resolve()
    : import('./locales/en.json')
        .then(({ default: en }) => {
          i18n.addResourceBundle('en', 'translation', en, true, true);
        })
        // numa versão nova do site, volta a tentar antes de desistir (lib/versaoNova)
        .catch(semFicheiro)
        .catch(() => undefined);

export default i18n;
