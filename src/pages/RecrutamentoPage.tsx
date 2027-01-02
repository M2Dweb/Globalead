import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import RecrutamentoOportunidade, { type Oportunidade } from '../components/RecrutamentoOportunidade';
import RecrutamentoTrabalho from '../components/RecrutamentoTrabalho';
import RecrutamentoCrm from '../components/RecrutamentoCrm';
import RecrutamentoMarca, { type Marca } from '../components/RecrutamentoMarca';
import RecrutamentoImoveis, { type Carteira } from '../components/RecrutamentoImoveis';
import RecrutamentoPerfis, { type Perfil } from '../components/RecrutamentoPerfis';
import RecrutamentoPassos, { type Passos } from '../components/RecrutamentoPassos';
import RecrutamentoCondicoes, { type Condicoes } from '../components/RecrutamentoCondicoes';
import RecrutamentoContactos, { type Contactos } from '../components/RecrutamentoContactos';
import { Link } from 'react-router-dom';
import {
  Briefcase, Calendar, Camera, Check, ChevronDown, Clock, FileText, GraduationCap, Handshake, HeartHandshake, Home, KeyRound,
  LayoutDashboard, MapPin, Megaphone, Phone, Scale, ShieldCheck, Sprout, Star, Target, TrendingUp, Upload, Users, X,
  type LucideIcon
} from 'lucide-react';
import { imageUrl, onImageCdnError } from '../lib/imageUrl';
import { useConteudoRecrutamento } from '../lib/paginaRecrutamento';
import LoadingSpinner from '../components/LoadingSpinner';
import SEOHead from '../components/SEOHead';
import { DEFAULT_LANG, LANGUAGES, pathForLang, type Lang } from '../i18n/languages';
import { origemDaVisita } from '../lib/origemVisita';
import { aparecer, esbater } from '../lib/aparecer';
import { useCarteira } from '../lib/carteiraRecrutamento';
// 16/12 (pedido do Carlos: «tornar a página dinâmica», como na /sobre): os efeitos do rato são os da /vender
import '../styles/VenderInteracao.css';

// Página /recrutamento. Os textos e as fotografias são editados no CRM da Globalead (Site globalead.pt › Recrutamento): cada
// «Guardar e publicar» do CRM aparece logo aqui (tabela site_paginas; src/lib/paginaRecrutamento.ts). Sem nada publicado no CRM
// (ou sem ligação), ficam os de src/data/recrutamento.json, que também tem os campos que o editor ainda não tem.
// Página nova a 02/01/2027, com os pedidos do Carlos de 28 a 30/12. A ordem: 1. topo · 2. a oportunidade · 3. porquê a Globalead · 4. o trabalho do
// consultor · 5. o CRM · 6. o marketing · 7. a carteira de imóveis · 8. os dois percursos · 9. os primeiros passos · 10. as condições ·
// 11. o processo de seleção · 12. as perguntas · 13. a candidatura; a seguir, o rodapé global do site.
// Trocar uma fotografia, o texto alternativo, o ponto focal ou o tipo de fundo da candidatura = mudar os dados (no editor do
// CRM), nunca o código. Um campo vazio não aparece nem deixa espaço.
// O formulário envia a candidatura (com o currículo) diretamente para o CRM da Globalead (área «Recrutamento › Candidaturas»).
// VITE_CANDIDATURA_URL muda o endereço: só para os testes locais, com um servidor falso.

type Foco = { x: number; y: number };
type Imagem = { url: string; alt: string; pc: Foco; tm: Foco };
type Cartao = { icone: string; titulo: string; texto: string };
type ItemPergunta = { tema: string; pergunta: string; resposta: string };
type Formulario = {
  nome_rotulo: string; nome_exemplo: string; telefone_rotulo: string; telefone_exemplo: string; email_rotulo: string;
  email_exemplo: string; concelho_rotulo: string; concelho_exemplo: string; experiencia_rotulo: string; experiencia_exemplo: string;
  experiencias: string[]; instagram_rotulo: string; instagram_exemplo: string; curriculo_rotulo: string; curriculo_botao: string;
  curriculo_nota: string; mensagem_rotulo: string; mensagem_exemplo: string; aceitacao: string; info_complementar: string;
  nota_privacidade: string; newsletter: string; botao: string; recebido_titulo: string; recebido_texto: string;
  grupo_dados: string; grupo_percurso: string; grupo_autorizacoes: string;
};
type Conteudo = {
  abertura: { etiqueta: string; titulo: string; texto: string; botao: string; imagem?: Imagem };
  oportunidade: Oportunidade;
  porque: { titulo: string; texto: string; cartoes: Cartao[] };
  trabalho: { titulo: string; texto: string; passos: Cartao[] };
  ferramentas: { etiqueta: string; titulo: string; texto: string; pontos: string[] };
  marca: Marca;
  carteira: Carteira;
  funcao: { etiqueta: string; titulo: string; perfis: Perfil[] };
  primeiros_passos: Passos;
  condicoes: Condicoes;
  processo: { titulo: string; passos: { titulo: string; texto: string }[] };
  perguntas: { titulo: string; tema_condicoes: string; tema_requisitos: string; itens: ItemPergunta[] };
  candidatura: Contactos & { etiqueta: string; titulo: string; texto: string; botao_fixo: string };
  formulario: Formulario;
  // 6.15 e 6.16 do editor: 'padrao' (padrão com o logótipo) ou 'imagem' (fotografia de fundo; sem fotografia, fica o padrão)
  candidatura_fundo?: { tipo: string; imagem?: Imagem };
  // 10. do editor: o título e a descrição no Google
  google?: { titulo: string; descricao: string };
  // a versão do editor do CRM de onde vêm estes textos (vai com cada candidatura, com os textos aceites)
  _origem?: { versao?: number };
};

