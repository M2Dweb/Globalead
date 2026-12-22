import React, { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { aparecer } from '../lib/aparecer';

interface NewsletterBannerProps {
  /**
   * Onde está o banner ('homepage', 'blog', ...). Fica gravado com o
   * subscritor (newsletter_subscribers.source), para se saber de que página
   * vêm as subscrições.
   */
  source: string;
}

/**
 * Faixa escura de subscrição da newsletter, só com o email.
 *
 * Usa a mesma função que o formulário do rodapé, por isso os subscritores
 * entram na mesma lista (Supabase + Brevo).
 */
const NewsletterBanner: React.FC<NewsletterBannerProps> = ({ source }) => {
  const { t } = useTranslation();
  const inputId = useId();
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] =
    useState<'idle' | 'success' | 'error'>('idle');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus('idle');

    try {
      // Como no rodapé: em `npm run dev` a função não existe — é preciso
      // `npx wrangler dev` para testar a subscrição localmente.
      const response = await fetch('/api/newsletter-subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, source })
      });

      if (response.ok) {
        setSubmitStatus('success');
        setEmail('');
      } else {
        setSubmitStatus('error');
      }
    } catch {
      setSubmitStatus('error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    // Mesmo fundo do rodapé (bg-gray-900). No telemóvel o conteúdo fica centrado.
    <section className="bg-gray-900 text-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-14 flex flex-col items-center lg:flex-row lg:items-center lg:justify-between gap-8">
        {/* 22/12: o texto e a caixa do email aparecem ao deslizar, um a seguir ao outro; o fundo escuro fica fixo */}
        <motion.div className="text-center lg:text-left lg:max-w-lg" {...aparecer()}>
          <h2 className="text-2xl md:text-3xl font-bold uppercase">
            {t('newsletter.titulo')}
          </h2>
          <p className="mt-3 text-sm text-gray-400 leading-relaxed">
            {t('newsletter.texto')}
          </p>
        </motion.div>

        <motion.div className="w-full max-w-md lg:flex-shrink-0" {...aparecer(0.12)}>
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2 sm:gap-0">
            <label htmlFor={inputId} className="sr-only">
              {t('footer.email')}
            </label>
            <input
              id={inputId}
              type="email"
              name="email"
              autoComplete="email"
              placeholder={t('newsletter.placeholder')}
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="h-12 w-full sm:flex-1 sm:min-w-0 px-4 bg-transparent border border-white/20 rounded text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#79b2e9]"
            />
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-12 px-6 rounded bg-[#eff2f9] text-[#0d2233] text-xs font-semibold uppercase tracking-[0.15em] whitespace-nowrap transition-colors hover:bg-[#79b2e9] hover:text-white disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? t('footer.aEnviar') : t('footer.subscrever')}
            </button>
          </form>

          <div aria-live="polite" className="text-center lg:text-left">
            {submitStatus === 'success' && (
              <p className="mt-3 text-sm text-green-400">{t('footer.sucesso')}</p>
            )}
            {submitStatus === 'error' && (
              <p className="mt-3 text-sm text-red-400">{t('footer.erro')}</p>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default NewsletterBanner;
