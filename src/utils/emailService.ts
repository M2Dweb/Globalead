import emailjs from '@emailjs/browser';
import { supabase } from '../lib/supabase';
import { origemDaVisita } from '../lib/origemVisita';

export interface FormData {
  nome: string;
  apelido?: string;
  telemovel?: string;
  email: string;
  assunto?: string;
  meio_contacto?: string; 
  cod_postal?: string; 
  horario?: string; 
  distrito?: string; 
  mensagem?: string;
  page: string;
  preço?: string;
  tipo_ajuda?: string;
  valor_emprestimo?: string;
  escolha_imovel?: string;
  vender_imovel_atual?: string;
  num_proponentes?: string;
  rendimento_agregado?: string;
  area_min?: string;
  area_max?: string;
  num_quartos?: string;
  num_casas_banho?: string;
  /** Página /vender (pedido de estudo de mercado): campos próprios, guardados em extra_data para o CRM. */
  concelho?: string;
  freguesia?: string;
  ja_a_venda?: string;
  quando_vender?: string;
  tambem_comprar?: boolean;
  /** Autorização de contacto sobre o pedido (obrigatória no formulário) e newsletter (opcional, desligada por omissão). */
  autoriza_contacto?: boolean;
  /** O texto exato da autorização de contacto apresentado (os textos mudam-se no painel) e a versão desses textos. */
  autoriza_texto?: string;
  formulario_versao?: string;
  newsletter?: boolean;
  /** Com a newsletter marcada: o texto da autorização apresentado e a versão do formulário (a prova do consentimento). */
  newsletter_texto?: string;
  newsletter_versao?: string;
  /** A origem escondida no link: o = QR code (escritorio, montra, cartoes, folhetos, placas); r = código do link de recomendação. */
  link_o?: string;
  link_r?: string;
  /** Página /vender: de que formulário veio o pedido («Formulário intermédio» ou «Formulário final»; fica no CRM). */
  formulario_origem?: string;
  /** Imóvel do pedido (formulários das páginas de imóvel). */
  imovel?: { id?: string; ref?: string; titulo?: string; url?: string };
}

// Função para obter o prefixo de categoria baseado na página
const getCategoryPrefix = (page: string): string => {
  const prefixes: Record<string, string> = {
    'contato': '[CONTATO]',
    'venda_imovel': '[IMOVEL-VENDA]',
    'compra_imovel': '[IMOVEL-COMPRA]',
    'credito_habilitacao': '[CREDITO]',
    'seguros': '[SEGUROS]',
    'blog': '[BLOG]',
    'clientes': '[CLIENTES]',
    'geral': '[GERAL]',
    'home': '[GERAL]',
    'contact': '[CONTATO]',
    'contacto': '[CONTATO]'
  };
  
  // Retorna o prefixo ou [GERAL] se não encontrar
  return prefixes[page] || '[GERAL]';
};

// Função para obter o assunto formatado com prefixo
const getFormattedSubject = (formData: FormData): string => {
  const categoryPrefix = getCategoryPrefix(formData.page);
  
  // Se o usuário forneceu um assunto, usa ele
  if (formData.assunto && formData.assunto.trim() !== '') {
    return `${categoryPrefix} ${formData.assunto}`;
  }
  
  // Caso contrário, cria um assunto padrão baseado na página
  const defaultSubjects: Record<string, string> = {
    'contato': 'Contacto Geral',
    'venda_imovel': 'Venda de Imóvel',
    'compra_imovel': 'Compra de Imóvel',
    'credito_habilitacao': 'Crédito Habitação',
    'seguros': 'Seguros',
    'blog': 'Contacto via Blog',
    'clientes': 'Novo Cliente',
    'geral': 'Novo Contacto',
    'home': 'Contacto via Website'
  };
  
  const defaultSubject = defaultSubjects[formData.page] || 'Novo Contacto';
  return `${categoryPrefix} ${defaultSubject}`;
};

