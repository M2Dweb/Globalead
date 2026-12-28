import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, MotionConfig } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  Briefcase, Calendar, Camera, Check, ChevronDown, Clock, FileText, GraduationCap, Handshake, HeartHandshake, Home, KeyRound,
  LayoutDashboard, Mail, MapPin, Megaphone, Paperclip, Phone, Scale, ShieldCheck, Sprout, Star, Target, TrendingUp, Users, X,
  type LucideIcon
} from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';
import { supabase } from '../lib/supabase';
import { imageUrl, onImageCdnError } from '../lib/imageUrl';
import { getTranslated, type TranslatableRow } from '../lib/translations';
import { useConteudoRecrutamento } from '../lib/paginaRecrutamento';
import LoadingSpinner from '../components/LoadingSpinner';
import SEOHead from '../components/SEOHead';
import { DEFAULT_LANG, LANGUAGES, pathForLang, type Lang } from '../i18n/languages';
import { origemDaVisita } from '../lib/origemVisita';
import { aparecer } from '../lib/aparecer';
// 16/12 (pedido do Carlos: «tornar a página dinâmica», como na /sobre): os efeitos do rato são os da /vender e da /sobre
import '../styles/VenderInteracao.css';
import '../styles/SobreInteracao.css';

// Página /recrutamento (v5, 05/12/2026). Os textos e as fotografias são editados no CRM da Globalead (Site globalead.pt ›
// Recrutamento): cada «Guardar e publicar» do CRM aparece logo aqui (tabela site_paginas; src/lib/paginaRecrutamento.ts).
// Sem nada publicado no CRM (ou sem ligação), ficam os de src/data/recrutamento.json, com a mesma forma do editor: a versão 2
// guardada pelo Carlos no CRM, com as mudanças que ele pediu a 05/12 (ferramentas/site/recrutamento_0312/v5/gerar_conteudo_v5.py).
// Trocar uma fotografia, o texto alternativo, o ponto focal ou o tipo de fundo da candidatura = mudar os dados (no editor do
// CRM), nunca o código. Um campo vazio não aparece nem deixa espaço.
// Ordem: 1. topo · 2. porquê a Globalead · 3. oportunidade em aberto · 4. processo de seleção · 5. equipa · 6. candidatura ·
// 7. perguntas frequentes · 8. rodapé (o componente global do site, igual ao das outras páginas).
// O formulário envia a candidatura (com o currículo) diretamente para o CRM da Globalead (área «Recrutamento › Candidaturas»).
// VITE_CANDIDATURA_URL muda o endereço: só para os testes locais, com um servidor falso.

type Foco = { x: number; y: number };
type Imagem = { url: string; alt: string; pc: Foco; tm: Foco };
type Cartao = { icone: string; titulo: string; texto: string };
type Perfil = { titulo: string; texto: string; pontos: string[]; botao: string };
type Formulario = {
  nome_rotulo: string; nome_exemplo: string; telefone_rotulo: string; telefone_exemplo: string; email_rotulo: string;
  email_exemplo: string; concelho_rotulo: string; concelho_exemplo: string; experiencia_rotulo: string; experiencia_exemplo: string;
  experiencias: string[]; instagram_rotulo: string; instagram_exemplo: string; curriculo_rotulo: string; curriculo_botao: string;
  curriculo_nota: string; mensagem_rotulo: string; mensagem_exemplo: string; aceitacao: string; info_complementar: string;
  nota_privacidade: string; newsletter: string; botao: string; recebido_titulo: string; recebido_texto: string;
};
type Conteudo = {
  abertura: { etiqueta: string; titulo: string; texto: string; botao: string; botao2: string; imagem?: Imagem };
  porque: { titulo: string; texto: string; cartoes: Cartao[] };
  funcao: { etiqueta: string; titulo: string; texto: string; regiao: string; perfis: Perfil[] };
  processo: { titulo: string; passos: { titulo: string; texto: string }[] };
  equipa: { titulo: string; texto: string };
  perguntas: { titulo: string; itens: { pergunta: string; resposta: string }[] };
  candidatura: {
    etiqueta: string; titulo: string; texto: string; contactos_titulo: string; telefone: string; telefone_nota: string;
    whatsapp: string; email: string; morada: string; direcoes: string;
  };
  formulario: Formulario;
  // 6.15 e 6.16 do editor: 'padrao' (padrão com o logótipo) ou 'imagem' (fotografia de fundo; sem fotografia, fica o padrão)
  candidatura_fundo?: { tipo: string; imagem?: Imagem };
  // 10. do editor: o título e a descrição no Google
  google?: { titulo: string; descricao: string };
  // a versão do editor do CRM de onde vêm estes textos (vai com cada candidatura, com os textos aceites)
  _origem?: { versao?: number };
};

interface Membro extends TranslatableRow {
  id: string;
  name: string;
  role: string;
  photo_url: string | null;
}

const fotoSrc = (url: string) => imageUrl(url.replace(/^https:\/\/(www\.)?globalead\.pt(?=\/)/, ''));

// Fotografias da equipa com o mesmo enquadramento (2.ª revisão do Carlos, 04/12): proporção 4:5, rosto do mesmo tamanho e
// olhos à mesma altura, sem cortar o cabelo. Só se recorta e amplia a fotografia real que está na Equipa: nada é gerado nem
// alterado. Valores em % do quadro, por ficheiro, medidos em ferramentas/site/recrutamento_0312/v3/enquadramento.py.
// Todas a preto e branco, como na página Sobre (decisão do Carlos, 04/12). Fotografia nova (sem valores aqui): aparece inteira.
const ENQUADRAMENTO: Record<string, { largura: number; esquerda: number; topo: number }> = {
  '1792710042342.jpg': { largura: 106.65, esquerda: -2.48, topo: -1.47 }, // Carlos Gonçalves
  '1793923492906.jpg': { largura: 128.14, esquerda: -9.11, topo: -3.35 }, // Miguel Alves
  '1795810110013.jpg': { largura: 121.76, esquerda: -12.14, topo: -3.57 }, // Sérgio Sousa
  '1793045703009.jpg': { largura: 107.27, esquerda: -6.41, topo: 0 }, // Andreia Simões
  '1792443607633.jpg': { largura: 102.6, esquerda: 0, topo: -2.2 }, // Dinis Sousa
  '1792709868508.jpg': { largura: 120.35, esquerda: -9.65, topo: -3.27 }, // Duarte Vinhas
  '1793649512265.jpg': { largura: 110.17, esquerda: -7.31, topo: -8.81 }, // Samuel Gonçalves
  '1793046175159.jpg': { largura: 107.73, esquerda: -2.54, topo: 0 } // Mariana Gonçalves
};
const enquadramento = (url: string) => ENQUADRAMENTO[url.split('/').pop() || ''];

