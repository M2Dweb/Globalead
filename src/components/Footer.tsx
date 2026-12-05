import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Facebook, Instagram, Linkedin } from 'lucide-react';
import {
  FaTiktok,
  FaYoutube,
  FaTelegramPlane,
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
// Largura: a do logótipo por cima (256 px no telemóvel, até 320 px no
// computador), como a morada que estava aqui antes (pedido do Carlos, 02/12).
// Entre 768 e 1023 px a coluna só tem ~213 px: ícone e letra mais pequenos
// para «Sala 1» não passar para outra linha.
const VisiteNos: React.FC<{ titulo: string; verNoMapa: string; verNoMapaSr: string }> = ({
  titulo,
  verNoMapa,
  verNoMapaSr,
}) => (
  <div className="flex w-64 md:w-full md:max-w-xs items-start gap-3 md:gap-2 lg:gap-4 text-left">
    <div
      className="flex h-10 w-10 md:h-8 md:w-8 lg:h-12 lg:w-12 shrink-0 items-center justify-center rounded-full border border-[#79b2e9]/40 bg-[#79b2e9]/10 text-[#79b2e9]"
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5 md:h-4 md:w-4 lg:h-6 lg:w-6">
        <path
          d="M12 21C12 21 19 15.3 19 9.5C19 5.36 15.87 2 12 2C8.13 2 5 5.36 5 9.5C5 15.3 12 21 12 21Z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="9.5" r="2.5" stroke="currentColor" strokeWidth="1.8" />
      </svg>
    </div>
    <div className="min-w-0">
      <p className="text-xs lg:text-sm font-semibold uppercase tracking-[0.15em] text-[#79b2e9]">
        {titulo}
      </p>
      <address className="mt-1 not-italic text-sm leading-6 md:text-xs md:leading-5 lg:text-base lg:leading-7 xl:text-lg text-gray-300">
        Rua Dom Pedro V, 1070, Sala 1
        <br />
        4785-308 Trofa, Portugal
      </address>
      <a
        href={MAPA_ESCRITORIO}
        target="_blank"
        rel="noopener noreferrer"
        className="group mt-2 inline-flex items-center gap-1.5 text-sm lg:text-base font-semibold text-white hover:text-[#79b2e9] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#79b2e9] rounded-sm"
      >
        {verNoMapa}
        <span aria-hidden="true" className="transition-transform group-hover:translate-x-1 motion-reduce:transition-none">
          →
        </span>
        <span className="sr-only"> — {verNoMapaSr}</span>
      </a>
    </div>
  </div>
);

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
    <footer className="bg-gray-900 text-white">
      {/* pb-24 no telemóvel: no fim da página, o botão flutuante de contacto
          (StickyCtaButton) tapava as últimas linhas do rodapé. */}
      <div className="max-w-7xl mx-auto px-4 pt-12 pb-24 md:pb-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">

          {/* Redes sociais - SECÇÃO ESQUERDA (VISÍVEL APENAS NO DESKTOP).
              Encostada ao topo (pedido do Carlos, 30/11), com a morada por baixo. */}
          <div className="hidden md:flex flex-col justify-start items-center gap-6">
            <div className="w-full max-w-xs">
              <img
                src="/G.png"
                className="w-full h-full object-contain cursor-pointer"
                onClick={() => window.open('https://www.instagram.com/globalead.pt/', '_blank')}
                alt="Globalead Logo"
              />
            </div>

            {/* ÍCONES CENTRADOS VERTICALMENTE EM RELAÇÃO À LOGO */}
            <div className="flex space-x-4">
              <a href="https://www.facebook.com/globalead.pt" target="_blank" rel="noreferrer">
                <Facebook className="h-6 w-6 hover:text-[#79b2e9]" />
              </a>
              <a href="https://www.instagram.com/globalead.pt/" target="_blank" rel="noreferrer">
                <Instagram className="h-6 w-6 hover:text-[#79b2e9]" />
              </a>
              <a href="https://www.linkedin.com/company/globalead/" target="_blank" rel="noreferrer">
                <Linkedin className="h-6 w-6 hover:text-[#79b2e9]" />
              </a>
              <a href="https://www.tiktok.com/@globalead.pt" target="_blank" rel="noreferrer">
                <FaTiktok className="h-6 w-6 hover:text-[#79b2e9]" />
              </a>
              <a href="https://www.youtube.com/channel/UCL2Dk6vnNF6HngFlc4enKDQ" target="_blank" rel="noreferrer">
                <FaYoutube className="h-6 w-6 hover:text-[#79b2e9]" />
              </a>
              <a href="https://t.me/globaleadportugal" target="_blank" rel="noreferrer">
                <FaTelegramPlane className="h-6 w-6 hover:text-[#79b2e9]" />
              </a>
              <a href="https://api.whatsapp.com/send?phone=351910647620" target="_blank" rel="noreferrer">
                <FaWhatsapp className="h-6 w-6 hover:text-[#79b2e9]" />
              </a>
            </div>

            <VisiteNos
              titulo={t('footer.visiteNos')}
              verNoMapa={t('footer.verNoMapa')}
              verNoMapaSr={t('footer.verNoMapaSr')}
            />
          </div>

          {/* Últimas notícias - CENTRALIZADO VERTICALMENTE */}
          <div className="flex flex-col justify-center text-center">
            <h3 className="text-xl font-bold mb-5">{t('footer.ultimasNoticias')}</h3>
            <div className="space-y-3">
              {latestPosts.length ? (
                latestPosts.map(post => (
                  <Link
                    key={post.id}
                    to={`/blog/${post.ref || post.id}`}
                    className="block hover:text-[#79b2e9]"
                  >
                    • {tRow(post, 'title')}
                  </Link>
                ))
              ) : (
                <p className="text-gray-400 text-sm">{t('footer.aCarregar')}</p>
              )}
            </div>
          </div>

          {/* Newsletter - CENTRALIZADO VERTICALMENTE */}
          <div className="flex flex-col justify-center text-center">
            <h3 className="text-xl font-bold mb-6">
              {t('footer.newsletterTitulo')}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-3">
              <input
                name="nome"
                placeholder={t('footer.nome')}
                required
                value={newsletterData.nome}
                onChange={handleChange}
                className="w-full px-3 py-2 rounded text-black"
              />

              <input
                name="apelido"
                placeholder={t('footer.apelido')}
                value={newsletterData.apelido}
                onChange={handleChange}
                className="w-full px-3 py-2 rounded text-black"
              />

              <input
                name="email"
                type="email"
                placeholder={t('footer.email')}
                required
                value={newsletterData.email}
                onChange={handleChange}
                className="w-full px-3 py-2 rounded text-black"
              />

              {submitStatus === 'success' && (
                <p className="text-green-500 text-xs">
                  {t('footer.sucesso')}
                </p>
              )}

              {submitStatus === 'error' && (
                <p className="text-red-500 text-xs">
                  {t('footer.erro')}
                </p>
              )}

              <button
                disabled={isSubmitting}
                className="w-full bg-[#79b2e9] hover:bg-[#0d2233] py-2 rounded"
              >
                {isSubmitting ? t('footer.aEnviar') : t('footer.subscrever')}
              </button>
            </form>
          </div>
        </div>

        {/* LINHA DIVISÓRIA (APENAS UMA) */}
        <div className="border-t border-gray-800 mt-8 pt-8"></div>

        {/* Redes Sociais - VISÍVEL APENAS NO MOBILE */}
        <div className="md:hidden">
          {/* LOGO MAIOR EM MOBILE */}
          <div className="flex flex-col items-center gap-6 mb-6">
            <div className="w-64">
              <img
                src="/G.png"
                className="w-full h-full object-contain cursor-pointer"
                onClick={() => window.open('https://www.instagram.com/globalead.pt/', '_blank')}
                alt="Globalead Logo"
              />
            </div>

            {/* ÍCONES ABAIXO DA LINHA NO MOBILE */}
            <div className="flex space-x-6">
              <a href="https://www.facebook.com/globalead.pt" target="_blank" rel="noreferrer">
                <Facebook className="h-7 w-7 hover:text-[#79b2e9]" />
              </a>
              <a href="https://www.instagram.com/globalead.pt/" target="_blank" rel="noreferrer">
                <Instagram className="h-7 w-7 hover:text-[#79b2e9]" />
              </a>
              <a href="https://www.linkedin.com/company/globalead/" target="_blank" rel="noreferrer">
                <Linkedin className="h-7 w-7 hover:text-[#79b2e9]" />
              </a>
              <a href="https://www.tiktok.com/@globalead.pt" target="_blank" rel="noreferrer">
                <FaTiktok className="h-7 w-7 hover:text-[#79b2e9]" />
              </a>
              <a href="https://www.youtube.com/channel/UCL2Dk6vnNF6HngFlc4enKDQ" target="_blank" rel="noreferrer">
                <FaYoutube className="h-7 w-7 hover:text-[#79b2e9]" />
              </a>
              <a href="https://t.me/globaleadportugal" target="_blank" rel="noreferrer">
                <FaTelegramPlane className="h-7 w-7 hover:text-[#79b2e9]" />
              </a>
              <a href="https://api.whatsapp.com/send?phone=351910647620" target="_blank" rel="noreferrer">
                <FaWhatsapp className="h-7 w-7 hover:text-[#79b2e9]" />
              </a>
            </div>

            <VisiteNos
              titulo={t('footer.visiteNos')}
              verNoMapa={t('footer.verNoMapa')}
              verNoMapaSr={t('footer.verNoMapaSr')}
            />
          </div>
        </div>

        {/* Legal — três linhas com o mesmo espaço (curto) entre elas. O espaço
            vem só do line-height, sem margens: assim fica igual também quando
            uma linha parte em duas no telemóvel. */}
        <div className="pt-8 text-center text-sm leading-6 text-gray-400">
          {/* Identificação legal da empresa. No telemóvel a linha parte em
              duas: cada parte fica inteira e a quebra só cai depois de um "·". */}
          <p>
            <span className="whitespace-nowrap">Globalead Portugal</span>&nbsp;·{' '}
            <span className="whitespace-nowrap">NIPC 519632583</span>&nbsp;·{' '}
            <span className="whitespace-nowrap">{t('footer.licencaAmi')} 28058</span>
          </p>

          <div className="flex flex-wrap justify-center gap-x-4">
            <Link to="/politica-privacidade" className="hover:text-white">
              {t('footer.politicaPrivacidade')}
            </Link>
            <Link to="/termos-condicoes" className="hover:text-white">
              {t('footer.termosCondicoes')}
            </Link>
            <Link to="/resolucao-litigios" className="hover:text-white">
              {t('footer.resolucaoLitigios')}
            </Link>
            <a
              href="https://www.livroreclamacoes.pt/Inicio/"
              target="_blank"
              rel="noreferrer"
              className="hover:text-white"
            >
              {t('footer.livroReclamacoes')}
            </a>
          </div>

          <p>
            © 2026 <a href="https://crm.globalead.pt/admin/" className="no-underline text-gray-400 cursor-default" style={{ textDecoration: 'none' }}>Globalead</a> Portugal · {t('footer.direitos')}
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;