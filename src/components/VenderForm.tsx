import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react';
import { sendEmail, FormData } from '../utils/emailService';
import { trackEvent } from './Analytics';
import { chaveFormulario, type CampoFormulario } from '../lib/paginaVender';

// Formulário curto dos proprietários (página /vender, no fim): pedido de estudo de mercado. Entra no CRM como pedido de venda (Vendedores).
// A origem vai escondida no próprio link:  ?o=escritorio|montra|cartoes|folhetos|placas (QR codes)   ?r=<código> (recomendação)
// Obrigatórios: nome, telefone, email, concelho, tipo de imóvel e a autorização de contacto sobre o pedido (12/12: o telefone e
// o email passaram a ser os dois obrigatórios, nos dois formulários; antes bastava um).
// As perguntas «já está à venda?» e «quando pensa vender?» passaram para a primeira conversa.
// Três escolhas separadas e desmarcadas: também quer comprar, autorização de contacto (obrigatória) e newsletter (opcional).
// Com a newsletter marcada, segue também o texto apresentado e a versão do formulário (a prova do consentimento no CRM).
// Nada é enviado automaticamente ao proprietário: só o email interno de aviso e a entrada no CRM.
// 07/12 (noite): a página tem dois formulários iguais (o intermédio, depois de «Como ajudamos», e o final): o mesmo componente,
// os mesmos campos, validações, autorizações, mensagens e o mesmo caminho para o CRM. Cada um tem os seus identificadores
// (prefixo dos campos e id do formulário) e manda a sua origem («Formulário intermédio» / «Formulário final»), que fica no CRM.
// 08/12 (briefing do Carlos, só o formulário intermédio): disposicao="faixa" — sem o título do cartão, sem a nota dos
// obrigatórios e sem a frase por baixo do botão; no computador, os campos em duas colunas (Nome | Telefone, Email | Freguesia,
// Concelho | Mensagem e, por baixo, o Tipo de imóvel, com a Mensagem a descer até ao fim) e, numa terceira coluna separada por
// uma linha, as três caixas (sem asterisco), o texto legal e o botão; no telemóvel, tudo numa coluna. Os campos, as validações,
// as autorizações e o que vai para o CRM são os mesmos (o formulário final continua com a disposição de sempre, «cartao»).
// 12/12 (imagem do Carlos, só a página inicial): disposicao="painel" — os mesmos campos, pela mesma ordem, da «faixa», mas numa
// caixa clara e um pouco transparente, dentro do painel azul com a fotografia (PainelEstudoMercado): sem linhas a separar as
// colunas, com as caixas de marcar maiores e o botão em baixo, à altura do fim dos campos. Sem asteriscos, como na imagem: é
// tudo obrigatório menos o que tem «(opcional)» no rótulo.
// Envios duplos: um formulário não envia duas vezes ao mesmo tempo (duplo clique) e o mesmo pedido, já recebido nesta visita
// (nos últimos 30 minutos, em qualquer dos dois formulários), não segue outra vez: aparece só a mensagem de sucesso.
const NEWSLETTER_VERSAO = 'vender-2026-11-27';
// 12/12 (pedidos do Carlos: «Apenas vamos mexer na versão de computador»; «A versão para telemovel nao quero mexer»): o formulário
// final tem uma versão de computador, a partir de 1280 px (o «xl» do site: é aí que o cabeçalho passa ao menu de computador).
// Só Nome, Telefone, Email, Concelho e Tipo de imóvel, em três colunas; uma só caixa (a autorização de contacto, com o texto
// próprio «autorizaComputador») e o botão ao lado do texto legal. Sem Freguesia, Mensagem, «comprar» e newsletter.
// Abaixo de 1280 px (telemóvel e tablet) fica como estava, menos o que o Carlos pediu depois de ver o telemóvel (12/12):
// «remover isto» (a frase por baixo do botão) e «Todos os campos sao obrigatorios menos os opcionais».
// Depois pediu o mesmo para o formulário intermédio («Quero os campos obrigatorios nos formularios»): nos dois formulários, o
// telefone e o email são obrigatórios, cada um com o seu aviso, sem a nota «telefone ou email» e sem a frase por baixo do botão.
const COMPUTADOR = '(min-width: 1280px)';
const ehComputador = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(COMPUTADOR).matches;
function useComputador(ativo: boolean): boolean {
  const [sim, setSim] = useState(() => ativo && ehComputador());
  useEffect(() => {
    if (!ativo || typeof window.matchMedia !== 'function') return;
    const m = window.matchMedia(COMPUTADOR);
    const mudar = () => setSim(m.matches);
    mudar();
    if (m.addEventListener) m.addEventListener('change', mudar); else m.addListener(mudar);
    return () => { if (m.removeEventListener) m.removeEventListener('change', mudar); else m.removeListener(mudar); };
  }, [ativo]);
  return ativo && sim;
}
// o exemplo dentro do campo do telefone (o mesmo nas duas disposições; não é o número de ninguém)
const EXEMPLO_TELEFONE = '910 000 000';

