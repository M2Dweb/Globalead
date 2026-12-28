import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Facebook, Instagram } from 'lucide-react';
import {
  FaTiktok,
  FaYoutube,
  FaWhatsapp
} from 'react-icons/fa';
import { useTranslation } from 'react-i18next';
import { supabase } from '../lib/supabase';
import { useTranslatedRow, translationSelect, withTranslations } from '../lib/translations';

type BlogPost = {
  id: number;
  title: string;
  ref?: string;
};

// Bloco «Visite-nos» com a morada do escritório (código do Carlos, 03/12; a
// mesma morada do bloco do mapa na página Contactos, OfficeLocation.tsx).
// O link abre a ficha da Globalead Portugal no Google Maps.
const MAPA_ESCRITORIO =
  'https://www.google.com/maps/place//data=!4m2!3m1!1s0xa1b6c6e5df17ee57:0xfeff58ffc8e4d98e';

// Sem aria-label no link: o nome acessível tem de começar pelo texto visível
// «Ver no mapa» (controlo por voz, WCAG 2.5.3); o resto da frase vai a seguir,
// só para leitores de ecrã.
const FOCO = 'rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#79b2e9]';
const VisiteNos: React.FC<{ titulo: string; verNoMapa: string; verNoMapaSr: string }> = ({
  titulo,
  verNoMapa,
  verNoMapaSr,
}) => (
  <div>
    <p className="text-xl font-bold uppercase leading-7 tracking-[0.04em] text-[#79b2e9]">{titulo}</p>
    <div className="mt-4 flex items-start gap-3.5">
      <svg viewBox="0 0 24 24" fill="none" className="mt-0.5 h-7 w-7 flex-none text-[#79b2e9]" aria-hidden="true">
        <path
          d="M12 21C12 21 19 15.3 19 9.5C19 5.36 15.87 2 12 2C8.13 2 5 5.36 5 9.5C5 15.3 12 21 12 21Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="9.5" r="2.5" stroke="currentColor" strokeWidth="1.6" />
      </svg>
      <address className="text-base not-italic leading-6 text-gray-100 lg:text-[15px] xl:text-base">
        Rua Dom Pedro V, 1070, Sala&nbsp;1
        <br />
        4785-308 Trofa, Portugal
      </address>
    </div>
    <a
      href={MAPA_ESCRITORIO}
      target="_blank"
      rel="noopener noreferrer"
      className={`group mt-3 inline-flex items-center gap-2 text-base font-semibold text-white hover:text-[#79b2e9] ${FOCO}`}
    >
      {verNoMapa}
      <ArrowRight
        aria-hidden="true"
        className="h-[18px] w-[18px] transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
      />
      <span className="sr-only"> — {verNoMapaSr}</span>
    </a>
  </div>
);

// Redes sociais: só estas cinco (documento de 08/12, ponto G-02)
const REDES = [
  { nome: 'Facebook', url: 'https://www.facebook.com/globalead.pt', icone: Facebook },
  { nome: 'Instagram', url: 'https://www.instagram.com/globalead.pt/', icone: Instagram },
  { nome: 'TikTok', url: 'https://www.tiktok.com/@globalead.pt', icone: FaTiktok },
  { nome: 'YouTube', url: 'https://www.youtube.com/channel/UCL2Dk6vnNF6HngFlc4enKDQ', icone: FaYoutube },
  { nome: 'WhatsApp', url: 'https://api.whatsapp.com/send?phone=351910647620', icone: FaWhatsapp }
];

// Campos da newsletter (16 px, para o iPhone não aumentar a página ao tocar)
const CAMPO = 'h-11 w-full min-w-0 rounded-md border-0 bg-white px-3.5 text-base text-gray-900 placeholder:text-gray-500 lg:h-[42px]';