// Ícones do editor do CRM (REC_ICONES, lucide-react: a biblioteca do site)
const ICONES: Record<string, LucideIcon> = {
  'graduation-cap': GraduationCap, target: Target, camera: Camera, 'layout-dashboard': LayoutDashboard, scale: Scale,
  handshake: Handshake, briefcase: Briefcase, sprout: Sprout, users: Users, 'map-pin': MapPin, clock: Clock, star: Star,
  megaphone: Megaphone, 'file-text': FileText, home: Home, 'trending-up': TrendingUp, 'shield-check': ShieldCheck,
  'heart-handshake': HeartHandshake, 'key-round': KeyRound, phone: Phone, calendar: Calendar
};
const Icone: React.FC<{ nome: string; className: string }> = ({ nome, className }) => {
  const I = ICONES[nome] || Star;
  return <I className={className} aria-hidden="true" />;
};
// O ícone que a página /imoveis usava nos cartões «O melhor negócio para o seu imóvel começa aqui» (já retirados): lucide-react,
// h-12 w-12 (48 × 48 px), traço de origem (2), azul #79b2e9, em SVG. O mesmo em todos os ícones grandes desta página.
const ICONE_IMOVEIS = 'h-12 w-12 text-[#79b2e9]';

const tem = (s?: string | null) => !!(s && s.trim());
const temImagem = (i?: Imagem): i is Imagem => !!(i && tem(i.url));
const posicao = (f?: Foco) => `${f ? f.x : 50}% ${f ? f.y : 50}%`;

// Uma palavra com hífen nunca parte no hífen: «conhecer-nos?» ou «focar-se» passam inteiras para a linha seguinte
// (em vez de «conhecer-» / «nos?»). Vale para os títulos e para os parágrafos.
const SemPartir: React.FC<{ texto: string }> = ({ texto }) => (
  <>
    {texto.split(/(\s+)/).map((p, i) =>
      /\S-\S/.test(p) ? <span key={i} className="whitespace-nowrap">{p}</span> : <React.Fragment key={i}>{p}</React.Fragment>
    )}
  </>
);

// Texto do editor: uma linha em branco separa parágrafos; uma quebra simples fica como quebra de linha
const Paragrafos: React.FC<{ texto: string; className?: string; classeP?: string }> = ({ texto, className = '', classeP = '' }) => {
  const ps = texto.split(/\n{2,}/).map(p => p.trim()).filter(Boolean);
  if (!ps.length) return null;
  return (
    <div className={`space-y-3 ${className}`}>
      {ps.map((p, i) => (
        <p key={i} className={classeP}>
          {p.split('\n').map((l, j) => (
            <React.Fragment key={j}>
              {j > 0 && <br />}
              <SemPartir texto={l} />
            </React.Fragment>
          ))}
        </p>
      ))}
    </div>
  );
};

const tituloSeccao = 'text-3xl font-bold text-gray-900 md:text-4xl';
const FORMULARIO = '#formulario-candidatura';

// Topo: azul-escuro intenso atrás do texto, cada vez mais transparente a caminho da fotografia (sem linha entre os dois:
// o gradiente começa com a cor do fundo). Do meio para a direita a fotografia fica com as cores naturais.
const AZUL_TOPO = '#0d2233';
const GRADIENTE_TOPO_PC =
  'linear-gradient(90deg, #0d2233 0%, rgba(13,34,51,0.96) 10%, rgba(13,34,51,0.86) 20%, rgba(13,34,51,0.66) 31%, ' +
  'rgba(13,34,51,0.42) 42%, rgba(13,34,51,0.2) 53%, rgba(13,34,51,0.06) 62%, rgba(13,34,51,0) 70%)';
const GRADIENTE_TOPO_TM =
  'linear-gradient(180deg, #0d2233 0%, rgba(13,34,51,0.82) 12%, rgba(13,34,51,0.45) 28%, rgba(13,34,51,0.14) 42%, rgba(13,34,51,0) 55%)';

// Padrão com o símbolo da Globalead (pedido do Carlos, 05/12): o símbolo repetido, alternando dois tons (um ligeiramente mais
// claro e outro ligeiramente mais escuro do que o azul), com opacidade baixa (public/fotos/recrutamento/padrao-globalead.svg,
// feito em ferramentas/site/recrutamento_0312/v5/padrao/). «space»: só símbolos inteiros, nenhum cortado nas margens; mais
// pequeno no telemóvel. Fica só no azul: os cartões brancos tapam-no.
const PadraoLogo: React.FC = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 -z-10 bg-[url('/fotos/recrutamento/padrao-globalead.svg')] bg-[length:120px_120px] bg-repeat-space md:bg-[length:160px_160px]"
  />
);

// Candidatura com fotografia de fundo (escolha no editor do CRM, 6.15): cobre a secção toda (também a mensagem depois do
// envio), com o ponto focal do computador e o do telemóvel e uma camada azul-escura por cima, para o texto se ler bem.
// Decorativa (sem texto alternativo). Sem fotografia, a secção fica com o padrão.
const CAMADA_FUNDO_PC = 'linear-gradient(90deg, rgba(10,45,73,0.94) 0%, rgba(10,45,73,0.86) 38%, rgba(10,45,73,0.78) 100%)';
const CAMADA_FUNDO_TM = 'rgba(10,45,73,0.86)';
const FundoImagem: React.FC<{ im: Imagem }> = ({ im }) => (
  <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
    <img
      src={imageUrl(im.url)}
      onError={onImageCdnError}
      alt=""
      loading="lazy"
      decoding="async"
      className="h-full w-full object-cover object-[var(--foco-tm)] lg:object-[var(--foco-pc)]"
      style={{ '--foco-pc': posicao(im.pc), '--foco-tm': posicao(im.tm) } as React.CSSProperties}
    />
    <div className="absolute -inset-px lg:hidden" style={{ background: CAMADA_FUNDO_TM }} />
    <div className="absolute -inset-px hidden lg:block" style={{ background: CAMADA_FUNDO_PC }} />
  </div>
);

// Percurso da candidatura (pedido do Carlos, 05/12): de que botão veio a pessoa. Grava-se com a candidatura, ao lado da
// experiência (não a substitui). O último clique conta; sem clique, «Acesso direto». Fica no estado da página e nesta visita
// (sessionStorage, para não se perder se a página recarregar) e apaga-se depois de a candidatura ser recebida.
const PERCURSOS = ['Já tenho experiência', 'Quero começar'];
const ACESSO_DIRETO = 'Acesso direto';
const CHAVE_PERCURSO = 'globalead_recrutamento_percurso';
const lerPercurso = () => {
  try {
    const v = sessionStorage.getItem(CHAVE_PERCURSO);
    return v && PERCURSOS.includes(v) ? v : ACESSO_DIRETO;
  } catch {
    return ACESSO_DIRETO;
  }
};
const guardarPercurso = (v: string | null) => {
  try {
    if (v) sessionStorage.setItem(CHAVE_PERCURSO, v);
    else sessionStorage.removeItem(CHAVE_PERCURSO);
  } catch {
    // sessionStorage bloqueado: o percurso fica só no estado da página
  }
};