// o formulário intermédio fica com o id de sempre: o botão «Quanto vale a minha casa?» do cabeçalho (Header.tsx) desce até ele
export const ID_FORMULARIO = 'pedido-estudo';
export const ID_FORMULARIO_FINAL = 'pedido-estudo-final';

// valor guardado no CRM (em português, igual nos dois idiomas; nunca muda) -> o texto que aparece (editável no CRM)
const TIPOS_IMOVEL: [string, CampoFormulario][] = [
  ['Apartamento', 'tipoApartamento'],
  ['Moradia', 'tipoMoradia'],
  ['Terreno', 'tipoTerreno'],
  ['Prédio', 'tipoPredio'],
  ['Outros', 'tipoOutros']
];
const CHAVE_LINK = 'globalead_vender_link';
// os pedidos recebidos nesta visita (impressão dos dados → hora), para o mesmo pedido não seguir duas vezes
const CHAVE_ENVIADOS = 'globalead_vender_enviados';
const REPETIDO_MS = 30 * 60 * 1000;
const limpo = (v: string | null) => (v ?? '').trim().toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40);

// o «o» e o «r» do link (guardados nesta visita, para não se perderem se a pessoa navegar no site antes de preencher)
function lerLink(): { o: string; r: string } {
  try {
    const q = new URLSearchParams(window.location.search);
    const o = limpo(q.get('o')), r = limpo(q.get('r'));
    if (o || r) {
      sessionStorage.setItem(CHAVE_LINK, JSON.stringify({ o, r }));
      return { o, r };
    }
    const g = sessionStorage.getItem(CHAVE_LINK);
    return g ? JSON.parse(g) : { o: '', r: '' };
  } catch {
    return { o: '', r: '' };
  }
}