// Ícones do editor do CRM (REC_ICONES, lucide-react: a biblioteca do site)
const ICONES: Record<string, LucideIcon> = {
  'graduation-cap': GraduationCap, target: Target, camera: Camera, 'layout-dashboard': LayoutDashboard, scale: Scale,
  handshake: Handshake, briefcase: Briefcase, sprout: Sprout, users: Users, 'map-pin': MapPin, clock: Clock, star: Star,
  megaphone: Megaphone, 'file-text': FileText, home: Home, 'trending-up': TrendingUp, 'shield-check': ShieldCheck,
  'heart-handshake': HeartHandshake, 'key-round': KeyRound, phone: Phone, calendar: Calendar
};
const icone = (nome: string): LucideIcon => ICONES[nome] || Star;
const Icone: React.FC<{ nome: string; className: string }> = ({ nome, className }) => {
  const I = icone(nome);
  return <I className={className} aria-hidden="true" />;
};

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
// 30/12 (pedido do Carlos: «o objetivo é dar foco ao saco»): a fotografia mostra sempre da cabeça até abaixo do saco. A caixa tem um limite de largura (a altura
// do topo × 1,46), senão os ecrãs largos ampliam-na e cortam o saco; os gradientes acabam antes da pessoa. O ponto de foco vem dos dados.
const GRADIENTE_TOPO_PC =
  'linear-gradient(90deg, #0d2233 0%, rgba(13,34,51,0.95) 10%, rgba(13,34,51,0.82) 21%, rgba(13,34,51,0.62) 29%, rgba(13,34,51,0.32) 38%, rgba(13,34,51,0.1) 46%, rgba(13,34,51,0) 53%)';
const GRADIENTE_TOPO_TM =
  'linear-gradient(180deg, #0d2233 0%, rgba(13,34,51,0.72) 7%, rgba(13,34,51,0.3) 15%, rgba(13,34,51,0) 23%)';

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
// 29/12: a mesma forma de gradiente do formulário da página inicial, com o azul desta página
const CAMADA_FUNDO_PC =
  'linear-gradient(100deg, #0a2d49 0%, rgba(10,45,73,0.97) 42%, rgba(11,50,82,0.82) 60%, rgba(14,66,108,0.46) 100%), ' +
  'linear-gradient(180deg, rgba(10,45,73,0) 200px, #0a2d49 520px)';