// O aspeto dos campos é o do formulário da /vender (VenderForm.tsx)
const labelClass = 'block text-[12px] font-semibold uppercase tracking-[0.06em] text-[#50626f]';
const fieldClass = (erro?: boolean) =>
  'mt-2 w-full min-h-[50px] rounded-[10px] border bg-white px-3.5 py-3 text-[15px] text-[#102535] placeholder-[#8b979e] ' +
  'transition-[border-color,box-shadow] duration-200 focus:outline-none focus:ring-[3px] ' +
  (erro ? 'border-[#d92d20] focus:border-[#d92d20] focus:ring-[#d92d20]/15' : 'border-[#d8e0e5] focus:border-[#479fd0] focus:ring-[#479fd0]/[0.12]');
const erroClass = 'mt-1.5 text-[13px] leading-snug text-[#b42318]';
const botaoEscuro =
  'flex min-h-[52px] w-full items-center justify-center rounded-full bg-[#0a2d49] px-6 text-[15px] font-bold text-white ' +
  'transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-[#123c5c] ' +
  'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#479fd0]';

// ---------- Formulário de candidatura ----------
type Campo = 'nome' | 'telefone' | 'email' | 'concelho' | 'experiencia' | 'instagram' | 'curriculo' | 'mensagem' | 'aceita';
type Erros = Partial<Record<Campo, string>>;
// a ordem do formulário: é o primeiro campo com erro que recebe o cursor
const ORDEM: [Campo, string][] = [
  ['nome', 'rc-nome'], ['telefone', 'rc-telefone'], ['email', 'rc-email'], ['concelho', 'rc-concelho'],
  ['experiencia', 'rc-experiencia'], ['instagram', 'rc-instagram'], ['curriculo', 'rc-curriculo'], ['mensagem', 'rc-mensagem'],
  ['aceita', 'rc-aceita']
];
const MAX_CV = 5 * 1024 * 1024;
// @utilizador, utilizador, instagram.com/utilizador ou https://www.instagram.com/utilizador/
const INSTAGRAM = /^(?:@?[a-z0-9._]{1,30}|(?:https?:\/\/)?(?:www\.)?instagram\.com\/[a-z0-9._]{1,30}\/?(?:\?\S*)?)$/i;