const Footer: React.FC = () => {
  const { t } = useTranslation();
  const tRow = useTranslatedRow();
  const [latestPosts, setLatestPosts] = useState<BlogPost[]>([]);
  const [newsletterData, setNewsletterData] = useState({
    nome: '',
    apelido: '',
    email: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] =
    useState<'idle' | 'success' | 'error'>('idle');

  // Últimos posts
  useEffect(() => {
    const fetchLatestPosts = async () => {
      const consulta = (select: string) =>
        supabase.from('blog_posts').select(select).order('date', { ascending: false }).limit(4);

      // Sem a coluna `translations` (migração por correr), repete sem ela em
      // vez de deixar o rodapé sem notícias nenhumas.
      let { data, error } = await consulta(`id, title, ref, ${translationSelect(['title'])}`);
      if (error) ({ data, error } = await consulta('id, title, ref'));

      if (!error && data) {
        setLatestPosts(withTranslations(data as unknown as Record<string, unknown>[]) as unknown as BlogPost[]);
      }
    };

    fetchLatestPosts();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setNewsletterData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus('idle');

    try {
      // A função corre no servidor: é lá que ficam a service role key do
      // Supabase e a chave do Brevo (server/worker.ts, na Cloudflare). Em
      // `npm run dev` isto não existe — é preciso `npx wrangler dev` (depois
      // do `npm run build`) para testar a subscrição localmente.
      const response = await fetch('/api/newsletter-subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: newsletterData.nome,
          apelido: newsletterData.apelido,
          email: newsletterData.email,
          source: 'rodape'
        })
      });

      if (response.ok) {
        setSubmitStatus('success');
        setNewsletterData({ nome: '', apelido: '', email: '' });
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
    // 12/12 (duas imagens do Carlos). No computador: três colunas (contactos e redes sociais; notícias com seta e linha fina
    // entre elas; newsletter), uma linha e, por baixo, o logótipo à esquerda e a informação legal à direita. No telemóvel,
    // «mais simples e clean»: só as notícias, a newsletter e a informação legal (sem morada, redes sociais nem logótipo; os
    // contactos ficam no botão flutuante e na página Contactos). Substitui a ordem do ponto G-02 do documento de 08/12.
    <footer className="bg-[#0d2233] text-white">
      {/* pb-24 no telemóvel e no tablet: no fim da página, o botão flutuante de contacto (StickyCtaButton) tapava as últimas
          linhas do rodapé. */}
      <div className="mx-auto max-w-7xl px-4 pb-24 pt-11 sm:px-6 md:pt-12 lg:px-8 lg:pb-12 lg:pt-14">
        <div className="grid grid-cols-1 gap-y-7 md:grid-cols-2 md:gap-y-11 md:gap-x-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.28fr)_minmax(0,1.12fr)] xl:gap-x-12">

          {/* Contactos e redes sociais (não aparecem no telemóvel) */}
          <div className="hidden md:block">
            <VisiteNos
              titulo={t('footer.visiteNos')}
              verNoMapa={t('footer.verNoMapa')}
              verNoMapaSr={t('footer.verNoMapaSr')}
            />
            <p className="mt-8 text-[15px] font-bold uppercase leading-5 tracking-[0.05em] text-[#79b2e9]">{t('footer.sigaNos')}</p>
            <div className="mt-3.5 flex items-center gap-x-5">
              {REDES.map(({ nome, url, icone: Icone }) => (
                <a key={nome} href={url} target="_blank" rel="noreferrer" aria-label={nome} className={`transition-colors hover:text-[#79b2e9] ${FOCO}`}>
                  <Icone className="h-[26px] w-[26px]" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          {/* Últimas notícias */}
          <div>
            <h3 className="text-xl font-bold leading-7">{t('footer.ultimasNoticias')}</h3>
            {latestPosts.length ? (
              <ul className="mt-1.5 divide-y divide-white/60 md:divide-[#4f6579]">
                {latestPosts.map(post => (
                  <li key={post.id}>
                    <Link
                      to={`/blog/${post.ref || post.id}`}
                      className={`group flex items-center gap-3.5 py-2.5 text-sm leading-5 text-gray-100 md:gap-4 md:text-[15px] md:leading-[21px] transition-colors hover:text-[#79b2e9] ${FOCO}`}
                    >
                      <ArrowRight
                        aria-hidden="true"
                        className="h-[18px] w-[18px] flex-none text-[#79b2e9] transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                      />
                      <span>{tRow(post, 'title')}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-gray-400">{t('footer.aCarregar')}</p>
            )}
          </div>

          {/* Newsletter */}
          <div className="md:col-span-2 lg:col-span-1">
            <h3 className="text-xl font-bold leading-7">{t('footer.newsletterTitulo')}</h3>

            <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 gap-2.5 md:mt-5 md:grid-cols-2 md:gap-3.5">
              <input
                name="nome"
                placeholder={t('footer.nome')}
                required
                value={newsletterData.nome}
                onChange={handleChange}
                className={CAMPO}
              />

              <input
                name="apelido"
                placeholder={t('footer.apelido')}
                value={newsletterData.apelido}
                onChange={handleChange}
                className={CAMPO}
              />

              <input
                name="email"
                type="email"
                placeholder={t('footer.email')}
                required
                value={newsletterData.email}
                onChange={handleChange}
                className={`${CAMPO} md:col-span-2`}
              />

              {submitStatus === 'success' && (
                <p className="text-sm text-green-400 md:col-span-2">
                  {t('footer.sucesso')}
                </p>
              )}

              {submitStatus === 'error' && (
                <p className="text-sm text-red-300 md:col-span-2">
                  {t('footer.erro')}
                </p>
              )}

              <button
                disabled={isSubmitting}
                className="mt-1.5 h-11 rounded-md bg-[#79b2e9] text-base font-bold text-white transition-colors hover:bg-[#5d9fdd] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:col-span-2 md:mt-0 lg:h-[42px]"
              >
                {isSubmitting ? t('footer.aEnviar') : t('footer.subscrever')}
              </button>
            </form>
          </div>
        </div>

        {/* Por baixo da linha: o logótipo (menos no telemóvel) e a informação legal. No computador, a informação legal afasta-se da direita enquanto o
            botão flutuante de contacto lhe ficar por cima (abaixo de 1420 px de largura). */}
        <div className="mt-8 flex flex-col items-center gap-8 border-t border-white/80 pt-5 md:mt-11 md:border-[#5f7689] md:pt-9 lg:flex-row lg:justify-between lg:gap-6">
          <img
            src="/G.png"
            width={1356}
            height={322}
            loading="lazy"
            className="hidden h-auto w-64 flex-none cursor-pointer md:block lg:w-[236px] xl:w-[308px]"
            onClick={() => window.open('https://www.instagram.com/globalead.pt/', '_blank')}
            alt="Globalead Logo"
          />

          <div className="text-center text-[clamp(11px,3.1vw,13px)] leading-[25px] text-gray-200 md:text-sm md:leading-[26px] lg:pr-[72px] lg:text-right xl:text-[15px] min-[1420px]:pr-0">
            {/* Identificação legal da empresa. No telemóvel, a letra ajusta-se à largura do ecrã para a linha não partir; se
                partir, cada parte fica inteira e a quebra só cai depois de um "·". */}
            <p>
              <span className="whitespace-nowrap">Globalead Portugal</span>&nbsp;·{' '}
              <span className="whitespace-nowrap">NIPC 519632583</span>&nbsp;·{' '}
              <span className="whitespace-nowrap">{t('footer.licencaAmi')} 28058</span>
            </p>

            {/* Ligações legais: no telemóvel, duas em cada linha, com um ponto no meio; no computador, as quatro seguidas */}
            <div className="flex flex-col items-center md:flex-row md:justify-center md:gap-x-4 lg:justify-end xl:gap-x-5">
              <span className="whitespace-nowrap md:contents">
                <Link to="/politica-privacidade" className="hover:text-white hover:underline">
                  {t('footer.politicaPrivacidade')}
                </Link>
                <span aria-hidden="true" className="mx-1.5 md:hidden">·</span>
                <Link to="/termos-condicoes" className="hover:text-white hover:underline">
                  {t('footer.termosCondicoes')}
                </Link>
              </span>
              <span className="whitespace-nowrap md:contents">
                <Link to="/resolucao-litigios" className="hover:text-white hover:underline">
                  {t('footer.resolucaoLitigios')}
                </Link>
                <span aria-hidden="true" className="mx-1.5 md:hidden">·</span>
                <a
                  href="https://www.livroreclamacoes.pt/Inicio/"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-white hover:underline"
                >
                  {t('footer.livroReclamacoes')}
                </a>
              </span>
            </div>

            <p>
              © 2026 <a href="https://crm.globalead.pt/admin/" className="cursor-default text-inherit no-underline" style={{ textDecoration: 'none' }}>Globalead</a> Portugal · {t('footer.direitos')}
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;