const CAMADA_FUNDO_TM = 'linear-gradient(180deg, rgba(10,45,73,0.66) 0, rgba(10,45,73,0.9) 200px, #0a2d49 400px)';
const FundoImagem: React.FC<{ im: Imagem }> = ({ im }) => (
  <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
    <img
      src={imageUrl(im.url)}
      onError={onImageCdnError}
      alt=""
      loading="lazy"
      decoding="async"
      className="absolute inset-x-0 top-0 h-[400px] w-full object-cover object-[var(--foco-tm)] lg:h-[520px] lg:object-[var(--foco-pc)]"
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
  'mt-2 w-full min-h-[50px] rounded-[10px] border bg-white px-3.5 py-3 text-[15px] text-[#102535] placeholder-[#6b7680] ' +
  'transition-[border-color,box-shadow] duration-200 focus:outline-none focus:ring-[3px] ' +
  (erro ? 'border-[#d92d20] focus:border-[#d92d20] focus:ring-[#d92d20]/15' : 'border-[#d8e0e5] focus:border-[#479fd0] focus:ring-[#479fd0]/[0.12]');
const erroClass = 'mt-1.5 text-[13px] leading-snug text-[#b42318]';
const botaoEscuro =
  'flex min-h-[52px] w-full items-center justify-center rounded-[10px] bg-[#0d2233] px-6 text-[15px] font-bold text-white ' +
  'transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-[#123c5c] ' +
  'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#479fd0]';

// ---------- Formulário de candidatura ----------
type Campo = 'nome' | 'telefone' | 'email' | 'concelho' | 'experiencia' | 'instagram' | 'curriculo' | 'mensagem' | 'aceita';
type Erros = Partial<Record<Campo, string>>;
// a ordem do formulário: é o primeiro campo com erro que recebe o cursor
const ORDEM: [Campo, string][] = [
  ['nome', 'rc-nome'], ['telefone', 'rc-telefone'], ['email', 'rc-email'], ['concelho', 'rc-concelho'],
  ['instagram', 'rc-instagram'], ['experiencia', 'rc-experiencia'], ['curriculo', 'rc-curriculo'], ['mensagem', 'rc-mensagem'],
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

// Um grupo de campos com o número e o título, como nas colunas do formulário da /credito
const GrupoFormulario: React.FC<{ n: number; id: string; titulo: string; className?: string; classeConteudo?: string; children: React.ReactNode }> = ({ n, id, titulo, className = '', classeConteudo = '', children }) => (
  <div role="group" aria-labelledby={id} className={`rc-grupo flex min-w-0 flex-col ${className}`}>
    <h3 id={id} className="flex items-center gap-3 text-lg font-bold leading-snug text-[#0d2233]">
      <span aria-hidden="true" className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-[#d9eaf8] text-[13px] font-bold text-[#17568c]">{n}</span>
      {titulo}
    </h3>
    <div className={`mt-6 flex flex-1 flex-col ${classeConteudo}`}>{children}</div>
  </div>
);

// versaoTextos: a versão do editor do CRM de onde vêm os textos desta página (vai com a candidatura, com os textos aceites)
const FormularioCandidatura: React.FC<{ f: Formulario; versaoTextos: string; percurso: string; aoReceber: () => void }> = ({ f, versaoTextos, percurso, aoReceber }) => {
  const [enviado, setEnviado] = useState(false);
  const [v, setV] = useState({ nome: '', telefone: '', email: '', concelho: '', experiencia: '', instagram: '', mensagem: '' });
  const [cv, setCv] = useState<File | null>(null);
  const [porCima, setPorCima] = useState(false);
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

  const aceitarCv = (file: File | null) => {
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
  const escolherCv = (e: React.ChangeEvent<HTMLInputElement>) => aceitarCv((e.target.files || [])[0] || null);
  // largar o PDF em cima da caixa também serve (sem isto, o navegador abria o ficheiro e perdia-se o que já estava escrito)
  const largarCv = (e: React.DragEvent) => {
    e.preventDefault();
    setPorCima(false);
    const file = e.dataTransfer.files[0];
    if (file) aceitarCv(file);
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
        <span className="relative mt-px flex h-5 w-5 flex-none">
          <input
            id={id}
            type="checkbox"
            checked={marcado}
            onChange={e => mudarCaixa(e.target.checked)}
            aria-required={obrigatoria ? 'true' : undefined}
            aria-invalid={erro ? true : undefined}
            aria-describedby={erro ? `${id}-erro` : undefined}
            className={`peer h-5 w-5 cursor-pointer appearance-none rounded-[5px] border bg-white transition-colors checked:border-[#0d2233] checked:bg-[#0d2233] focus:outline-none focus-visible:ring-[3px] focus-visible:ring-[#479fd0]/50 ${erro ? 'border-[#d92d20]' : 'border-[#8493a1]'}`}
          />
          <Check aria-hidden="true" strokeWidth={3.5} className="pointer-events-none absolute inset-0 m-auto h-3.5 w-3.5 text-white opacity-0 peer-checked:opacity-100" />
        </span>
        <span className="text-[14px] leading-[1.5] text-[#243b4c]">{conteudo}</span>
      </label>
      {erro && <p id={`${id}-erro`} className={`${erroClass} pl-8`}>{erro}</p>}
    </div>
  );

  // 29/12 (pedido do Carlos: «não gosto muito desta parte»): em vez de uma coluna alta, três grupos lado a lado, como nos formulários da página inicial,
  // da /vender e da /credito: os dados, o percurso e as autorizações com o botão. Os campos, as validações, os textos legais e o envio são os mesmos.
  // No tablet, os dois primeiros lado a lado e as autorizações por baixo; no telemóvel, uns a seguir aos outros.
  return (
    <div id="formulario-candidatura" data-nosnippet tabIndex={-1} className="scroll-mt-24 rounded-[18px] bg-[#f3f6f9] px-4 py-7 text-[#102535] shadow-[0_24px_60px_-24px_rgba(4,20,34,0.55)] outline-none sm:rounded-[20px] sm:px-7 sm:py-8 xl:px-9 xl:py-9">
      {enviado ? (
        <div ref={recebidoRef} tabIndex={-1} className="flex flex-col items-center py-10 text-center outline-none md:py-16" aria-live="polite">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#79b2e9] text-white">
            <Check className="h-6 w-6" aria-hidden="true" />
          </span>
          <h3 className="mt-5 text-xl font-bold text-[#0a2d49]">{f.recebido_titulo}</h3>
          {tem(f.recebido_texto) && <Paragrafos texto={f.recebido_texto} className="mt-2 max-w-[480px]" classeP="text-base leading-relaxed text-[#50626f]" />}
        </div>
      ) : (
        <form onSubmit={enviar} noValidate aria-label="Formulário de candidatura" className="relative">
          {/* campo que as pessoas não veem (só os robôs o preenchem): com ele preenchido, o CRM não grava nada */}
          <div aria-hidden="true" className="absolute -left-[9999px] top-0 h-px w-px overflow-hidden">
            <label htmlFor="rc-empresa">Empresa</label>
            <input ref={empresaRef} id="rc-empresa" type="text" name="empresa" tabIndex={-1} autoComplete="off" defaultValue="" />
          </div>
          <div className="grid grid-cols-1 gap-x-8 gap-y-9 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.04fr)]">
            <GrupoFormulario n={1} id="rc-grupo-dados" titulo={f.grupo_dados} classeConteudo="gap-5 justify-between">
              {texto('rc-nome', 'nome', f.nome_rotulo, { type: 'text', autoComplete: 'name', placeholder: f.nome_exemplo, maxLength: 120 })}
              {texto('rc-telefone', 'telefone', f.telefone_rotulo, { type: 'tel', autoComplete: 'tel', inputMode: 'tel', placeholder: f.telefone_exemplo, maxLength: 40 })}
              {texto('rc-email', 'email', f.email_rotulo, { type: 'email', autoComplete: 'email', placeholder: f.email_exemplo, maxLength: 200 })}
              {texto('rc-concelho', 'concelho', f.concelho_rotulo, { type: 'text', autoComplete: 'address-level2', placeholder: f.concelho_exemplo, maxLength: 80 })}
              {texto('rc-instagram', 'instagram', f.instagram_rotulo, { type: 'text', autoComplete: 'off', autoCapitalize: 'none', spellCheck: false, placeholder: f.instagram_exemplo, maxLength: 120 })}
            </GrupoFormulario>

            <GrupoFormulario n={2} id="rc-grupo-percurso" titulo={f.grupo_percurso} className="max-md:border-t max-md:border-[#d5dee6] max-md:pt-8" classeConteudo="gap-5">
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
                    className={`${fieldClass(!!erros.experiencia)} cursor-pointer appearance-none pr-10 ${v.experiencia ? '' : 'text-[#6b7680]'}`}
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

              <div>
                <span id="rc-curriculo-rotulo" className={labelClass}>{rotulo(f.curriculo_rotulo)} *</span>
                <div
                  onDragOver={e => { e.preventDefault(); setPorCima(true); }}
                  onDragLeave={() => setPorCima(false)}
                  onDrop={largarCv}
                  className={`mt-2 flex min-h-[84px] items-center gap-2 rounded-[10px] border border-dashed pl-3.5 pr-2.5 text-[15px] text-[#50626f] transition-[border-color,background-color,box-shadow] duration-200 focus-within:border-[#479fd0] focus-within:ring-[3px] focus-within:ring-[#479fd0]/[0.12] ${porCima ? 'bg-[#e8f3fb]' : 'bg-white'} ${
                    erros.curriculo ? 'border-[#d92d20]' : porCima ? 'border-[#479fd0]' : 'border-[#a9b9c5] hover:border-[#479fd0]'
                  }`}
                >
                  <label htmlFor="rc-curriculo" className="flex min-h-[82px] min-w-0 flex-1 cursor-pointer items-center gap-3.5">
                    <span aria-hidden="true" className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-[#e5f1fa] text-[#1f6fb2]">
                      {cv ? <FileText className="h-5 w-5" /> : <Upload className="h-5 w-5" />}
                    </span>
                    {cv ? (
                      <span className="min-w-0">
                        <span className="block truncate font-semibold text-[#102535]">{cv.name}</span>
                        <span className="block text-[13px]">{tamanho(cv.size)}</span>
                      </span>
                    ) : (
                      <span className="min-w-0">
                        <span className="block font-semibold text-[#102535]">{f.curriculo_botao}</span>
                        <span className="block text-[13px]">{f.curriculo_nota.replace(/^\(|\)$/g, '')}</span>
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
                    <button type="button" onClick={tirarCv} className="flex h-9 w-9 flex-none items-center justify-center rounded-full text-[#50626f] hover:bg-[#eef2f5] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#479fd0]" aria-label="Retirar o currículo">
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
                {erros.curriculo && <p id="rc-curriculo-erro" className={erroClass}>{erros.curriculo}</p>}
              </div>

              <div className="flex flex-1 flex-col">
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
                  className={`${fieldClass(!!erros.mensagem)} min-h-[132px] flex-1 resize-y leading-relaxed`}
                />
                {erros.mensagem && <p id="rc-mensagem-erro" className={erroClass}>{erros.mensagem}</p>}
              </div>
            </GrupoFormulario>

            {/* as autorizações com os textos completos: a obrigatória, a da newsletter (separada e facultativa) e as informações; por baixo, o envio */}
            <GrupoFormulario
              n={3}
              id="rc-grupo-autorizacoes"
              titulo={f.grupo_autorizacoes}
              className="border-t border-[#d5dee6] pt-8 md:col-span-2 xl:col-span-1 xl:border-l xl:border-t-0 xl:pl-8 xl:pt-0"
              classeConteudo="gap-4 md:max-xl:grid md:max-xl:grid-cols-2 md:max-xl:gap-x-8"
            >
              <div className="flex flex-col gap-4">
                {caixa('rc-aceita', aceita, x => { setAceita(x); if (x) limpar('aceita'); }, <>{comLigacaoPrivacidade(f.aceitacao)}{'\u00a0'}*</>, erros.aceita, true)}
                {tem(f.newsletter) && caixa('rc-newsletter', newsletter, setNewsletter, f.newsletter)}
              </div>
              <div className="flex flex-1 flex-col">
                <div className="flex flex-col gap-2 text-[12.5px] leading-[1.6] text-[#50626f]">
                  {tem(f.info_complementar) && <p>{f.info_complementar}</p>}
                  {tem(f.nota_privacidade) && <p>{f.nota_privacidade}</p>}
                </div>
                {erroEnvio && (
                  <p role="alert" className="mt-5 rounded-[10px] border border-[#fecdca] bg-[#fef3f2] px-4 py-3 text-[14px] leading-snug text-[#b42318]">
                    {erroEnvio}
                  </p>
                )}
                <div className="mt-auto pt-5">
                  <button type="submit" disabled={aEnviar} aria-busy={aEnviar || undefined} className={`${botaoEscuro} disabled:cursor-wait disabled:opacity-80`}>
                    {aEnviar ? 'A enviar…' : f.botao}
                  </button>
                </div>
              </div>
            </GrupoFormulario>
          </div>
        </form>
      )}
    </div>
  );
};

// ---------- Perguntas frequentes: por temas, fechadas por defeito, só uma aberta de cada vez ----------
const Perguntas: React.FC<{ temas: { titulo: string; itens: ItemPergunta[] }[] }> = ({ temas }) => {
  const lista = useRef<HTMLDivElement>(null);
  // o «name» já faz isto nos browsers recentes; isto garante o mesmo nos outros
  const aoAbrir = (e: React.SyntheticEvent<HTMLDetailsElement>) => {
    const d = e.currentTarget;
    if (!d.open || !lista.current) return;
    lista.current.querySelectorAll('details[open]').forEach(o => { if (o !== d) (o as HTMLDetailsElement).open = false; });
  };
  // dois temas: duas colunas no computador, uma por baixo da outra no telemóvel
  return (
    <div ref={lista} className={`mt-9 grid gap-x-16 gap-y-12 lg:mt-11 lg:items-start ${temas.length > 1 ? 'lg:grid-cols-2' : ''}`}>
      {temas.map((t, k) => (
        <div key={k} className="rc-tema">
          {tem(t.titulo) && <h3 className="text-[22px] font-bold leading-snug text-gray-900">{t.titulo}</h3>}
          <div className="mt-4 divide-y divide-[#d5e0e9] border-y border-[#d5e0e9]">
            {t.itens.map((x, i) => (
              <details key={i} name="perguntas-recrutamento" className="group" onToggle={aoAbrir}>
                <summary className="vh-pergunta flex w-full cursor-pointer list-none items-center justify-between gap-6 rounded-sm py-5 text-left text-lg font-semibold leading-snug max-md:py-4 max-md:text-[17px] text-gray-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#479fd0] [&::-webkit-details-marker]:hidden">
                  <span>{x.pergunta}</span>
                  <ChevronDown className="vh-seta h-5 w-5 flex-none text-[#0d2233] transition-transform group-open:rotate-180" aria-hidden="true" />
                </summary>
                {tem(x.resposta) && <Paragrafos texto={x.resposta} className="pb-6" classeP="leading-relaxed text-gray-600" />}
              </details>
            ))}
          </div>
        </div>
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
  const imoveis = useCarteira();
  const A = C.abertura, P = C.porque, T = C.trabalho, H = C.ferramentas, F = C.funcao, S = C.processo, G = C.perguntas, K = C.candidatura;
  const passos = S.passos.filter(p => tem(p.titulo) || tem(p.texto));
  const n = Math.min(6, Math.max(2, passos.length));
  const FD = C.candidatura_fundo;
  const fundoImagem = FD && FD.tipo === 'imagem' && temImagem(FD.imagem) ? FD.imagem : undefined;
  const [percurso, setPercurso] = useState<string>(lerPercurso);
  const [recebida, setRecebida] = useState(false);
  // as perguntas por temas; uma sem tema fica no primeiro, e um tema sem perguntas não aparece
  const perguntas = G.itens.filter(x => tem(x.pergunta));
  const temas = [
    { titulo: G.tema_condicoes, itens: perguntas.filter(x => x.tema !== 'requisitos') },
    { titulo: G.tema_requisitos, itens: perguntas.filter(x => x.tema === 'requisitos') },
  ].filter(t => t.itens.length);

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
  // No telemóvel e no tablet, «Candidatar-me» fixo em baixo, à esquerda do botão do telefone (que
  // fica a 24 px do canto e tem 58 px). Aparece depois do topo e esconde-se enquanto a secção da candidatura está à vista.
  const topoRef = useRef<HTMLElement>(null);
  const [verFixo, setVerFixo] = useState(false);
  useEffect(() => {
    const topo = topoRef.current, cand = document.getElementById('candidatura');
    if (!topo || !cand || !('IntersectionObserver' in window)) return;
    const visto = { topo: true, cand: false };
    const io = new IntersectionObserver(entradas => {
      for (const e of entradas) {
        if (e.target === topo) visto.topo = e.isIntersecting;
        else visto.cand = e.isIntersecting;
      }
      setVerFixo(!visto.topo && !visto.cand);
    });
    io.observe(topo);
    io.observe(cand);
    return () => io.disconnect();
  }, [pronto]);

  // candidatura recebida: o percurso volta a «Acesso direto» (uma candidatura nova começa sem percurso) e sai a faixa «antes de se candidatar»
  const aoReceber = () => {
    setRecebida(true);
    setPercurso(ACESSO_DIRETO);
    guardarPercurso(null);
  };

  // à espera da versão publicada no CRM (no máximo 3 s): nunca aparece um texto antigo por um instante
  if (!pronto) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white pt-[72px]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    // 16/12 (pedido do Carlos): os blocos aparecem a subir quando entram no ecrã (lib/aparecer) e os cartões, os passos e as perguntas reagem
    // ao rato (VenderInteracao.css e RecrutamentoInteracao.css). As fotografias ficam paradas.
    <MotionConfig reducedMotion="user">
    <div className="bg-white pt-[72px]">
      {/* O título e a descrição no Google (CRM, secção 10); vazios: os do site */}
      <SEOHead
        title={GO && tem(GO.titulo) ? GO.titulo : undefined}
        description={GO && tem(GO.descricao) ? GO.descricao : undefined}
        url={`https://globalead.pt${pathForLang(lingua, '/recrutamento')}`}
        lang={lingua}
      />

      {/* 1. Topo: o texto à esquerda e a fotografia à direita, com o gradiente azul-escuro. Sem fotografia: só o azul */}
      <section ref={topoRef} className="relative isolate overflow-hidden text-white" style={{ backgroundColor: AZUL_TOPO }} aria-labelledby="rc-titulo">
        {temImagem(A.imagem) && (
          <div className="rc-topo-foto absolute inset-y-0 right-0 hidden w-[74%] max-w-[880px] lg:block xl:w-[64%] min-[1921px]:max-w-[1056px]">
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
        <div className="relative mx-auto max-w-7xl px-4 pb-12 pt-12 sm:px-6 md:pt-16 lg:flex lg:min-h-[600px] lg:items-center lg:px-8 lg:py-20 min-[1921px]:min-h-[720px]">
          <div className="lg:w-[46%]">
            {tem(A.etiqueta) && <motion.p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#83c9ed]" {...aparecer(0.05)}>{A.etiqueta}</motion.p>}
            <motion.h1 id="rc-titulo" className={`text-[32px] font-bold leading-tight md:text-[42px] md:leading-[1.12] ${tem(A.etiqueta) ? 'mt-4' : ''}`} {...aparecer(0.1)}>
              <SemPartir texto={A.titulo} />
            </motion.h1>
            {tem(A.texto) && <motion.div {...aparecer(0.2)}><Paragrafos texto={A.texto} className="mt-5 max-w-xl" classeP="text-base leading-relaxed text-blue-100 md:text-lg" /></motion.div>}
            {tem(A.botao) && (
              <motion.div className="mt-8" {...aparecer(0.3)}>
                <a
                  href={FORMULARIO}
                  className="inline-flex min-h-[48px] items-center justify-center rounded-lg border border-white bg-white px-8 text-base font-semibold text-[#0d2233] transition-colors hover:border-[#79b2e9] hover:bg-[#79b2e9] hover:text-white"
                >
                  {A.botao}
                </a>
              </motion.div>
            )}
          </div>
        </div>
        {temImagem(A.imagem) && (
          <div className="rc-topo-foto relative aspect-[8/7] w-full sm:aspect-[6/5] lg:hidden">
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

      {/* 2. A oportunidade */}
      <RecrutamentoOportunidade c={C.oportunidade} />

      {/* 3. Porquê a Globalead Portugal: cartões brancos sobre um fundo claro */}
      <section className="bg-[#f5f8fb] py-16 md:py-20" aria-labelledby="rc-porque">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.h2 id="rc-porque" className={tituloSeccao} {...aparecer()}><SemPartir texto={P.titulo} /></motion.h2>
          {tem(P.texto) && <motion.div {...aparecer(0.1)}><Paragrafos texto={P.texto} className="mt-4 max-w-3xl" classeP="text-lg leading-relaxed text-gray-600" /></motion.div>}
          <div className="mt-8 grid grid-cols-1 gap-3 md:mt-10 md:auto-rows-fr md:grid-cols-2 md:gap-6 lg:grid-cols-3">
            {P.cartoes.map((x, i) => (
              <motion.div key={i} className="h-full" {...aparecer((i % 3) * 0.12)}>
                {/* 28/12 (pedido do Carlos): as seis descrições com o mesmo tamanho, quatro linhas no computador e no telemóvel (cerca de 140 caracteres cada uma).
                    No telemóvel, o texto fica por baixo do ícone e do título, à largura do cartão; as margens e a letra mudam um pouco com a largura do ecrã
                    para o número de linhas ser sempre igual nos seis. */}
                <div className="vh-cartao grid h-full grid-cols-[56px_minmax(0,1fr)] content-start items-center gap-x-3.5 rounded-2xl border border-[#e3eaf0] bg-white p-5 shadow-[0_1px_3px_rgba(13,34,51,0.05)] max-[374px]:p-4 min-[420px]:p-6 md:block xl:p-7">
                  <span className="flex h-14 w-14 flex-none items-center justify-center rounded-xl bg-[#eaf4fb]">
                    <Icone nome={x.icone} className="h-7 w-7 text-[#1f6fb2]" />
                  </span>
                  <h3 className="text-[17px] font-semibold leading-snug text-gray-900 md:mt-5 md:text-lg">{x.titulo}</h3>
                  {tem(x.texto) && <p className="rc-descricao col-span-2 mt-3 text-[15.5px] leading-relaxed text-gray-600 min-[420px]:text-base md:mt-2 lg:text-[15px] xl:text-base">{x.texto}</p>}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. O que faz um consultor, em cinco passos; o movimento está no componente */}
      <section className="py-16 md:py-20" aria-labelledby="rc-consultor">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.h2 id="rc-consultor" className={tituloSeccao} {...aparecer()}>{T.titulo}</motion.h2>
          {tem(T.texto) && <motion.p className="mt-4 max-w-3xl text-lg leading-relaxed text-gray-600" {...aparecer(0.1)}>{T.texto}</motion.p>}
          <RecrutamentoTrabalho passos={T.passos.map(p => ({ ...p, icone: icone(p.icone) }))} />
        </div>
      </section>

      {/* 5. O CRM: à esquerda o texto; à direita a imagem com pop-ups, só com dados fictícios */}
      <section className="overflow-x-clip bg-[#f5f8fb] py-16 md:py-20" aria-labelledby="rc-ferramentas">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:px-8 xl:grid-cols-[minmax(0,0.68fr)_minmax(0,1.32fr)]">
          <motion.div {...aparecer()}>
            {tem(H.etiqueta) && <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#479fd0]">{H.etiqueta}</p>}
            <h2 id="rc-ferramentas" className={`${tituloSeccao} ${tem(H.etiqueta) ? 'mt-4' : ''}`}>{H.titulo}</h2>
            {tem(H.texto) && <p className="mt-4 text-lg leading-relaxed text-gray-600">{H.texto}</p>}
            <ul className="mt-6 space-y-3">
              {H.pontos.filter(tem).map(x => (
                <li key={x} className="flex items-start gap-3 text-base leading-snug text-[#243b4c]">
                  <Check className="mt-0.5 h-5 w-5 flex-none text-[#479fd0]" aria-hidden="true" />
                  <span className="[text-wrap:balance]">{x}</span>
                </li>
              ))}
            </ul>
          </motion.div>
          <RecrutamentoCrm />
        </div>
      </section>

      {/* 6 e 7. O marketing e a carteira: desenhos com os imóveis que estão no site */}
      <RecrutamentoMarca c={C.marca} imoveis={imoveis} />
      <RecrutamentoImoveis c={C.carteira} imoveis={imoveis} />

      {/* 8. Oportunidade em aberto: fundo azul com o padrão do símbolo da Globalead; os dois percursos, cada um com o seu botão para o formulário */}
      <RecrutamentoPerfis fundo={<PadraoLogo />} perfis={F.perfis} formulario={FORMULARIO} aoEscolher={irParaFormulario}>
        <motion.div {...aparecer()}>
          {tem(F.etiqueta) && (
            <p className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#79b2e9]">
              <span aria-hidden="true" className="relative h-2 w-2 flex-none"><span className="rc-pulsa absolute inset-0 rounded-full bg-[#79b2e9]" /><span className="absolute inset-0 rounded-full bg-[#79b2e9]" /></span>
              {F.etiqueta}
            </p>
          )}
          <h2 id="rc-funcao" className={`text-3xl font-bold leading-tight [text-wrap:balance] md:text-4xl ${tem(F.etiqueta) ? 'mt-4' : ''}`}><SemPartir texto={F.titulo} /></h2>
        </motion.div>
      </RecrutamentoPerfis>

      {/* 9 e 10. Os primeiros passos de quem começa e as condições */}
      <RecrutamentoPassos c={C.primeiros_passos} />
      <RecrutamentoCondicoes c={C.condicoes} />

      {/* 11. Processo de seleção: os passos partilham as mesmas linhas (número, título, texto), centrados no computador; a linha passa pelo centro dos círculos e
          enche-se de azul, de um passo para o seguinte. No telemóvel, o número fica à esquerda do texto */}
      <section className="py-16 md:py-20" aria-labelledby="rc-processo">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.h2 id="rc-processo" className={tituloSeccao} {...aparecer()}><SemPartir texto={S.titulo} /></motion.h2>
          <div className="relative mt-10">
            <span
              aria-hidden="true"
              className="absolute top-[22px] hidden h-px bg-gray-200 md:block"
              style={{ left: `calc((100% - ${n - 1} * 1.5rem) / ${2 * n})`, right: `calc((100% - ${n - 1} * 1.5rem) / ${2 * n})` }}
            />
            <motion.span
              aria-hidden="true"
              className="absolute top-[21px] hidden h-[3px] md:block"
              style={{ left: `calc((100% - ${n - 1} * 1.5rem) / ${2 * n})`, right: `calc((100% - ${n - 1} * 1.5rem) / ${2 * n})` }}
              initial="vazia" whileInView="cheia" viewport={{ once: true }}
            >
              <motion.span className="rc-linha-processo block h-full origin-left rounded-full bg-[#79b2e9]" variants={{ vazia: { scaleX: 0 }, cheia: { scaleX: 1, transition: { duration: 1.8, ease: 'easeInOut', delay: 0.3 } } }} />
            </motion.span>
            <ol className={`relative grid grid-cols-1 md:gap-x-6 md:gap-y-0 gap-7 ${COLUNAS_PASSOS[n]}`}>
              {passos.map((p, i) => (
                <motion.li key={i} className="vh-etapa max-md:grid max-md:grid-cols-[44px_minmax(0,1fr)] max-md:gap-x-5 md:row-span-3 md:grid md:grid-rows-subgrid" {...aparecer(i * 0.12)}>
                  <span className="vh-ponto relative mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#0d2233] text-lg font-bold text-white ring-8 ring-white max-md:row-span-2">
                    {i + 1}
                  </span>
                  <h3 className="mt-5 text-center text-lg font-semibold text-gray-900 max-md:mt-2 max-md:text-left">{p.titulo}</h3>
                  <div>{tem(p.texto) && <Paragrafos texto={p.texto} className="mt-1.5 text-center max-md:text-left" classeP="leading-relaxed text-gray-700" />}</div>
                </motion.li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* 12. Perguntas frequentes, sempre antes do formulário (pedido do Carlos, 28/12) */}
      <section className="bg-[#f5f8fb] py-16 md:py-20" aria-labelledby="rc-perguntas">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.h2 id="rc-perguntas" className={tituloSeccao} {...aparecer()}><SemPartir texto={G.titulo} /></motion.h2>
          <motion.div {...aparecer(0.1)}><Perguntas temas={temas} /></motion.div>
        </div>
      </section>

      {/* 13. Candidatura: o fundo escolhido no editor do CRM (padrão com o logótipo, ou fotografia com a camada azul); o título e o texto em cima, o formulário a toda a
          largura e, por baixo, os contactos para quem prefere falar primeiro */}
      <section id="candidatura" className="relative isolate scroll-mt-20 overflow-hidden bg-[#0a2d49] py-14 text-white md:py-20" aria-labelledby="rc-final">
        {fundoImagem ? <FundoImagem im={fundoImagem} /> : <PadraoLogo />}
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div {...aparecer()}>
            {tem(K.etiqueta) && <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#83c9ed]">{K.etiqueta}</p>}
            <h2 id="rc-final" className={`text-3xl font-bold leading-tight md:text-4xl ${tem(K.etiqueta) ? 'mt-4' : ''}`}><SemPartir texto={K.titulo} /></h2>
            {tem(K.texto) && <Paragrafos texto={K.texto} className="mt-5 max-w-[840px]" classeP="text-base leading-relaxed text-white/85 md:text-lg" />}
          </motion.div>
          {/* só esbate, sem subir: os botões «Candidatar-me» levam a este formulário e a página tem de parar no sítio certo */}
          <motion.div className="mt-8 md:mt-10" {...esbater(0.12)}>
            <FormularioCandidatura f={C.formulario} versaoTextos={versao} percurso={percurso} aoReceber={aoReceber} />
          </motion.div>
          {!recebida && <RecrutamentoContactos c={K} />}
        </div>
      </section>

      <AnimatePresence>
        {verFixo && (
          <motion.a
            key="candidatar-fixo"
            href={FORMULARIO}
            onClick={irParaFormulario(-1)}
            className="fixed bottom-[27px] left-4 right-[94px] z-40 flex h-[52px] items-center justify-center rounded-full bg-[#0a2d49] px-5 text-[15px] font-bold text-white shadow-[0_8px_24px_rgba(10,45,73,0.35)] lg:hidden"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
          >
            {K.botao_fixo}
          </motion.a>
        )}
      </AnimatePresence>
    </div>
    </MotionConfig>
  );
};

export default RecrutamentoPage;