// a impressão de um pedido: os mesmos dados (sem maiúsculas, espaços a mais nem a formatação do telefone) = o mesmo pedido
const impressao = (f: FormData, comprar: boolean, newsletter: boolean) => {
  const n = (v: unknown) => String(v ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
  return JSON.stringify([
    n(f.nome), n(f.telemovel).replace(/\D/g, ''), n(f.email), n(f.concelho), n(f.freguesia), n(f.escolha_imovel), n(f.mensagem), comprar, newsletter
  ]);
};
function lerEnviados(): Record<string, number> {
  try {
    const g = JSON.parse(sessionStorage.getItem(CHAVE_ENVIADOS) || '{}');
    return g && typeof g === 'object' && !Array.isArray(g) ? g : {};
  } catch {
    return {};
  }
}
const jaEnviado = (chave: string) => {
  const quando = Number(lerEnviados()[chave]);
  return Number.isFinite(quando) && Date.now() - quando < REPETIDO_MS;
};
function marcarEnviado(chave: string) {
  try {
    const agora = Date.now();
    const g = Object.fromEntries(Object.entries(lerEnviados()).filter(([, q]) => agora - Number(q) < REPETIDO_MS));
    g[chave] = agora;
    sessionStorage.setItem(CHAVE_ENVIADOS, JSON.stringify(g));
  } catch {
    // sem sessionStorage: fica só o bloqueio do duplo clique
  }
}

const VAZIO: FormData = {
  nome: '',
  telemovel: '',
  email: '',
  concelho: '',
  freguesia: '',
  escolha_imovel: '',
  mensagem: '',
  page: 'vender'
};

type Campo = 'nome' | 'telemovel' | 'email' | 'concelho' | 'tipo' | 'autoriza';
type Erros = Partial<Record<Campo, string>>;
// ordem do formulário: é o primeiro campo com erro que recebe o cursor (o id do campo, sem o prefixo do formulário)
const ORDEM: [Campo, string][] = [
  ['nome', 'nome'], ['telemovel', 'telefone'], ['email', 'email'],
  ['concelho', 'concelho'], ['tipo', 'tipo-0'], ['autoriza', 'autoriza']
];

// O aspeto dos campos é o do formulário «Fale connosco» do site (página Imóveis), com os rótulos maiores para se lerem bem
const labelClass = 'block text-[12px] font-semibold uppercase tracking-[0.06em] text-[#50626f]';
// exemplo: a cor do exemplo dentro do campo (no painel da página inicial, mais escura, como na imagem do Carlos)
const fieldClass = (erro?: boolean, exemplo = 'placeholder-[#8b979e]') =>
  `w-full min-h-[50px] rounded-[10px] border bg-white px-3.5 py-3 text-[15px] text-[#102535] ${exemplo} ` +
  'transition-[border-color,box-shadow] duration-200 focus:outline-none focus:ring-[3px] ' +
  (erro ? 'border-[#d92d20] focus:border-[#d92d20] focus:ring-[#d92d20]/15' : 'border-[#d8e0e5] focus:border-[#479fd0] focus:ring-[#479fd0]/[0.12]');
const erroClass = 'mt-1.5 text-[13px] leading-snug text-[#b42318]';
// a faixa (formulário intermédio, 08/12): os rótulos um pouco mais escuros, como na imagem de referência do Carlos
const labelFaixa = 'block text-[12px] font-bold uppercase tracking-[0.06em] text-[#243b4c]';
// o painel azul da página inicial (12/12): os rótulos maiores e quase pretos, também como na imagem do Carlos
const labelPainel = 'block text-[13px] font-bold uppercase tracking-[0.02em] text-[#0d2233]';
const EXEMPLO_PAINEL = 'placeholder-[#6b7680]';

// Os textos do formulário vêm do CRM (Site globalead.pt › Vender, secção 10); um texto vazio usa a tradução de origem.
// Só os textos: os campos, os tipos de imóvel (o valor que vai para o CRM), o que é obrigatório, as validações e o que vai
// para o CRM ficam aqui no código.
// prefixo: o início dos ids dos campos (cada formulário o seu: «vdi» e «vdf»); idFormulario: o id do formulário; origem: o que
// fica no CRM («Formulário intermédio» ou «Formulário final»)
type VenderFormProps = {
  textos?: Partial<Record<CampoFormulario, string>>; versao?: string; prefixo?: string; idFormulario?: string; origem?: string;
  disposicao?: 'cartao' | 'faixa' | 'painel';
};

const VenderForm: React.FC<VenderFormProps> = ({ textos, versao, prefixo = 'vd', idFormulario = ID_FORMULARIO, origem = '', disposicao = 'cartao' }) => {
  const idDe = (sufixo: string) => `${prefixo}-${sufixo}`;
  const painel = disposicao === 'painel';
  // o painel tem os campos da faixa, só com outro aspeto
  const faixa = disposicao === 'faixa' || painel;
  const rotuloFaixa = painel ? labelPainel : labelFaixa;
  const obrigatorio = painel ? '' : ' *';
  // a versão de computador do formulário final (ver COMPUTADOR)
  const computador = useComputador(disposicao === 'cartao');
  const { t, i18n } = useTranslation();
  const tx = (k: CampoFormulario) => (textos?.[k] || '').trim() || t(chaveFormulario(k));
  const [formData, setFormData] = useState<FormData>(VAZIO);
  const [comprar, setComprar] = useState(false);
  const [autoriza, setAutoriza] = useState(false);
  const [newsletter, setNewsletter] = useState(false);
  const [link, setLink] = useState({ o: '', r: '' });
  const [erros, setErros] = useState<Erros>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const sucessoRef = useRef<HTMLDivElement>(null);
  // o bloqueio do duplo clique (o estado só muda depois do clique seguinte já ter entrado)
  const aEnviar = useRef(false);

  useEffect(() => { setLink(lerLink()); }, []);
  useEffect(() => { if (submitStatus === 'success') sucessoRef.current?.focus(); }, [submitStatus]);

  const limparErro = (...campos: Campo[]) =>
    setErros(prev => {
      if (!campos.some(c => prev[c])) return prev;
      const novo = { ...prev };
      campos.forEach(c => delete novo[c]);
      return novo;
    });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (name === 'nome') limparErro('nome');
    if (name === 'telemovel') limparErro('telemovel');
    if (name === 'email') limparErro('email');
    if (name === 'concelho') limparErro('concelho');
  };

  const validar = (): Erros => {
    const e: Erros = {};
    const tel = String(formData.telemovel || '').trim();
    const mail = String(formData.email || '').trim();
    if (!String(formData.nome || '').trim()) e.nome = tx('erroNome');
    if (!tel) e.telemovel = tx('erroSemTelefone');
    if (!mail) e.email = tx('erroSemEmail');
    if (tel && tel.replace(/\D/g, '').length < 9) e.telemovel = tx('erroTelefone');
    if (mail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail)) e.email = tx('erroEmail');
    if (!String(formData.concelho || '').trim()) e.concelho = tx('erroConcelho');
    if (!formData.escolha_imovel) e.tipo = tx('erroTipo');
    if (!autoriza) e.autoriza = tx('erroAutoriza');
    return e;
  };

  const limparFormulario = () => {
    setFormData(VAZIO);
    setComprar(false);
    setAutoriza(false);
    setNewsletter(false);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (aEnviar.current) return;
    const encontrados = validar();
    setErros(encontrados);
    const primeiro = ORDEM.find(([c]) => encontrados[c]);
    if (primeiro) {
      document.getElementById(idDe(primeiro[1]))?.focus();
      return;
    }
    // o mesmo pedido já foi recebido nesta visita (neste ou no outro formulário): não segue outra vez
    const chave = impressao(formData, comprar, newsletter);
    if (jaEnviado(chave)) {
      setSubmitStatus('success');
      limparFormulario();
      return;
    }
    aEnviar.current = true;
    setIsSubmitting(true);
    setSubmitStatus('idle');
    // A versão dos textos que a pessoa viu (a versão do CRM publicada) e o idioma: com ela e com os textos das autorizações,
    // o pedido guarda a prova exata do que foi aceite, mesmo que os textos mudem depois no CRM
    const versaoTextos = `${versao || NEWSLETTER_VERSAO} (${i18n.language || 'pt'})`;
    try {
      // no computador não há Freguesia, Mensagem, «comprar» nem newsletter: vão vazios
      const success = await sendEmail({
        ...formData,
        ...(computador ? { freguesia: '', mensagem: '' } : {}),
        assunto: 'Pedido de estudo de mercado',
        distrito: formData.concelho,
        tambem_comprar: computador ? false : comprar,
        autoriza_contacto: autoriza,
        autoriza_texto: tx(computador ? 'autorizaComputador' : 'autorizaContacto'),
        formulario_versao: versaoTextos,
        newsletter: computador ? false : newsletter,
        ...(newsletter && !computador ? { newsletter_texto: tx('newsletter'), newsletter_versao: versaoTextos } : {}),
        link_o: link.o,
        link_r: link.r,
        ...(origem ? { formulario_origem: origem } : {})
      });
      if (success) {
        marcarEnviado(chave);
        // Medição (Google Analytics do site, só para quem aceitou os cookies): pedidos enviados, com a origem do link
        trackEvent('pedido_estudo_mercado', { origem: link.o ? `qr-${link.o}` : link.r ? 'recomendacao' : 'site', formulario: prefixo });
        setSubmitStatus('success');
        limparFormulario();
      } else {
        setSubmitStatus('error');
      }
    } catch (error) {
      console.error('Erro ao enviar o pedido de estudo de mercado:', error);
      setSubmitStatus('error');
    } finally {
      aEnviar.current = false;
      setIsSubmitting(false);
    }
  };

  // erro: texto a mostrar por baixo do campo (que fica também pintado)
  const campo = (id: string, nome: keyof FormData, rotulo: string, erro: string | undefined, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => {
    return (
      <div>
        <label htmlFor={id} className={faixa ? rotuloFaixa : labelClass}>{rotulo}</label>
        <input
          id={id}
          name={nome}
          value={String(formData[nome] ?? '')}
          onChange={handleChange}
          aria-required={painel && nome !== 'freguesia' ? true : undefined}
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? `${id}-erro` : undefined}
          className={`mt-2 ${fieldClass(!!erro, painel ? EXEMPLO_PAINEL : undefined)}${faixa ? ' min-h-[46px] py-2.5' : ''}`}
          {...extra}
        />
        {erro && <p id={`${id}-erro`} className={erroClass}>{erro}</p>}
      </div>
    );
  };

  const caixa = (id: string, marcado: boolean, mudar: (v: boolean) => void, texto: React.ReactNode, erro?: string) => {
    const entrada = (classe: string) => (
      <input
        id={id}
        type="checkbox"
        checked={marcado}
        onChange={e => mudar(e.target.checked)}
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro ? `${id}-erro` : undefined}
        className={classe}
      />
    );
    return (
      <div>
        <label htmlFor={id} className="flex cursor-pointer items-start gap-3">
          {painel ? (
            // no painel, uma caixa branca de cantos redondos, igual em todos os aparelhos (a do sistema muda de um para outro)
            <span className="relative mt-px flex h-5 w-5 flex-none">
              {entrada(`peer h-5 w-5 cursor-pointer appearance-none rounded-[5px] border bg-white transition-colors checked:border-[#0d2233] checked:bg-[#0d2233] focus:outline-none focus-visible:ring-[3px] focus-visible:ring-[#479fd0]/50 ${erro ? 'border-[#d92d20]' : 'border-[#8493a1]'}`)}
              <Check aria-hidden="true" strokeWidth={3.5} className="pointer-events-none absolute inset-0 m-auto h-3.5 w-3.5 text-white opacity-0 peer-checked:opacity-100" />
            </span>
          ) : entrada('mt-[3px] h-[18px] w-[18px] min-w-[18px] accent-[#0a2d49]')}
          <span className={`text-[14px] leading-[1.5] ${painel ? 'text-[#0d2233]' : 'text-[#243b4c]'}`}>{texto}</span>
        </label>
        {erro && <p id={`${id}-erro`} className={`${erroClass} ${painel ? 'pl-8' : 'pl-[30px]'}`}>{erro}</p>}
      </div>
    );
  };

  const erroDoEnvio = submitStatus === 'error' && (
    <p className="mt-4 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800" role="alert">{tx('erroEnvio')}</p>
  );
  const botao = (classe: string) => (
    <button type="submit" disabled={isSubmitting} className={classe}>
      {isSubmitting ? tx('aEnviar') : tx('enviar')}
    </button>
  );
  // ligacao: classes a mais para a ligação (no computador, a «Política de privacidade» nunca se parte em duas linhas)
  const textoLegal = (classe: string, ligacao = '') => (
    <p className={classe}>
      {tx('rgpd')}{' '}
      <Link to="/politica-privacidade" className={`font-medium text-[#243b4c] underline underline-offset-2${ligacao ? ` ${ligacao}` : ''}`}>{tx('privacidade')}</Link>
    </p>
  );
  const tipos = (forma: string) => TIPOS_IMOVEL.map(([valor, chave], i) => {
    const ativo = formData.escolha_imovel === valor;
    return (
      <label
        key={valor}
        className={`inline-flex min-h-[42px] cursor-pointer items-center ${forma} font-medium transition-colors focus-within:ring-[3px] focus-within:ring-[#479fd0]/25 ${
          ativo
            ? 'border-[#0a2d49] bg-[#0a2d49] text-white'
            : `${erros.tipo ? 'border-[#d92d20]' : 'border-[#d8e0e5]'} bg-white text-[#243b4c] hover:border-[#0a2d49]`
        }`}
      >
        <input
          id={idDe(`tipo-${i}`)}
          type="radio"
          name="escolha_imovel"
          value={valor}
          checked={ativo}
          onChange={() => { setFormData(prev => ({ ...prev, escolha_imovel: valor })); limparErro('tipo'); }}
          className="sr-only"
        />
        {tx(chave)}
      </label>
    );
  });

  // A faixa (formulário intermédio, 08/12): a ordem no código é a do telemóvel (Nome, Telefone, Email, Concelho, Freguesia,
  // Tipo, Mensagem); no computador, cada campo vai para a sua linha e coluna (sm:col-start / sm:row-start), como no briefing.
  // O telefone e o email levam os dois asterisco (como na imagem de referência) e, desde 12/12, são os dois obrigatórios.
  const camposFaixa = (
    <div className="grid grid-cols-1 gap-y-8 lg:grid-cols-[minmax(0,2.35fr)_minmax(0,1fr)]">
      <div className={`grid grid-cols-1 gap-x-5 gap-y-5 sm:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] ${painel ? 'xl:gap-x-8' : 'lg:pr-8 xl:gap-x-6 xl:pr-9'}`}>
        <div className="sm:col-start-1 sm:row-start-1">
          {campo(idDe('nome'), 'nome', `${tx('nome')}${obrigatorio}`, erros.nome, { type: 'text', autoComplete: 'name', placeholder: tx('nomePlaceholder'), maxLength: 120 })}
        </div>
        <div className="sm:col-start-2 sm:row-start-1">
          {campo(idDe('telefone'), 'telemovel', `${tx('telefone')}${obrigatorio}`, erros.telemovel, { type: 'tel', autoComplete: 'tel', inputMode: 'tel', placeholder: EXEMPLO_TELEFONE, maxLength: 40 })}
        </div>
        <div className="sm:col-start-1 sm:row-start-2">
          {campo(idDe('email'), 'email', `${tx('email')}${obrigatorio}`, erros.email, { type: 'email', autoComplete: 'email', placeholder: tx('emailPlaceholder'), maxLength: 200 })}
        </div>
        <div className="sm:col-start-1 sm:row-start-3">
          {campo(idDe('concelho'), 'concelho', `${tx('concelho')}${obrigatorio}`, erros.concelho, { type: 'text', autoComplete: 'address-level2', placeholder: tx('concelhoPlaceholder'), maxLength: 80 })}
        </div>
        <div className="sm:col-start-2 sm:row-start-2">
          {campo(idDe('freguesia'), 'freguesia', tx('freguesia'), undefined, { type: 'text', placeholder: tx('freguesiaPlaceholder'), maxLength: 80 })}
        </div>
        <fieldset className="sm:col-start-1 sm:row-start-4" aria-describedby={erros.tipo ? idDe('tipo-erro') : undefined}>
          <legend className={rotuloFaixa}>{tx('tipoImovel')}{obrigatorio}</legend>
          {/* no painel (computador), os cinco tipos enchem a linha, à largura do campo de cima */}
          <div className={`mt-2 flex flex-wrap gap-2 ${painel ? '' : 'lg:gap-1.5'}`}>
            {tipos(`rounded-[10px] border px-4 text-[14px] lg:min-h-[40px] lg:px-2.5 lg:text-[12.5px]${painel ? ' xl:flex-auto xl:justify-center xl:px-2' : ''}`)}
          </div>
          {erros.tipo && <p id={idDe('tipo-erro')} className={erroClass}>{erros.tipo}</p>}
        </fieldset>
        <div className="flex flex-col sm:col-start-2 sm:row-span-2 sm:row-start-3">
          <label htmlFor={idDe('mensagem')} className={rotuloFaixa}>{tx('mensagem')}</label>
          <textarea
            id={idDe('mensagem')}
            name="mensagem"
            rows={4}
            value={formData.mensagem}
            onChange={handleChange}
            maxLength={1500}
            placeholder={tx('mensagemPlaceholder')}
            className={`mt-2 ${fieldClass(false, painel ? EXEMPLO_PAINEL : undefined)} min-h-[120px] flex-1 resize-y py-2.5`}
          />
        </div>
      </div>

      <div className={`flex flex-col ${painel ? 'gap-4 lg:pl-6 lg:pt-1 xl:pl-10' : 'gap-3.5 border-t border-[#dbe3ea] pt-7 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-1 xl:pl-9'}`}>
        {caixa(idDe('comprar'), comprar, setComprar, tx('comprar'))}
        {caixa(idDe('autoriza'), autoriza, v => { setAutoriza(v); if (v) limparErro('autoriza'); }, tx('autorizaContacto'), erros.autoriza)}
        {caixa(idDe('newsletter'), newsletter, setNewsletter, tx('newsletter'))}
        {textoLegal(`mt-1 text-[12px] leading-[1.6] ${painel ? 'text-[#43535f]' : 'text-[#697a86]'}`)}
        {erroDoEnvio}
        {botao(`${painel ? 'mt-2 lg:mt-auto lg:px-2 xl:px-6' : 'mt-2'} min-h-[50px] w-full rounded-[10px] bg-[#0d2233] px-6 text-[15px] font-bold text-white transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-[#123c5c] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-[#83c9ed]/55 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0`)}
      </div>
    </div>
  );

  const camposComputador = (
    <>
      <div className="mb-6 flex items-baseline justify-between gap-6 border-b border-[#e3e8eb] pb-4">
        <h3 className="text-xl font-bold text-[#0a2d49]">{tx('cartaoTitulo')}</h3>
        <p className="text-[13px] text-[#697a86]">{tx('obrigatorios')}</p>
      </div>

      <div className="grid grid-cols-3 gap-x-5 gap-y-5">
        {campo(idDe('nome'), 'nome', `${tx('nome')} *`, erros.nome, { type: 'text', autoComplete: 'name', placeholder: tx('nomePlaceholder'), maxLength: 120 })}
        {campo(idDe('telefone'), 'telemovel', `${tx('telefone')} *`, erros.telemovel, { type: 'tel', autoComplete: 'tel', inputMode: 'tel', placeholder: EXEMPLO_TELEFONE, maxLength: 40 })}
        {campo(idDe('email'), 'email', `${tx('email')} *`, erros.email, { type: 'email', autoComplete: 'email', placeholder: tx('emailPlaceholder'), maxLength: 200 })}
        {campo(idDe('concelho'), 'concelho', `${tx('concelho')} *`, erros.concelho, { type: 'text', autoComplete: 'address-level2', placeholder: tx('concelhoPlaceholder'), maxLength: 80 })}
        <fieldset className="col-span-2" aria-describedby={erros.tipo ? idDe('tipo-erro') : undefined}>
          <legend className={labelClass}>{tx('tipoImovel')} *</legend>
          <div className="mt-2 flex flex-wrap gap-2">{tipos('rounded-full border px-4 text-[14px]')}</div>
          {erros.tipo && <p id={idDe('tipo-erro')} className={erroClass}>{erros.tipo}</p>}
        </fieldset>
      </div>

      <div className="mt-6 flex items-center gap-6">
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          {caixa(idDe('autoriza'), autoriza, v => { setAutoriza(v); if (v) limparErro('autoriza'); }, <>{tx('autorizaComputador')} *</>, erros.autoriza)}
          {textoLegal('text-[12px] leading-[1.6] text-[#697a86] [text-wrap:pretty]', 'whitespace-nowrap')}
        </div>
        <div className="flex-none">{botao('min-h-[48px] whitespace-nowrap rounded-full bg-[#0a2d49] px-6 text-[14px] font-bold text-white transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-[#123c5c] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-[#83c9ed]/55 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0')}</div>
      </div>

      {erroDoEnvio}
    </>
  );

  return (
    <form
      id={idFormulario}
      onSubmit={handleSubmit}
      noValidate
      className={painel
        ? 'scroll-mt-24 rounded-[20px] bg-white/[0.82] px-4 py-6 text-[#0d2233] sm:px-7 sm:py-8 lg:backdrop-blur-md xl:px-9 xl:py-9'
        : faixa
        ? 'scroll-mt-24 bg-[#f3f6f9] px-5 py-7 text-[#102535] sm:px-8 sm:py-8 xl:px-9 xl:py-9'
        : 'scroll-mt-24 rounded-[18px] bg-[#fbfbfa] px-5 pb-6 pt-6 text-[#102535] sm:rounded-[22px] sm:px-9 sm:pb-8 sm:pt-8'}
    >
      {submitStatus === 'success' ? (
        <div ref={sucessoRef} tabIndex={-1} className="py-8 outline-none" aria-live="polite">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#79b2e9] text-white">
            <Check className="h-6 w-6" aria-hidden="true" />
          </span>
          <h3 className="mt-5 text-xl font-bold text-[#0a2d49]">{tx('sucessoTitulo')}</h3>
          <p className="mt-2 max-w-[420px] text-[15px] leading-relaxed text-[#50626f]">{tx('sucesso')}</p>
          <button type="button" onClick={() => setSubmitStatus('idle')} className="mt-6 text-sm font-semibold text-[#0a2d49] underline underline-offset-4">
            {tx('outroPedido')}
          </button>
        </div>
      ) : faixa ? camposFaixa : computador ? camposComputador : (
        <>
          <div className="mb-6 border-b border-[#e3e8eb] pb-4">
            <h3 className="text-xl font-bold text-[#0a2d49]">{tx('cartaoTitulo')}</h3>
            <p className="mt-1 text-[13px] text-[#697a86]">{tx('obrigatorios')}</p>
          </div>

          <div className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              {campo(idDe('nome'), 'nome', `${tx('nome')} *`, erros.nome, { type: 'text', autoComplete: 'name', placeholder: tx('nomePlaceholder'), maxLength: 120 })}
            </div>

            <div className="grid grid-cols-1 gap-x-4 gap-y-5 sm:col-span-2 sm:grid-cols-2">
              {campo(idDe('telefone'), 'telemovel', `${tx('telefone')} *`, erros.telemovel, { type: 'tel', autoComplete: 'tel', inputMode: 'tel', placeholder: EXEMPLO_TELEFONE, maxLength: 40 })}
              {campo(idDe('email'), 'email', `${tx('email')} *`, erros.email, { type: 'email', autoComplete: 'email', placeholder: tx('emailPlaceholder'), maxLength: 200 })}
            </div>

            {campo(idDe('concelho'), 'concelho', `${tx('concelho')} *`, erros.concelho, { type: 'text', autoComplete: 'address-level2', placeholder: tx('concelhoPlaceholder'), maxLength: 80 })}
            {campo(idDe('freguesia'), 'freguesia', tx('freguesia'), undefined, { type: 'text', placeholder: tx('freguesiaPlaceholder'), maxLength: 80 })}

            <fieldset className="sm:col-span-2" aria-describedby={erros.tipo ? idDe('tipo-erro') : undefined}>
              <legend className={labelClass}>{tx('tipoImovel')} *</legend>
              <div className="mt-2 flex flex-wrap gap-2">{tipos('rounded-full border px-4 text-[14px]')}</div>
              {erros.tipo && <p id={idDe('tipo-erro')} className={erroClass}>{erros.tipo}</p>}
            </fieldset>

            <div className="sm:col-span-2">
              <label htmlFor={idDe('mensagem')} className={labelClass}>{tx('mensagem')}</label>
              <textarea
                id={idDe('mensagem')}
                name="mensagem"
                rows={2}
                value={formData.mensagem}
                onChange={handleChange}
                maxLength={1500}
                placeholder={tx('mensagemPlaceholder')}
                className={`mt-2 ${fieldClass()} min-h-[76px] resize-y`}
              />
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3.5">
            {caixa(idDe('comprar'), comprar, setComprar, tx('comprar'))}
            {caixa(idDe('autoriza'), autoriza, v => { setAutoriza(v); if (v) limparErro('autoriza'); }, <>{tx('autorizaContacto')} *</>, erros.autoriza)}
            {caixa(idDe('newsletter'), newsletter, setNewsletter, tx('newsletter'))}
            {textoLegal('text-[12px] leading-[1.6] text-[#697a86]')}
          </div>

          {erroDoEnvio}

          {botao('mt-6 min-h-[52px] w-full rounded-full bg-[#0a2d49] px-6 text-[15px] font-bold text-white transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-[#123c5c] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-[#83c9ed]/55 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0')}
        </>
      )}
    </form>
  );
};

export default VenderForm;