// Guarda a submissão no Supabase (silencioso — não bloqueia o envio de email)
const saveSubmission = async (formData: FormData): Promise<void> => {
  try {
    const extraData: Record<string, any> = {};
    if (formData.preço)               extraData.preco              = formData.preço;
    if (formData.tipo_ajuda)          extraData.tipo_ajuda         = formData.tipo_ajuda;
    if (formData.valor_emprestimo)    extraData.valor_emprestimo   = formData.valor_emprestimo;
    if (formData.escolha_imovel)      extraData.escolha_imovel     = formData.escolha_imovel;
    if (formData.vender_imovel_atual) extraData.vender_imovel_atual= formData.vender_imovel_atual;
    if (formData.num_proponentes)     extraData.num_proponentes    = formData.num_proponentes;
    if (formData.rendimento_agregado) extraData.rendimento_agregado= formData.rendimento_agregado;
    if (formData.area_min)            extraData.area_min           = formData.area_min;
    if (formData.area_max)            extraData.area_max           = formData.area_max;
    if (formData.num_quartos)         extraData.num_quartos        = formData.num_quartos;
    if (formData.num_casas_banho)     extraData.num_casas_banho    = formData.num_casas_banho;

    // Imóvel do pedido e origem da visita em campos próprios: o CRM deixa de depender do texto da
    // mensagem (que muda com o idioma) para saber de que imóvel é o pedido e de onde veio a pessoa.
    if (formData.imovel?.ref)         extraData.imovel_ref         = formData.imovel.ref;
    if (formData.imovel?.id)          extraData.imovel_id          = formData.imovel.id;
    if (formData.imovel?.titulo)      extraData.imovel_titulo      = formData.imovel.titulo;
    if (formData.imovel?.url)         extraData.imovel_url         = formData.imovel.url;
    // Página /vender: os dados do pedido de venda, as autorizações e a origem do link (QR code ou recomendação)
    if (formData.concelho)            extraData.concelho           = formData.concelho;
    if (formData.freguesia)           extraData.freguesia          = formData.freguesia;
    if (formData.ja_a_venda)          extraData.ja_a_venda         = formData.ja_a_venda;
    if (formData.quando_vender)       extraData.quando_vender      = formData.quando_vender;
    if (formData.tambem_comprar !== undefined)    extraData.tambem_comprar    = formData.tambem_comprar;
    if (formData.autoriza_contacto !== undefined) extraData.autoriza_contacto = formData.autoriza_contacto;
    if (formData.autoriza_texto)      extraData.autoriza_texto     = formData.autoriza_texto;
    if (formData.formulario_versao)   extraData.formulario_versao  = formData.formulario_versao;
    if (formData.newsletter !== undefined)        extraData.newsletter        = formData.newsletter;
    if (formData.newsletter_texto)    extraData.newsletter_texto   = formData.newsletter_texto;
    if (formData.newsletter_versao)   extraData.newsletter_versao  = formData.newsletter_versao;
    if (formData.link_o)              extraData.link_o             = formData.link_o;
    if (formData.link_r)              extraData.link_r             = formData.link_r;
    if (formData.formulario_origem)   extraData.formulario_origem  = formData.formulario_origem;
    const origem = origemDaVisita();
    if (origem)                       extraData.origem             = origem;

    await supabase.from('contact_submissions').insert([{
      nome:          formData.nome,
      apelido:       formData.apelido   || null,
      email:         formData.email,
      telemovel:     formData.telemovel  || null,
      assunto:       formData.assunto   || null,
      mensagem:      formData.mensagem  || null,
      meio_contacto: formData.meio_contacto || null,
      horario:       formData.horario   || null,
      distrito:      formData.distrito  || null,
      cod_postal:    formData.cod_postal || null,
      page:          formData.page,
      extra_data:    extraData,
      status:        'novo',
    }]);
  } catch (err) {
    // Não bloquear o envio de email se o Supabase falhar
    console.warn('[emailService] Aviso: não foi possível guardar submissão no Supabase:', err);
  }
};

export const sendEmail = async (formData: FormData): Promise<boolean> => {
  // Configure these with your EmailJS credentials
  const serviceId = 'service_t50zwho';
  const templateId = 'template_wisf0rm';
  const publicKey = '9RG68jew5HcgT8N6e';

  try {
    // Guardar no Supabase (não bloqueia mesmo que falhe)
    await saveSubmission(formData);

    // Obter assunto formatado com prefixo
    const formattedSubject = getFormattedSubject(formData);
    
    // Página /vender: o resumo do pedido vai também no email (o CRM recebe os campos próprios em extra_data)
    const resumoVender = formData.page === 'vender' ? [
      formData.freguesia ? `Freguesia: ${formData.freguesia}` : '',
      formData.ja_a_venda ? `Já está à venda: ${formData.ja_a_venda}` : '',
      formData.quando_vender ? `Quando pensa vender: ${formData.quando_vender}` : '',
      formData.tambem_comprar ? 'Também quer comprar outra casa' : '',
      formData.newsletter ? 'Quer receber a newsletter' : '',
      formData.link_o ? `QR code: ${formData.link_o}` : '',
      formData.link_r ? `Link de recomendação: ${formData.link_r}` : '',
      formData.formulario_origem ? `Origem: ${formData.formulario_origem}` : ''
    ].filter(Boolean).join('\n') : '';

    const templateParams = {
      to_email: 'globaleadgroup@gmail.com',
      from_name: `${formData.nome} ${formData.apelido || ''}`.trim(),
      from_email: formData.email,
      phone: formData.telemovel || '',
      // ⭐ ASSUNTO COM PREFIXO PARA FILTROS GMAIL ⭐
      subject: formattedSubject,
      message: [formData.mensagem || '', resumoVender].filter(Boolean).join('\n\n'),
      contact_method: formData.meio_contacto || '',
      schedule: formData.horario || '',
      district: formData.distrito || '',
      postal_code: formData.cod_postal || '',
      property_choice: formData.escolha_imovel || '',
      price: formData.preço || '',
      area_min: formData.area_min || '',
      area_max: formData.area_max || '',
      bedrooms: formData.num_quartos || '',
      bathrooms: formData.num_casas_banho || '',
      loan_amount: formData.valor_emprestimo || '',
      sell_current: formData.vender_imovel_atual || '',
      num_applicants: formData.num_proponentes || '',
      household_income: formData.rendimento_agregado || '',
      help_type: formData.tipo_ajuda || '',
      page_source: formData.page,
      // Adicionar a categoria para referência no template
      category_prefix: getCategoryPrefix(formData.page).replace(/[\[\]]/g, '')
    };

    const response = await emailjs.send(serviceId, templateId, templateParams, publicKey);
    console.log(' Email enviado com sucesso!', {
      status: response.status,
      subject: formattedSubject,
      page: formData.page
    });
    return true;
  } catch (error) {
    console.error(' Erro ao enviar email:', error);
    return false;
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

// Função de utilidade para debug
export const debugEmailCategories = () => {
  const testPages = [
    'contato',
    'venda_imovel', 
    'compra_imovel',
    'credito_habilitacao',
    'seguros',
    'blog',
    'clientes',
    'outra_pagina'
  ];
  
  console.log('📧 Prefixos de Categoria para Filtros Gmail:');
  testPages.forEach(page => {
    const prefix = getCategoryPrefix(page);
    console.log(`  ${page}: ${prefix}`);
  });
};