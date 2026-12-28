import React, { useEffect } from 'react';

declare global {
  interface Window {
    gtag: (...args: any[]) => void;
    dataLayer: any[];
  }
}

// ⚠️ Este componente já não carrega scripts automaticamente.
// Os scripts só são carregados via loadAnalytics() após consentimento do utilizador (RGPD).
const Analytics: React.FC = () => {
  useEffect(() => {
    document.addEventListener('click', medirContacto, true);
    return () => document.removeEventListener('click', medirContacto, true);
  }, []);
  return null;
};

/**
 * Cliques no telefone e no WhatsApp (28/12), à parte dos pedidos enviados pelos formulários: «clique_telefone» e
 * «clique_whatsapp», só para quem aceitou os cookies (sem gtag, o trackEvent não faz nada). Vão a página e o sítio do
 * clique; nunca o número nem dados de quem clica. Os botões de partilhar (wa.me/?text=…) não são contactos: não contam.
 */
function medirContacto(e: MouseEvent) {
  const ligacao = e.target instanceof Element ? e.target.closest('a[href]') : null;
  if (!ligacao) return;
  const href = ligacao.getAttribute('href') || '';
  const meio = /^tel:/i.test(href)
    ? 'telefone'
    : /^https:\/\/(wa\.me\/\d|api\.whatsapp\.com\/send\/?\?phone=\d)/i.test(href) ? 'whatsapp' : '';
  if (!meio) return;
  const sitio = ligacao.closest('footer') ? 'rodape' : ligacao.closest('[data-contacto-flutuante]') ? 'botao_flutuante' : 'pagina';
  trackEvent(`clique_${meio}`, { pagina: window.location.pathname, sitio });
}

// IDs de tracking. Os Measurement IDs do GA4 são públicos (não são segredos).
const GA_MEASUREMENT_ID: string = 'G-RSGENRFCW0';
const FB_PIXEL_ID: string = '125656959427148'; // Meta Pixel da Globalead

// Chamada pelo CookieBanner após o utilizador aceitar cookies
export const loadAnalytics = () => {
  if (document.getElementById('ga-script')) return; // já carregado

  // Google Analytics (GA4)
  if (GA_MEASUREMENT_ID) {
    const script1 = document.createElement('script');
    script1.id = 'ga-script';
    script1.async = true;
    script1.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
    document.head.appendChild(script1);

    const script2 = document.createElement('script');
    script2.innerHTML = `
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());
      gtag('config', '${GA_MEASUREMENT_ID}');
    `;
    document.head.appendChild(script2);
  }

  // Facebook Pixel (só carrega se houver um ID configurado)
  if (FB_PIXEL_ID) {
    const fbScript = document.createElement('script');
    fbScript.innerHTML = `
      !function(f,b,e,v,n,t,s)
      {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
      n.callMethod.apply(n,arguments):n.queue.push(arguments)};
      if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
      n.queue=[];t=b.createElement(e);t.async=!0;
      t.src=v;s=b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t,s)}(window, document,'script',
      'https://connect.facebook.net/en_US/fbevents.js');
      fbq('init', '${FB_PIXEL_ID}');
      fbq('track', 'PageView');
    `;
    document.head.appendChild(fbScript);
  }
};

export const trackEvent = (eventName: string, parameters?: any) => {
  if (typeof window !== 'undefined' && window.gtag) {
    window.gtag('event', eventName, parameters);
  }
};

export const trackFormSubmission = (formType: string) => {
  trackEvent('form_submission', {
    form_type: formType,
    event_category: 'engagement'
  });
};

export const trackPhoneClick = () => {
  trackEvent('phone_click', {
    event_category: 'contact'
  });
};

export const trackPropertyView = (propertyId: string) => {
  trackEvent('property_view', {
    property_id: propertyId,
    event_category: 'real_estate'
  });
};

export default Analytics;