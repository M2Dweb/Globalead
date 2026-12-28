import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HelmetProvider } from 'react-helmet-async';
import App from './App.tsx';
// Arranca o i18n antes de qualquer componente ler uma tradução.
import { textosProntos } from './i18n';
import './index.css';
import Analytics from './components/Analytics';
import { dadosIniciais } from './lib/dadosIniciais';
import { guardarOrigemDaVisita } from './lib/origemVisita';

// De onde veio esta visita (Instagram, Google…), para juntar aos pedidos dos formulários.
guardarOrigemDaVisita();

// A fotografia do topo da página (vem indicada no HTML, ver server/pagina.ts) começa já a carregar, enquanto o resto se prepara.
const fotografiaDoTopo = dadosIniciais<string>('fotografia');
if (fotografiaDoTopo) {
  const foto = new Image();
  foto.setAttribute('fetchpriority', 'high');
  foto.src = fotografiaDoTopo;
}

// Register Service Worker for PWA
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then((registration) => {
        console.log('SW registered: ', registration);
        
        // Check for updates
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          if (newWorker) {
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                // New worker found and installed, reload the page
                console.log('New content available; please refresh.');
                window.location.reload();
              }
            });
          }
        });
      })
      .catch((registrationError) => {
        console.log('SW registration failed: ', registrationError);
      });
  });
}

// Em português é imediato; em /en espera pelos textos ingleses (ver i18n/index.ts).
textosProntos.then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <HelmetProvider>
        <Analytics />
        <App />
      </HelmetProvider>
    </StrictMode>
  );
});