// Para onde vai a candidatura: o CRM da Globalead (endereço próprio, sem login, que só aceita este envio)
const ENDERECO_CANDIDATURA = (import.meta.env.VITE_CANDIDATURA_URL as string | undefined) || 'https://crm.globalead.pt/candidatura';
// o campo de que o CRM se queixa → o campo do formulário (que recebe a mensagem e o cursor)
const CAMPO_DO_SERVIDOR: Record<string, Campo> = {
  nome: 'nome', telefone: 'telefone', email: 'email', concelho: 'concelho', experiencia: 'experiencia', instagram: 'instagram',
  cv: 'curriculo', mensagem: 'mensagem', aceita_dados: 'aceita'
};
// identificador do envio: repetir o mesmo envio (por exemplo, a rede falhou depois de o CRM o receber) não cria duas candidaturas
const novoPedidoId = () => {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  } catch {
    // sem crypto.randomUUID (endereço sem https)
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}-${Math.random().toString(36).slice(2, 12)}`;
};
// Todos os campos são obrigatórios (só a newsletter não): «(opcional)» nunca aparece no nome de um campo
const rotulo = (s: string) => s.replace(/\s*\((?:opcional|facultativo)\)\s*$/i, '');

// «Política de Privacidade» dentro do texto da aceitação passa a ligação (abre noutro separador: o formulário não se perde)
const comLigacaoPrivacidade = (texto: string) => {
  const m = /pol[ií]tica de privacidade/i.exec(texto);
  if (!m) return texto;
  return (
    <>
      {texto.slice(0, m.index)}
      <Link to="/politica-privacidade" target="_blank" rel="noopener noreferrer" className="font-medium underline underline-offset-2 hover:text-[#0a2d49]">
        {m[0]}
      </Link>
      {texto.slice(m.index + m[0].length)}
    </>
  );
};

const tamanho = (b: number) => (b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

// versaoTextos: a versão do editor do CRM de onde vêm os textos desta página (vai com a candidatura, com os textos aceites)
const FormularioCandidatura: React.FC<{ f: Formulario; versaoTextos: string; percurso: string; aoReceber: () => void }> = ({ f, versaoTextos, percurso, aoReceber }) => {
  const [enviado, setEnviado] = useState(false);
  const [v, setV] = useState({ nome: '', telefone: '', email: '', concelho: '', experiencia: '', instagram: '', mensagem: '' });
  const [cv, setCv] = useState<File | null>(null);
  const [aceita, setAceita] = useState(false);
  const [newsletter, setNewsletter] = useState(false);
  const [erros, setErros] = useState<Erros>({});
  const [aEnviar, setAEnviar] = useState(false);
  const [erroEnvio, setErroEnvio] = useState('');
  const pedidoId = useRef('');
  const empresaRef = useRef<HTMLInputElement>(null);
  const recebidoRef = useRef<HTMLDivElement>(null);
  const cvRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (enviado) recebidoRef.current?.focus(); }, [enviado]);

  const limpar = (campo: Campo) => setErros(e => { if (!e[campo]) return e; const n = { ...e }; delete n[campo]; return n; });
  const mudar = (campo: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const valor = e.target.value;
    setV(x => ({ ...x, [campo]: valor }));
    limpar(campo);
  };

  const erroCv = (file: File | null): string | undefined => {
    if (!file) return 'Anexe o seu currículo em PDF (até 5 MB).';
    if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) return 'O currículo tem de ser um ficheiro PDF.';
    if (file.size > MAX_CV) return 'O currículo tem mais de 5 MB. Escolha um ficheiro mais pequeno.';
    return undefined;
  };

  const validar = (): Erros => {
    const e: Erros = {};
    const tel = v.telefone.replace(/[\s().-]/g, '');
    if (!tem(v.nome)) e.nome = 'Indique o seu nome.';
    if (!tem(v.telefone)) e.telefone = 'Indique o seu telefone.';
    else if (!/^\+?\d{9,15}$/.test(tel)) e.telefone = 'Indique um número de telefone válido.';
    if (!tem(v.email)) e.email = 'Indique o seu email.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) e.email = 'Indique um email válido (ex.: nome@email.pt).';
    if (!tem(v.concelho)) e.concelho = 'Indique o concelho onde vive.';
    if (!tem(v.experiencia)) e.experiencia = 'Escolha a sua experiência no setor imobiliário.';
    if (!tem(v.instagram)) e.instagram = 'Indique o seu Instagram.';
    else if (!INSTAGRAM.test(v.instagram.trim())) e.instagram = 'Indique o nome de utilizador (ex.: @utilizador) ou a ligação do seu perfil.';
    const c = erroCv(cv);
    if (c) e.curriculo = c;
    if (!tem(v.mensagem)) e.mensagem = 'Escreva a sua mensagem.';
    if (!aceita) e.aceita = 'Para enviar a candidatura, tem de aceitar a Política de Privacidade.';
    return e;
  };

  const focar = (campo: Campo) => {
    const x = ORDEM.find(([c]) => c === campo);
    if (x) document.getElementById(x[1])?.focus();
  };

  // Só envia com todos os campos preenchidos (falta um: nada é enviado, a mensagem aparece junto ao campo e o cursor vai para o
  // primeiro que falta). Vai tudo num só pedido para o CRM: os dados, o currículo, o percurso e as autorizações com os textos
  // mostrados e a versão desses textos (a data e a hora são as do servidor, na receção).
  const enviar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (aEnviar) return;
    const e = validar();
    setErros(e);
    setErroEnvio('');
    const primeiro = ORDEM.find(([campo]) => e[campo]);
    if (primeiro || !cv) {
      if (primeiro) document.getElementById(primeiro[1])?.focus();
      return;
    }
    if (!pedidoId.current) pedidoId.current = novoPedidoId();
    const d = new FormData();
    d.append('pedido_id', pedidoId.current);
    d.append('nome', v.nome.trim());
    d.append('telefone', v.telefone.trim());
    d.append('email', v.email.trim());
    d.append('concelho', v.concelho.trim());
    d.append('experiencia', v.experiencia);
    d.append('instagram', v.instagram.trim());
    d.append('mensagem', v.mensagem.trim());
    d.append('percurso', percurso);
    d.append('aceita_dados', 'sim');
    d.append('aceita_dados_texto', f.aceitacao);
    d.append('newsletter', newsletter ? 'sim' : 'nao');
    d.append('newsletter_texto', f.newsletter);
    d.append('textos_versao', versaoTextos);
    d.append('pagina', window.location.pathname);
    d.append('origem', JSON.stringify(origemDaVisita() || {}));
    d.append('empresa', empresaRef.current?.value || '');
    d.append('cv', cv, cv.name);
    setAEnviar(true);
    try {
      const r = await fetch(ENDERECO_CANDIDATURA, { method: 'POST', body: d });
      let j: { ok?: boolean; erro?: string; campo?: string } = {};
      try {
        j = await r.json();
      } catch {
        // resposta sem JSON
      }
      if (r.ok && j.ok) {
        pedidoId.current = '';
        aoReceber();
        setEnviado(true);
        return;
      }
      const campo = CAMPO_DO_SERVIDOR[j.campo || ''];
      if (campo && j.erro) {
        setErros({ [campo]: j.erro });
        focar(campo);
      } else {
        setErroEnvio(j.erro || 'Não foi possível enviar a candidatura. Tente novamente dentro de alguns minutos.');
      }
    } catch {
      setErroEnvio('Não foi possível enviar a candidatura. Verifique a ligação à internet e tente novamente.');
    } finally {
      setAEnviar(false);
    }
  };

  const escolherCv = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = (e.target.files || [])[0] || null;
    setCv(file);
    if (file) {
      const erro = erroCv(file);
      setErros(x => {
        const n = { ...x };
        if (erro) n.curriculo = erro;
        else delete n.curriculo;
        return n;
      });
    }
  };
  const tirarCv = () => {
    setCv(null);
    if (cvRef.current) cvRef.current.value = '';
    cvRef.current?.focus();
  };

  const texto = (id: string, campo: 'nome' | 'telefone' | 'email' | 'concelho' | 'instagram', nome: string, extra: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div>
      <label htmlFor={id} className={labelClass}>{rotulo(nome)} *</label>
      <input
        id={id}
        name={campo}
        value={v[campo]}
        onChange={mudar(campo)}
        aria-required="true"
        aria-invalid={erros[campo] ? true : undefined}
        aria-describedby={erros[campo] ? `${id}-erro` : undefined}
        className={fieldClass(!!erros[campo])}
        {...extra}
      />
      {erros[campo] && <p id={`${id}-erro`} className={erroClass}>{erros[campo]}</p>}
    </div>
  );

  const caixa = (id: string, marcado: boolean, mudarCaixa: (x: boolean) => void, conteudo: React.ReactNode, erro?: string, obrigatoria = false) => (
    <div>
      <label htmlFor={id} className="flex cursor-pointer items-start gap-3">
        <input
          id={id}
          type="checkbox"
          checked={marcado}
          onChange={e => mudarCaixa(e.target.checked)}
          aria-required={obrigatoria ? 'true' : undefined}
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? `${id}-erro` : undefined}
          className="mt-[3px] h-[18px] w-[18px] min-w-[18px] accent-[#0a2d49]"
        />
        <span className="text-[15px] leading-[1.55] text-[#243b4c]">{conteudo}</span>
      </label>
      {erro && <p id={`${id}-erro`} className={`${erroClass} pl-[30px]`}>{erro}</p>}
    </div>
  );

  return (
    <div id="formulario-candidatura" data-nosnippet tabIndex={-1} className="scroll-mt-24 rounded-[18px] bg-[#fbfbfa] p-5 text-[#102535] outline-none sm:rounded-[22px] sm:p-8">
      {enviado ? (
        <div ref={recebidoRef} tabIndex={-1} className="py-8 outline-none" aria-live="polite">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#79b2e9] text-white">
            <Check className="h-6 w-6" aria-hidden="true" />
          </span>
          <h3 className="mt-5 text-xl font-bold text-[#0a2d49]">{f.recebido_titulo}</h3>
          {tem(f.recebido_texto) && <Paragrafos texto={f.recebido_texto} className="mt-2 max-w-[480px]" classeP="text-[15px] leading-relaxed text-[#50626f]" />}
        </div>
      ) : (
        <form onSubmit={enviar} noValidate aria-label="Formulário de candidatura" className="relative">
          {/* campo que as pessoas não veem (só os robôs o preenchem): com ele preenchido, o CRM não grava nada */}
          <div aria-hidden="true" className="absolute -left-[9999px] top-0 h-px w-px overflow-hidden">
            <label htmlFor="rc-empresa">Empresa</label>
            <input ref={empresaRef} id="rc-empresa" type="text" name="empresa" tabIndex={-1} autoComplete="off" defaultValue="" />
          </div>
          <div className="grid grid-cols-1 gap-x-5 gap-y-5 md:grid-cols-2">
            {texto('rc-nome', 'nome', f.nome_rotulo, { type: 'text', autoComplete: 'name', placeholder: f.nome_exemplo, maxLength: 120 })}
            {texto('rc-telefone', 'telefone', f.telefone_rotulo, { type: 'tel', autoComplete: 'tel', inputMode: 'tel', placeholder: f.telefone_exemplo, maxLength: 40 })}
            {texto('rc-email', 'email', f.email_rotulo, { type: 'email', autoComplete: 'email', placeholder: f.email_exemplo, maxLength: 200 })}
            {texto('rc-concelho', 'concelho', f.concelho_rotulo, { type: 'text', autoComplete: 'address-level2', placeholder: f.concelho_exemplo, maxLength: 80 })}

            <div>
              <label htmlFor="rc-experiencia" className={labelClass}>{rotulo(f.experiencia_rotulo)} *</label>
              <div className="relative">
                <select
                  id="rc-experiencia"
                  name="experiencia"
                  value={v.experiencia}
                  onChange={mudar('experiencia')}
                  aria-required="true"
                  aria-invalid={erros.experiencia ? true : undefined}
                  aria-describedby={erros.experiencia ? 'rc-experiencia-erro' : undefined}
                  className={`${fieldClass(!!erros.experiencia)} cursor-pointer appearance-none pr-10 ${v.experiencia ? '' : 'text-[#8b979e]'}`}
                >
                  <option value="" disabled>{f.experiencia_exemplo}</option>
                  {f.experiencias.filter(tem).map(o => (
                    <option key={o} value={o} className="text-[#102535]">{o}</option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 mt-1 h-4 w-4 -translate-y-1/2 text-[#50626f]" aria-hidden="true" />
              </div>
              {erros.experiencia && <p id="rc-experiencia-erro" className={erroClass}>{erros.experiencia}</p>}
            </div>
            {texto('rc-instagram', 'instagram', f.instagram_rotulo, { type: 'text', autoComplete: 'off', autoCapitalize: 'none', spellCheck: false, placeholder: f.instagram_exemplo, maxLength: 120 })}

            <div className="md:col-span-2">
              <span id="rc-curriculo-rotulo" className={labelClass}>{rotulo(f.curriculo_rotulo)} *</span>
              <div
                className={`mt-2 flex min-h-[50px] items-center gap-2.5 rounded-[10px] border border-dashed bg-white px-3.5 text-[15px] text-[#50626f] transition-[border-color,box-shadow] focus-within:border-[#479fd0] focus-within:ring-[3px] focus-within:ring-[#479fd0]/[0.12] ${
                  erros.curriculo ? 'border-[#d92d20]' : 'border-[#b9c6cf] hover:border-[#479fd0]'
                }`}
              >
                <label htmlFor="rc-curriculo" className="flex min-h-[48px] min-w-0 flex-1 cursor-pointer items-center gap-2.5">
                  <Paperclip className="h-4 w-4 flex-none text-[#479fd0]" aria-hidden="true" />
                  {cv ? (
                    <span className="min-w-0 truncate text-[#102535]">
                      {cv.name} <span className="text-[13px] text-[#8b979e]">({tamanho(cv.size)})</span>
                    </span>
                  ) : (
                    <span>
                      {f.curriculo_botao} <span className="text-[13px] text-[#8b979e]">{f.curriculo_nota}</span>
                    </span>
                  )}
                </label>
                <input
                  ref={cvRef}
                  id="rc-curriculo"
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={escolherCv}
                  aria-required="true"
                  aria-labelledby="rc-curriculo-rotulo"
                  aria-invalid={erros.curriculo ? true : undefined}
                  aria-describedby={erros.curriculo ? 'rc-curriculo-erro' : undefined}
                  className="sr-only"
                />
                {cv && (
                  <button type="button" onClick={tirarCv} className="flex h-8 w-8 flex-none items-center justify-center rounded-full text-[#50626f] hover:bg-[#eef2f5] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#479fd0]" aria-label="Retirar o currículo">
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
              {erros.curriculo && <p id="rc-curriculo-erro" className={erroClass}>{erros.curriculo}</p>}
            </div>

            <div className="md:col-span-2">
              <label htmlFor="rc-mensagem" className={labelClass}>{rotulo(f.mensagem_rotulo)} *</label>
              <textarea
                id="rc-mensagem"
                name="mensagem"
                rows={4}
                value={v.mensagem}
                onChange={mudar('mensagem')}
                maxLength={2000}
                placeholder={f.mensagem_exemplo}
                aria-required="true"
                aria-invalid={erros.mensagem ? true : undefined}
                aria-describedby={erros.mensagem ? 'rc-mensagem-erro' : undefined}
                className={`${fieldClass(!!erros.mensagem)} min-h-[120px] resize-y`}
              />
              {erros.mensagem && <p id="rc-mensagem-erro" className={erroClass}>{erros.mensagem}</p>}
            </div>
          </div>

          {/* Em baixo, a toda a largura do formulário: a autorização obrigatória, as informações e a autorização da newsletter
              (separada e facultativa), umas por baixo das outras, com os textos completos. Depois, o botão de envio centrado
              (no telemóvel, a toda a largura). */}
          <div className="mt-7 border-t border-[#e3e8eb] pt-6">
            <div className="flex flex-col gap-4">
              {caixa('rc-aceita', aceita, x => { setAceita(x); if (x) limpar('aceita'); }, <>{comLigacaoPrivacidade(f.aceitacao)} *</>, erros.aceita, true)}
              {tem(f.info_complementar) && <p className="text-[14px] leading-[1.6] text-[#50626f]">{f.info_complementar}</p>}
              {tem(f.nota_privacidade) && <p className="text-[14px] leading-[1.6] text-[#50626f]">{f.nota_privacidade}</p>}
              {tem(f.newsletter) && caixa('rc-newsletter', newsletter, setNewsletter, f.newsletter)}
            </div>
            {erroEnvio && (
              <p role="alert" className="mt-6 rounded-[10px] border border-[#fecdca] bg-[#fef3f2] px-4 py-3 text-[14px] leading-snug text-[#b42318]">
                {erroEnvio}
              </p>
            )}
            <div className="mt-6 flex justify-center">
              <button
                type="submit"
                disabled={aEnviar}
                aria-busy={aEnviar || undefined}
                className={`${botaoEscuro} disabled:cursor-wait disabled:opacity-80 sm:w-auto sm:min-w-[280px] sm:px-10`}
              >
                {aEnviar ? 'A enviar…' : f.botao}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
};

// ---------- Perguntas frequentes: fechadas por defeito, só uma aberta de cada vez ----------
const Perguntas: React.FC<{ itens: { pergunta: string; resposta: string }[] }> = ({ itens }) => {
  const lista = useRef<HTMLDivElement>(null);
  // o «name» já faz isto nos browsers recentes; isto garante o mesmo nos outros
  const aoAbrir = (e: React.SyntheticEvent<HTMLDetailsElement>) => {
    const d = e.currentTarget;
    if (!d.open || !lista.current) return;
    lista.current.querySelectorAll('details[open]').forEach(o => { if (o !== d) (o as HTMLDetailsElement).open = false; });
  };
  return (
    <div ref={lista} className="mt-10 divide-y divide-gray-200 border-y border-gray-200">
      {itens.filter(x => tem(x.pergunta)).map((x, i) => (
        <details key={i} name="perguntas-recrutamento" className="group" onToggle={aoAbrir}>
          <summary className="vh-pergunta flex w-full cursor-pointer list-none items-center justify-between gap-6 rounded-sm py-5 text-left text-lg font-semibold text-gray-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#479fd0] [&::-webkit-details-marker]:hidden">
            <span>{x.pergunta}</span>
            <ChevronDown className="vh-seta h-5 w-5 flex-none text-[#0d2233] transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          {tem(x.resposta) && <Paragrafos texto={x.resposta} className="pb-6" classeP="leading-relaxed text-gray-600" />}
        </details>
      ))}
    </div>
  );
};

const COLUNAS_PASSOS: Record<number, string> = { 2: 'md:grid-cols-2', 3: 'md:grid-cols-3', 4: 'md:grid-cols-4', 5: 'md:grid-cols-5', 6: 'md:grid-cols-6' };

const RecrutamentoPage: React.FC = () => {
  const { i18n } = useTranslation();
  const { c: C, versao, pronto } = useConteudoRecrutamento<Conteudo>();
  const lingua: Lang = (LANGUAGES as readonly string[]).includes(i18n.language) ? (i18n.language as Lang) : DEFAULT_LANG;
  const GO = C.google;
  const [membros, setMembros] = useState<Membro[]>([]);
  const A = C.abertura, P = C.porque, F = C.funcao, S = C.processo, EQ = C.equipa, G = C.perguntas, K = C.candidatura;
  const passos = S.passos.filter(p => tem(p.titulo) || tem(p.texto));
  const n = Math.min(6, Math.max(2, passos.length));
  const temContactos = [K.telefone, K.whatsapp, K.email, K.morada].some(tem);
  const FD = C.candidatura_fundo;
  const fundoImagem = FD && FD.tipo === 'imagem' && temImagem(FD.imagem) ? FD.imagem : undefined;
  const [percurso, setPercurso] = useState<string>(lerPercurso);

  // Os botões dos dois percursos: guardam o percurso (o último clique conta) e levam ao formulário (o mesmo para os dois)
  const irParaFormulario = (i: number) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    const p = PERCURSOS[i];
    if (p) {
      setPercurso(p);
      guardarPercurso(p);
    }
    const alvo = document.getElementById('formulario-candidatura');
    if (!alvo) return;
    e.preventDefault();
    const suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    alvo.scrollIntoView({ behavior: suave ? 'smooth' : 'auto', block: 'start' });
    alvo.focus({ preventScroll: true });
  };
  // candidatura recebida: o percurso volta a «Acesso direto» (uma candidatura nova começa sem percurso)
  const aoReceber = () => {
    setPercurso(ACESSO_DIRETO);
    guardarPercurso(null);
  };

  // A equipa é a do site (tabela da Equipa, pela mesma ordem da página Sobre): as 8 pessoas, decisão do Carlos (04/12).
  useEffect(() => {
    supabase
      .from('team_members')
      .select('id, name, role, photo_url, translations')
      .eq('is_published', true)
      .order('position', { ascending: true })
      .then(({ data, error }) => {
        if (error) console.error('Erro ao carregar a equipa:', error);
        setMembros((data as Membro[]) || []);
      });
  }, []);

  // à espera da versão publicada no CRM (no máximo 3 s): nunca aparece um texto antigo por um instante
  if (!pronto) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white pt-[72px]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    // 16/12 (pedido do Carlos): os blocos aparecem a subir quando entram no ecrã (lib/aparecer) e os cartões, os passos, os nomes
    // da equipa e as perguntas reagem ao rato (VenderInteracao.css, SobreInteracao.css). As fotografias ficam paradas.
    <MotionConfig reducedMotion="user">
    <div className="bg-white pt-[72px]">
      {/* O título e a descrição no Google (CRM, secção 10); vazios: os do site */}
      <SEOHead
        title={GO && tem(GO.titulo) ? GO.titulo : undefined}
        description={GO && tem(GO.descricao) ? GO.descricao : undefined}
        url={`https://globalead.pt${pathForLang(lingua, '/recrutamento')}`}
        lang={lingua}
      />

      {/* 1. Topo: o texto à esquerda e a fotografia à direita, com o gradiente azul-escuro. Sem fotografia: só o azul. */}
      <section className="relative isolate overflow-hidden text-white" style={{ backgroundColor: AZUL_TOPO }} aria-labelledby="rc-titulo">
        {temImagem(A.imagem) && (
          <div className="absolute inset-y-0 right-0 hidden w-[64%] lg:block">
            <img
              src={imageUrl(A.imagem.url)}
              onError={onImageCdnError}
              alt={A.imagem.alt}
              decoding="async"
              className="h-full w-full object-cover"
              style={{ objectPosition: posicao(A.imagem.pc) }}
            />
            <div aria-hidden="true" className="absolute -inset-px" style={{ background: GRADIENTE_TOPO_PC }} />
          </div>
        )}
        <div className="relative mx-auto max-w-7xl px-4 pb-12 pt-12 sm:px-6 md:pt-16 lg:flex lg:min-h-[600px] lg:items-center lg:px-8 lg:py-20">
          <div className="lg:w-[46%]">
            {tem(A.etiqueta) && <motion.p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#83c9ed]" {...aparecer(0.05)}>{A.etiqueta}</motion.p>}
            <motion.h1 id="rc-titulo" className={`text-[32px] font-bold leading-tight md:text-[42px] md:leading-[1.12] ${tem(A.etiqueta) ? 'mt-4' : ''}`} {...aparecer(0.1)}>
              <SemPartir texto={A.titulo} />
            </motion.h1>
            {tem(A.texto) && <motion.div {...aparecer(0.2)}><Paragrafos texto={A.texto} className="mt-5 max-w-xl" classeP="text-base leading-relaxed text-blue-100 md:text-lg" /></motion.div>}
            {(tem(A.botao) || tem(A.botao2)) && (
              <motion.div className="mt-8 flex flex-wrap gap-3" {...aparecer(0.3)}>
                {tem(A.botao) && (
                  <a
                    href={FORMULARIO}
                    className="inline-flex min-h-[48px] items-center justify-center rounded-lg border border-white bg-white px-8 text-base font-semibold text-[#0d2233] transition-colors hover:border-[#79b2e9] hover:bg-[#79b2e9] hover:text-white"
                  >
                    {A.botao}
                  </a>
                )}
                {tem(A.botao2) && (
                  <a
                    href="#equipa"
                    className="inline-flex min-h-[48px] items-center justify-center rounded-lg border border-white/40 px-6 text-base font-semibold text-white transition-colors hover:border-white"
                  >
                    {A.botao2}
                  </a>
                )}
              </motion.div>
            )}
          </div>
        </div>
        {temImagem(A.imagem) && (
          <div className="relative aspect-[4/3] w-full sm:aspect-[16/9] lg:hidden">
            <img
              src={imageUrl(A.imagem.url)}
              onError={onImageCdnError}
              alt={A.imagem.alt}
              decoding="async"
              className="h-full w-full object-cover"
              style={{ objectPosition: posicao(A.imagem.tm) }}
            />
            <div aria-hidden="true" className="absolute -inset-px" style={{ background: GRADIENTE_TOPO_TM }} />
          </div>
        )}
      </section>

      {/* 2. Porquê a Globalead Portugal: ícones centrados no topo (os da /imoveis); títulos e textos à esquerda */}
      <section className="py-16 md:py-20" aria-labelledby="rc-porque">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.h2 id="rc-porque" className={tituloSeccao} {...aparecer()}><SemPartir texto={P.titulo} /></motion.h2>
          {tem(P.texto) && <motion.div {...aparecer(0.1)}><Paragrafos texto={P.texto} className="mt-4 max-w-3xl" classeP="text-lg leading-relaxed text-gray-600" /></motion.div>}
          <div className="mt-10 grid grid-cols-1 gap-5 md:auto-rows-fr md:grid-cols-2 md:gap-6 lg:grid-cols-3">
            {P.cartoes.map((x, i) => (
              <motion.div key={i} className="h-full" {...aparecer((i % 3) * 0.12)}>
              <div className="vh-cartao flex h-full flex-col rounded-xl border border-transparent bg-gray-50 p-6 md:p-7">
                <div className="flex justify-center">
                  <Icone nome={x.icone} className={`${ICONE_IMOVEIS} vh-icone`} />
                </div>
                <h3 className="mt-6 text-lg font-semibold text-gray-900">{x.titulo}</h3>
                {tem(x.texto) && <Paragrafos texto={x.texto} className="mt-1.5" classeP="leading-relaxed text-gray-700" />}
              </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Oportunidade em aberto: fundo azul com o padrão do símbolo da Globalead (sem fotografia); à direita, o bloco branco
          com os dois percursos, cada um com o seu botão para o formulário. */}
      <section id="funcao" className="relative isolate overflow-hidden bg-[#0a2d49] py-16 text-white md:py-24" aria-labelledby="rc-funcao">
        <PadraoLogo />
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:px-8 xl:grid-cols-[minmax(0,0.74fr)_minmax(0,1.26fr)] xl:gap-14">
          <motion.div {...aparecer()}>
            {tem(F.etiqueta) && <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#79b2e9]">{F.etiqueta}</p>}
            <h2 id="rc-funcao" className={`text-3xl font-bold leading-tight md:text-4xl ${tem(F.etiqueta) ? 'mt-4' : ''}`}><SemPartir texto={F.titulo} /></h2>
            {tem(F.texto) && <Paragrafos texto={F.texto} className="mt-5 max-w-xl" classeP="text-base leading-relaxed text-white md:text-lg" />}
            {tem(F.regiao) && (
              <p className="mt-7 flex max-w-xl items-start gap-3 border-t border-white/15 pt-6 text-[15px] leading-relaxed text-white/85">
                <MapPin className="mt-1 h-4 w-4 flex-none text-[#79b2e9]" aria-hidden="true" />
                {F.regiao}
              </p>
            )}
          </motion.div>

          <motion.div className="rounded-[18px] bg-white p-5 text-[#102535] shadow-[0_24px_60px_-24px_rgba(0,0,0,0.5)] sm:rounded-[22px] sm:p-7 lg:p-8" {...aparecer(0.15)}>
            {/* Os dois percursos partilham as mesmas linhas (título, texto, pontos, botão): os títulos, centrados, começam à mesma altura e os
                botões, do mesmo tamanho, ficam alinhados em baixo. No telemóvel ficam um por baixo do outro. */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-x-5 md:gap-y-0">
              {F.perfis.map((x, i) => (
                <div key={i} className="vh-cartao flex flex-col rounded-2xl border border-[#e3ebf2] bg-[#f6f9fc] p-5 sm:p-6 md:row-span-4 md:grid md:grid-rows-subgrid">
                  <h3 className="text-center text-xl font-bold text-[#0a2d49]">{x.titulo}</h3>
                  <div>{tem(x.texto) && <Paragrafos texto={x.texto} className="mt-3" classeP="text-[15px] leading-relaxed text-[#50626f]" />}</div>
                  <ul className="mt-4 space-y-2.5">
                    {x.pontos.filter(tem).map((y, j) => (
                      <li key={j} className="flex items-start gap-2.5 text-[15px] leading-snug text-[#243b4c]">
                        <Check className="mt-0.5 h-4 w-4 flex-none text-[#79b2e9]" aria-hidden="true" />
                        {y}
                      </li>
                    ))}
                  </ul>
                  {tem(x.botao) && (
                    <div className="mt-6 flex">
                      <a href={FORMULARIO} onClick={irParaFormulario(i)} className={`${botaoEscuro} px-4 text-center leading-tight`}>
                        {x.botao}
                      </a>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* 4. Processo de seleção: os quatro passos partilham as mesmas linhas (número, título, texto). O número centrado por cima do
          título, no mesmo eixo; os títulos e os textos centrados; a linha passa pelo centro dos círculos.
          No telemóvel: o número centrado, o título por baixo e o texto a seguir, também centrados. */}
      <section className="py-16 md:py-20" aria-labelledby="rc-processo">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.h2 id="rc-processo" className={tituloSeccao} {...aparecer()}><SemPartir texto={S.titulo} /></motion.h2>
          <div className="relative mt-10">
            <span
              aria-hidden="true"
              className="absolute top-[22px] hidden h-px bg-gray-200 md:block"
              style={{ left: `calc((100% - ${n - 1} * 1.5rem) / ${2 * n})`, right: `calc((100% - ${n - 1} * 1.5rem) / ${2 * n})` }}
            />
            <ol className={`relative grid grid-cols-1 gap-10 md:gap-x-6 md:gap-y-0 ${COLUNAS_PASSOS[n]}`}>
              {passos.map((p, i) => (
                <motion.li key={i} className="vh-etapa md:row-span-3 md:grid md:grid-rows-subgrid" {...aparecer(i * 0.12)}>
                  <span className="vh-ponto relative mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#0d2233] text-lg font-bold text-white ring-8 ring-white">
                    {i + 1}
                  </span>
                  <h3 className="mt-5 text-center text-lg font-semibold text-gray-900">{p.titulo}</h3>
                  <div>{tem(p.texto) && <Paragrafos texto={p.texto} className="mt-1.5 text-center" classeP="leading-relaxed text-gray-700" />}</div>
                </motion.li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* 5. A equipa: as pessoas, as fotografias e as funções vêm da Equipa do site */}
      <section id="equipa" className="scroll-mt-20 bg-gray-50 py-16 md:py-20" aria-labelledby="rc-equipa">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.h2 id="rc-equipa" className={tituloSeccao} {...aparecer()}><SemPartir texto={EQ.titulo} /></motion.h2>
          {tem(EQ.texto) && <motion.div {...aparecer(0.1)}><Paragrafos texto={EQ.texto} className="mt-4 max-w-3xl" classeP="text-lg leading-relaxed text-gray-600" /></motion.div>}
          <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 md:gap-x-6">
            {membros.map((m, i) => {
              const e = m.photo_url ? enquadramento(m.photo_url) : undefined;
              return (
                <motion.figure key={m.id} className="so-pessoa" {...aparecer((i % 4) * 0.08)}>
                  <div className="relative aspect-[4/5] w-full overflow-hidden rounded-md bg-gray-200">
                    {m.photo_url && (
                      <img
                        src={fotoSrc(m.photo_url)}
                        onError={onImageCdnError}
                        alt={m.name}
                        loading="lazy"
                        decoding="async"
                        className={e ? 'absolute max-w-none grayscale' : 'h-full w-full object-cover object-top grayscale'}
                        style={e ? { width: `${e.largura}%`, left: `${e.esquerda}%`, top: `${e.topo}%` } : undefined}
                      />
                    )}
                  </div>
                  <figcaption className="mt-3">
                    <p className="so-nome font-semibold leading-snug text-gray-900">{m.name}</p>
                    <p className="mt-0.5 text-sm leading-snug text-gray-500">{getTranslated(m, 'role', i18n.language)}</p>
                  </figcaption>
                </motion.figure>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. Candidatura: o fundo escolhido no editor do CRM (padrão com o logótipo, ou fotografia com a camada azul); o formulário
          largo à direita */}
      <section id="candidatura" className="relative isolate scroll-mt-20 overflow-hidden bg-[#0a2d49] py-14 text-white md:py-20" aria-labelledby="rc-final">
        {fundoImagem ? <FundoImagem im={fundoImagem} /> : <PadraoLogo />}
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-x-14 gap-y-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,0.62fr)_minmax(0,1.38fr)] lg:px-8">
          <motion.div {...aparecer()}>
            {tem(K.etiqueta) && <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#83c9ed]">{K.etiqueta}</p>}
            <h2 id="rc-final" className={`text-3xl font-bold leading-tight md:text-4xl ${tem(K.etiqueta) ? 'mt-4' : ''}`}><SemPartir texto={K.titulo} /></h2>
            {tem(K.texto) && <Paragrafos texto={K.texto} className="mt-5 max-w-xl" classeP="text-base leading-relaxed text-white/80 md:text-lg" />}
            {temContactos && (
              <div className="mt-8 max-w-xl border-t border-white/15 pt-7 text-[15px] text-white/80">
                {tem(K.contactos_titulo) && <p className="font-semibold text-white">{K.contactos_titulo}</p>}
                <ul className={`space-y-3 ${tem(K.contactos_titulo) ? 'mt-4' : ''}`}>
                  {tem(K.telefone) && (
                    <li>
                      <a href={`tel:+351${K.telefone.replace(/\D/g, '').slice(-9)}`} className="inline-flex items-center gap-3 hover:text-white">
                        <Phone className="h-4 w-4 text-[#83c9ed]" aria-hidden="true" />
                        <span>{K.telefone}{tem(K.telefone_nota) && <span className="text-xs text-white/50"> {K.telefone_nota}</span>}</span>
                      </a>
                    </li>
                  )}
                  {tem(K.whatsapp) && tem(K.telefone) && (
                    <li>
                      <a href={`https://wa.me/351${K.telefone.replace(/\D/g, '').slice(-9)}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-3 hover:text-white">
                        <FaWhatsapp className="h-4 w-4 text-[#83c9ed]" aria-hidden="true" />
                        {K.whatsapp}
                      </a>
                    </li>
                  )}
                  {tem(K.email) && (
                    <li>
                      <a href={`mailto:${K.email.trim()}`} className="inline-flex items-center gap-3 hover:text-white">
                        <Mail className="h-4 w-4 text-[#83c9ed]" aria-hidden="true" />
                        {K.email}
                      </a>
                    </li>
                  )}
                  {tem(K.morada) && (
                    <li className="flex items-start gap-3">
                      <MapPin className="mt-0.5 h-4 w-4 flex-none text-[#83c9ed]" aria-hidden="true" />
                      <span>
                        {K.morada}
                        {tem(K.direcoes) && (
                          <>
                            {' · '}
                            <a
                              href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(K.morada)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline underline-offset-2 hover:text-white"
                            >
                              {K.direcoes}
                            </a>
                          </>
                        )}
                      </span>
                    </li>
                  )}
                </ul>
              </div>
            )}
          </motion.div>
          {/* só esbate, sem subir: os botões «Candidatar-me» levam a este formulário e a página tem de parar no sítio certo */}
          <motion.div {...aparecer(0.15)} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }}>
            <FormularioCandidatura f={C.formulario} versaoTextos={versao} percurso={percurso} aoReceber={aoReceber} />
          </motion.div>
        </div>
      </section>

      {/* 7. Perguntas frequentes: depois do formulário, a toda a largura do contentor; a seta no extremo direito */}
      <section className="py-16 md:py-20" aria-labelledby="rc-perguntas">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.h2 id="rc-perguntas" className={tituloSeccao} {...aparecer()}><SemPartir texto={G.titulo} /></motion.h2>
          <motion.div {...aparecer(0.1)}><Perguntas itens={G.itens} /></motion.div>
        </div>
      </section>
    </div>
    </MotionConfig>
  );
};

export default RecrutamentoPage;
