import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronRight, Mail, MapPin, Phone } from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';
import { aparecer } from '../lib/aparecer';
import { EMPRESA } from '../lib/empresa';

/**
 * /recrutamento, «Prefere falar primeiro?»: a faixa por baixo do formulário, para quem quer tirar dúvidas antes de se candidatar. Como na página Contactos, o número e o
 * email só aparecem quando a pessoa os pede. São os contactos gerais da Globalead (lib/empresa.ts), exceto os que estiverem preenchidos no editor do CRM (6.3).
 */
export type Contactos = {
  falar_titulo: string; falar_texto: string; contactos_titulo: string; telefone: string; telefone_nota: string; whatsapp: string; email: string; morada: string; direcoes: string;
};

const cheio = (s?: string | null) => (s || '').trim();
const ACAO = 'inline-flex items-center gap-1 rounded-sm text-left text-white transition-colors hover:text-[#9fd0f5] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#83c9ed]';
const Seta: React.FC = () => <ChevronRight className="h-4 w-4 flex-none" aria-hidden="true" />;

const Linha: React.FC<{ icone: React.ReactNode; rotulo: string; children: React.ReactNode }> = ({ icone, rotulo, children }) => (
  <li className="flex items-center justify-between gap-3 py-3.5 md:block md:px-5 md:py-1 md:first:pl-0 md:last:pr-0">
    <p className="flex flex-none items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-white/65">
      <span className="text-[#83c9ed]" aria-hidden="true">{icone}</span>
      {rotulo}
    </p>
    <div className="text-right text-[15px] font-semibold text-white md:mt-1.5 md:text-left">{children}</div>
  </li>
);

/** Um botão que dá lugar ao contacto; o cursor passa para a ligação, para quem usa o teclado ou um leitor de ecrã */
const Revelar: React.FC<{ pedir: string; href: string; children: React.ReactNode }> = ({ pedir, href, children }) => {
  const [aVista, setAVista] = useState(false);
  const ligacao = useRef<HTMLAnchorElement>(null);
  useEffect(() => { if (aVista) ligacao.current?.focus({ preventScroll: true }); }, [aVista]);
  return aVista
    ? <a ref={ligacao} href={href} className={`${ACAO} whitespace-nowrap`}>{children}</a>
    : <button type="button" onClick={() => setAVista(true)} className={`${ACAO} whitespace-nowrap`}>{pedir}<Seta /></button>;
};

const RecrutamentoContactos: React.FC<{ c: Contactos }> = ({ c }) => {
  const numero = (cheio(c.telefone) || EMPRESA.telefone).replace(/\D/g, '').slice(-9);
  const email = cheio(c.email) || EMPRESA.email;
  const morada = cheio(c.morada) || `${EMPRESA.rua}, ${EMPRESA.localidade}`;
  return (
    <motion.div {...aparecer()} className="rc-falar mt-5 grid gap-x-8 gap-y-5 rounded-[18px] border border-white/15 bg-white/[0.06] px-5 py-6 sm:px-7 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-center xl:px-9">
      <div>
        <h3 className="text-lg font-semibold text-white">{cheio(c.contactos_titulo) || c.falar_titulo}</h3>
        {cheio(c.falar_texto) && <p className="mt-1 text-[15px] leading-relaxed text-white/75">{c.falar_texto}</p>}
      </div>
      <ul className="divide-y divide-white/10 border-t border-white/10 md:flex md:divide-x md:divide-y-0 md:border-t-0">
        <Linha icone={<FaWhatsapp className="h-4 w-4" />} rotulo="WhatsApp">
          <a href={`https://wa.me/351${numero}`} target="_blank" rel="noopener noreferrer" className={`${ACAO} min-[344px]:whitespace-nowrap`}>{cheio(c.whatsapp) || 'Enviar mensagem'}<Seta /></a>
        </Linha>
        <Linha icone={<Phone className="h-4 w-4" />} rotulo="Telefone">
          <Revelar pedir="Ver número" href={`tel:+351${numero}`}>{numero.replace(/(\d{3})(?=\d)/g, '$1 ')}</Revelar>
          {cheio(c.telefone_nota) && <p className="mt-0.5 text-xs font-normal text-white/65">{c.telefone_nota}</p>}
        </Linha>
        <Linha icone={<Mail className="h-4 w-4" />} rotulo="Email">
          <Revelar pedir="Ver email" href={`mailto:${email}`}>{email}</Revelar>
        </Linha>
        <Linha icone={<MapPin className="h-4 w-4" />} rotulo="Escritório">
          <p>{morada}</p>
          {cheio(c.direcoes) && (
            <a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(morada)}`} target="_blank" rel="noopener noreferrer" className={`${ACAO} mt-1`}>{c.direcoes}<Seta /></a>
          )}
        </Linha>
      </ul>
    </motion.div>
  );
};

export default RecrutamentoContactos;
