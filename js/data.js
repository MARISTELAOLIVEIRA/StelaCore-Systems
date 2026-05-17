// ============================================================
// SGSI EM CRISE - Dados do Jogo
// Simulador Gamificado de Gestão de Segurança da Informação
// Prof.ª Maristela Oliveira
// ============================================================

'use strict';

// ── Controles de segurança disponíveis na Fase 1 ─────────────
const SECURITY_CONTROLS = [
  {
    id: 'mfa',
    name: 'Autenticação Multifator (MFA)',
    description: 'Segundo fator de autenticação para todos os acessos críticos.',
    standard: 'ISO 27001 – A.9',
    cost: 30,
    effects: { risk: -15, compliance: 10, maturity: 15 },
    points: 20
  },
  {
    id: 'backup',
    name: 'Backup Automatizado',
    description: 'Backup automático diário, retenção 30 dias, teste mensal de restauração.',
    standard: 'ISO 27001 – A.12',
    cost: 25,
    effects: { risk: -10, availability: 15, maturity: 10 },
    points: 25
  },
  {
    id: 'training',
    name: 'Treinamento de Conscientização',
    description: 'Programa trimestral de segurança para todos os funcionários.',
    standard: 'ISO 27001 – A.7',
    cost: 20,
    effects: { risk: -8, compliance: 5, maturity: 10, satisfaction: 5 },
    points: 15
  },
  {
    id: 'password',
    name: 'Política de Senhas Forte',
    description: 'Senhas complexas, rotação obrigatória e bloqueio por tentativas.',
    standard: 'ISO 27001 – A.9',
    cost: 15,
    effects: { risk: -5, compliance: 5, maturity: 8 },
    points: 10
  },
  {
    id: 'firewall',
    name: 'Firewall de Próxima Geração (NGFW)',
    description: 'Inspeção profunda de pacotes, IPS e filtragem de conteúdo web.',
    standard: 'ISO 27001 – A.13',
    cost: 40,
    effects: { risk: -18, availability: 10, maturity: 12 },
    points: 20
  },
  {
    id: 'siem',
    name: 'SIEM – Monitoramento de Segurança',
    description: 'Correlação de eventos e logs para detecção de ameaças em tempo real.',
    standard: 'ISO 27001 – A.12',
    cost: 45,
    effects: { risk: -15, compliance: 8, maturity: 18 },
    points: 20
  },
  {
    id: 'irs',
    name: 'Plano de Resposta a Incidentes',
    description: 'Documentação e treinamento do processo formal de resposta a incidentes.',
    standard: 'ISO 27001 – A.16',
    cost: 30,
    effects: { risk: -10, compliance: 12, maturity: 14 },
    points: 25
  },
  {
    id: 'encryption',
    name: 'Criptografia de Dados Sensíveis',
    description: 'AES-256 em repouso e TLS 1.3 em trânsito para dados críticos.',
    standard: 'ISO 27001 – A.10',
    cost: 30,
    effects: { risk: -8, compliance: 10, maturity: 10 },
    points: 20
  },
  {
    id: 'vuln',
    name: 'Gestão de Vulnerabilidades',
    description: 'Scan semanal e patching em até 72h para vulnerabilidades críticas.',
    standard: 'ISO 27001 – A.12',
    cost: 35,
    effects: { risk: -15, compliance: 8, maturity: 12, availability: 5 },
    points: 15
  },
  {
    id: 'dlp',
    name: 'DLP – Prevenção de Vazamento de Dados',
    description: 'Monitora e impede o vazamento de dados por e-mail, USB e nuvem.',
    standard: 'ISO 27001 – A.8 / LGPD',
    cost: 40,
    effects: { risk: -12, compliance: 12, maturity: 10 },
    points: 20
  }
];

// ── Eventos do jogo ───────────────────────────────────────────
const GAME_EVENTS = [
  // ── FASE 2 – OPERAÇÃO ──────────────────────────────────────
  {
    id: 'ph2-phishing',
    phase: 2,
    title: 'Ataque de Phishing Detectado',
    type: 'incident',
    priority: 'high',
    description:
      'O SIEM detectou que Maria Santos (Financeiro) clicou em um link de phishing. ' +
      'A estação WKST-FIN-004 pode estar comprometida e o malware pode se propagar.',
    email: {
      from: 'SIEM Alerts <siem@stelacore.local>',
      subject: '[HIGH] Phishing – Usuário finance01 potencialmente comprometido',
      body:
        'URL maliciosa acessada: http://update-urgent[.]xyz\n' +
        'Usuário: maria.santos@stelacore.local\n' +
        'Estação: WKST-FIN-004\n' +
        'Status: Malware possivelmente executado'
    },
    log: '[WARNING] Phishing link accessed by finance01@stelacore.local – WKST-FIN-004',
    timeLimit: 90,
    options: [
      {
        text: 'Isolar imediatamente a estação de trabalho',
        consequence: 'Contenção eficaz! O malware não se propagou pela rede.',
        points: 25,
        affects: { risk: -15, compliance: 5, maturity: 5 },
        type: 'good'
      },
      {
        text: 'Acionar o plano formal de resposta agora',
        consequence: 'Excelente! Procedimento ISO 27001 A.16 executado corretamente.',
        points: 35,
        affects: { risk: -18, compliance: 12, maturity: 8, reputation: 5 },
        type: 'excellent'
      },
      {
        text: 'Comunicar a diretoria e aguardar instrução',
        consequence: 'Boa governança, mas a ameaça permanece ativa durante a espera.',
        points: 5,
        affects: { risk: 8, compliance: 8, reputation: 5 },
        type: 'neutral'
      },
      {
        text: 'Restaurar a estação a partir do último backup',
        consequence: 'Recuperação correta, mas a causa raiz não foi investigada.',
        points: 10,
        affects: { risk: -5, availability: -10, maturity: 3 },
        type: 'neutral'
      },
      {
        text: 'Ignorar o alerta – pode ser falso positivo',
        consequence: 'ERRO CRÍTICO! O malware se propagou pela rede corporativa.',
        points: -40,
        affects: { risk: 25, reputation: -15, availability: -20, satisfaction: -10 },
        type: 'bad'
      }
    ]
  },
  {
    id: 'ph2-bruteforce',
    phase: 2,
    title: 'Ataque de Força Bruta no Servidor BD',
    type: 'incident',
    priority: 'medium',
    description:
      'O firewall registrou 47 tentativas de login em 5 minutos no servidor de banco de dados. ' +
      'IP externo desconhecido. Ataque de força bruta em andamento.',
    email: {
      from: 'Firewall <alerts@stelacore.local>',
      subject: '[MEDIUM] Brute force detectado – db-prod-01',
      body:
        'Origem: 185.234.xxx.xxx (Rússia)\n' +
        'Alvo: db-prod-01.stelacore.local\n' +
        'Tentativas: 47 em 5min\n' +
        'Status: Em andamento'
    },
    log: '[WARNING] Brute force on db-prod-01 from 185.234.xxx.xxx – 47 attempts/5min',
    timeLimit: 75,
    options: [
      {
        text: 'Bloquear o IP no firewall imediatamente',
        consequence: 'Ataque bloqueado com sucesso.',
        points: 20,
        affects: { risk: -12, compliance: 3, maturity: 5 },
        type: 'good'
      },
      {
        text: 'Ativar MFA no servidor e restringir acessos',
        consequence: 'Excelente controle preventivo aplicado!',
        points: 30,
        affects: { risk: -18, compliance: 8, maturity: 10 },
        type: 'excellent'
      },
      {
        text: 'Monitorar e coletar evidências forenses',
        consequence: 'Importante para investigação, mas o ataque continua.',
        points: 8,
        affects: { risk: 5, compliance: 5, maturity: 5 },
        type: 'neutral'
      },
      {
        text: 'Reiniciar o servidor de banco de dados',
        consequence: 'O ataque para, mas o sistema ficará indisponível por 15 minutos.',
        points: -10,
        affects: { risk: -5, availability: -20, satisfaction: -15, financial: -5 },
        type: 'bad'
      }
    ]
  },
  {
    id: 'ph2-usb',
    phase: 2,
    title: 'Dispositivo USB Não Autorizado',
    type: 'human',
    priority: 'medium',
    description:
      'O sistema EDR detectou um pendrive pessoal conectado na estação WKST-RH-002 ' +
      'por Carlos Oliveira (RH). O dispositivo não possui criptografia corporativa.',
    email: {
      from: 'Endpoint Security <edr@stelacore.local>',
      subject: '[MEDIUM] USB não autorizado – WKST-RH-002',
      body:
        'Usuário: carlos.oliveira\n' +
        'Estação: WKST-RH-002\n' +
        'Dispositivo: Pendrive 16 GB (sem criptografia)\n' +
        'Ação: Aguardando instrução do time de SI'
    },
    log: '[WARNING] Unauthorized USB device on WKST-RH-002 – user: carlos.oliveira',
    timeLimit: 80,
    options: [
      {
        text: 'Bloquear o dispositivo e registrar o ocorrido',
        consequence: 'Controle aplicado corretamente. Incidente documentado.',
        points: 20,
        affects: { risk: -8, compliance: 8, maturity: 5 },
        type: 'good'
      },
      {
        text: 'Aplicar bloqueio corporativo de USB imediatamente',
        consequence: 'Excelente! Prevenção sistêmica implementada conforme ISO 27001.',
        points: 30,
        affects: { risk: -15, compliance: 12, maturity: 8 },
        type: 'excellent'
      },
      {
        text: 'Convocar o funcionário para treinamento de segurança',
        consequence: 'Ação educativa correta. Cultura de segurança reforçada.',
        points: 15,
        affects: { risk: -5, compliance: 5, maturity: 5, satisfaction: 3 },
        type: 'good'
      },
      {
        text: 'Ignorar – pode ser pessoal sem intenção maliciosa',
        consequence: 'RISCO! O dispositivo pode conter malware não detectado.',
        points: -25,
        affects: { risk: 15, compliance: -8, maturity: -3 },
        type: 'bad'
      }
    ]
  },
  {
    id: 'ph2-sharedcreds',
    phase: 2,
    title: 'Compartilhamento de Credenciais Detectado',
    type: 'human',
    priority: 'medium',
    description:
      'O IAM identificou login simultâneo da conta "admin_erp" em dois IPs diferentes: ' +
      'um interno (SP) e um externo. Credenciais possivelmente compartilhadas.',
    email: {
      from: 'IAM System <iam@stelacore.local>',
      subject: '[MEDIUM] Login simultâneo – conta admin_erp',
      body:
        'Conta: admin_erp\n' +
        'IP 1: 192.168.1.45 (Escritório SP)\n' +
        'IP 2: 177.32.xxx.xxx (Externo)\n' +
        'Status: Sessões ativas simultâneas'
    },
    log: '[WARNING] Concurrent sessions for admin_erp from 2 IPs – possible shared credentials',
    timeLimit: 85,
    options: [
      {
        text: 'Encerrar ambas as sessões e redefinir a senha',
        consequence: 'Correto! Credenciais comprometidas invalidadas com sucesso.',
        points: 25,
        affects: { risk: -12, compliance: 8, maturity: 5 },
        type: 'good'
      },
      {
        text: 'Investigar o caso e impor conta individual',
        consequence: 'Excelente! Causa raiz identificada e política reforçada.',
        points: 35,
        affects: { risk: -15, compliance: 15, maturity: 10, reputation: 5 },
        type: 'excellent'
      },
      {
        text: 'Encerrar apenas a sessão externa',
        consequence: 'Ação parcial. O problema de compartilhamento persiste.',
        points: 8,
        affects: { risk: -5, compliance: 3 },
        type: 'neutral'
      },
      {
        text: 'Não intervir – pode ser acesso legítimo',
        consequence: 'ERRO! Acesso não autorizado ao ERP confirmado.',
        points: -30,
        affects: { risk: 20, compliance: -10, reputation: -10, financial: -10 },
        type: 'bad'
      }
    ]
  },
  {
    id: 'ph2-vuln',
    phase: 2,
    title: 'Vulnerabilidade Crítica no Servidor Web',
    type: 'incident',
    priority: 'high',
    description:
      'O scanner identificou CVE-2024-9999 (CVSS 9.8 – CRÍTICO) no servidor web público. ' +
      'A falha permite execução remota de código (RCE). Patch disponível.',
    email: {
      from: 'Vulnerability Scanner <vuln@stelacore.local>',
      subject: '[CRITICAL] CVE-2024-9999 CVSS 9.8 – RCE no servidor web',
      body:
        'CVE: 2024-9999 | CVSS: 9.8 CRÍTICO\n' +
        'Sistema: web-prod-01.stelacore.com.br\n' +
        'Tipo: Remote Code Execution\n' +
        'Patch: disponível\n' +
        'Janela de exploração estimada: < 24 horas'
    },
    log: '[CRITICAL] CVE-2024-9999 (CVSS 9.8) on web-prod-01 – RCE – Patch available',
    timeLimit: 90,
    options: [
      {
        text: 'Aplicar patch em homologação primeiro (processo correto)',
        consequence: 'Gestão de mudanças correta. Mais seguro, porém mais lento.',
        points: 20,
        affects: { risk: -12, compliance: 10, maturity: 8 },
        type: 'good'
      },
      {
        text: 'Aplicar patch imediatamente (emergência justificada)',
        consequence: 'Risco eliminado rapidamente. Possível impacto mínimo no serviço.',
        points: 25,
        affects: { risk: -20, availability: -5, maturity: 5 },
        type: 'good'
      },
      {
        text: 'Isolar o servidor e aplicar mitigação temporária',
        consequence: 'Excelente gestão de risco! Vulnerabilidade mitigada sem downtime.',
        points: 35,
        affects: { risk: -18, compliance: 12, maturity: 10, availability: -2 },
        type: 'excellent'
      },
      {
        text: 'Aguardar próxima janela de manutenção (2 semanas)',
        consequence: 'PERIGOSO! O servidor foi explorado antes da janela prevista.',
        points: -45,
        affects: { risk: 30, reputation: -20, financial: -15, availability: -25 },
        type: 'bad'
      }
    ]
  },
  {
    id: 'ph2-vendor',
    phase: 2,
    title: 'Acesso de Fornecedor Terceirizado',
    type: 'human',
    priority: 'low',
    description:
      'A SoftTech solicita acesso remoto ao servidor de aplicação para manutenção preventiva contratual. ' +
      'Não há processo formal de acesso de terceiros definido.',
    email: {
      from: 'Suporte SoftTech <suporte@softtech.com>',
      subject: 'Solicitação de acesso remoto – Manutenção preventiva',
      body:
        'Prezados,\n\n' +
        'Solicitamos acesso ao app-prod-02 para manutenção contratual.\n' +
        'Técnico: João Silva (ID: ST-4521)\n' +
        'Janela proposta: Hoje, 14h–16h\n\n' +
        'Aguardamos autorização.\nSoftTech Suporte'
    },
    log: '[INFO] Third-party access request – SoftTech – app-prod-02 – maintenance',
    timeLimit: 100,
    options: [
      {
        text: 'Criar conta temporária com privilégio mínimo',
        consequence: 'Excelente! Princípio do menor privilégio aplicado com êxito.',
        points: 30,
        affects: { risk: -10, compliance: 12, maturity: 10 },
        type: 'excellent'
      },
      {
        text: 'Autorizar com monitoramento em tempo real da sessão',
        consequence: 'Boa prática de segurança com visibilidade total.',
        points: 20,
        affects: { risk: -5, compliance: 8, maturity: 5 },
        type: 'good'
      },
      {
        text: 'Solicitar comprovação de identidade antes do acesso',
        consequence: 'Processo correto de verificação de fornecedor.',
        points: 15,
        affects: { risk: -5, compliance: 10, maturity: 5 },
        type: 'good'
      },
      {
        text: 'Fornecer credenciais de administrador sem restrição',
        consequence: 'CRÍTICO! Acesso excessivo a terceiro. Violação ISO 27001 A.15.',
        points: -35,
        affects: { risk: 20, compliance: -15, maturity: -5, reputation: -10 },
        type: 'bad'
      }
    ]
  },
  {
    id: 'ph2-email-malware',
    phase: 2,
    title: 'E-mail com Macro Maliciosa Bloqueado',
    type: 'incident',
    priority: 'low',
    description:
      'O gateway de e-mail bloqueou 3 mensagens com anexos .xlsm (macro Trojan) destinadas ao CFO. ' +
      'Os e-mails simulam ser da Receita Federal – campanha de spear phishing.',
    email: {
      from: 'Email Gateway <gateway@stelacore.local>',
      subject: '[INFO] Malware bloqueado – 3 e-mails para CFO',
      body:
        'Remetente falso: fiscalizacao@receita-federal[.]org\n' +
        'Destinatário: cfo@stelacore.com.br\n' +
        'Anexo: NOTIFICACAO_FISCAL_2024.xlsm\n' +
        'Tipo: Trojan/Macro\n' +
        'Status: BLOQUEADO pelo gateway'
    },
    log: '[INFO] 3 malicious emails blocked – target: cfo@stelacore.com.br – Macro Trojan',
    timeLimit: 120,
    options: [
      {
        text: 'Alertar toda a empresa sobre a campanha ativa',
        consequence: 'Excelente! Conscientização rápida. Cultura de segurança fortalecida.',
        points: 25,
        affects: { risk: -10, compliance: 5, maturity: 8, satisfaction: 5 },
        type: 'excellent'
      },
      {
        text: 'Registrar o incidente e verificar outros destinatários',
        consequence: 'Boa prática! Análise de abrangência realizada com sucesso.',
        points: 20,
        affects: { compliance: 5, maturity: 5, risk: -5 },
        type: 'good'
      },
      {
        text: 'Apenas registrar no log e seguir em frente',
        consequence: 'Insuficiente. O ataque pode continuar por outros canais.',
        points: 5,
        affects: { maturity: 2 },
        type: 'neutral'
      }
    ]
  },
  {
    id: 'ph2-audit',
    phase: 2,
    title: 'Auditoria ISO 27001 Agendada',
    type: 'audit',
    priority: 'medium',
    description:
      'O organismo certificador agendou auditoria de supervisão ISO 27001 para a próxima semana. ' +
      'A empresa deve apresentar evidências de conformidade nos escopos A.9, A.10, A.12 e A.16.',
    email: {
      from: 'ABNT Certificação <auditoria@abnt-cert.org.br>',
      subject: 'Auditoria ISO 27001 – Supervisão Anual – StelaCore Systems',
      body:
        'Confirmamos a auditoria de supervisão ISO 27001.\n' +
        'Escopos: A.9, A.10, A.12, A.16\n' +
        'Documentos necessários: Política de SI, Registros de Incidentes, Análise de Riscos\n\n' +
        'Certificadora ABNT'
    },
    log: '[INFO] ISO 27001 surveillance audit scheduled – scope: A.9, A.10, A.12, A.16',
    timeLimit: 110,
    options: [
      {
        text: 'Preparar evidências e documentação para auditoria',
        consequence: 'Excelente! Empresa bem preparada. Alta probabilidade de certificação.',
        points: 35,
        affects: { compliance: 20, maturity: 10, reputation: 10 },
        type: 'excellent'
      },
      {
        text: 'Fazer levantamento de gaps e corrigir urgentemente',
        consequence: 'Boa iniciativa! Melhoria contínua PDCA aplicada.',
        points: 25,
        affects: { compliance: 12, maturity: 8, risk: -8 },
        type: 'good'
      },
      {
        text: 'Solicitar adiamento da auditoria',
        consequence: 'Possível, mas passa imagem de falta de preparo ao certificador.',
        points: -5,
        affects: { compliance: -5, reputation: -8, maturity: -2 },
        type: 'neutral'
      },
      {
        text: 'Ir para a auditoria sem preparação',
        consequence: 'FALHA NA AUDITORIA! Certificação ISO 27001 suspensa.',
        points: -40,
        affects: { compliance: -25, reputation: -20, financial: -15, maturity: -5 },
        type: 'bad'
      }
    ]
  },

  // ── FASE 3 – CRISE ─────────────────────────────────────────
  {
    id: 'ph3-ransomware',
    phase: 3,
    title: 'RANSOMWARE EM PROPAGAÇÃO NA REDE',
    type: 'crisis',
    priority: 'critical',
    description:
      'ALERTA MÁXIMO: Ransomware LockBit 4.0 detectado em propagação. Arquivos sendo criptografados ' +
      'em múltiplos servidores. 47 estações comprometidas e aumentando. Os atacantes exigem ' +
      'USD 500.000 em Bitcoin em 48 horas ou os dados serão publicados.',
    email: {
      from: 'SIEM CRÍTICO <siem@stelacore.local>',
      subject: '🚨 [CRITICAL] RANSOMWARE ATIVO – AÇÃO IMEDIATA NECESSÁRIA',
      body:
        'EMERGÊNCIA MÁXIMA\n\n' +
        'Ransomware: LockBit 4.0\n' +
        'Estações comprometidas: 47 e aumentando\n' +
        'Servidores: file-srv-01, file-srv-02, db-backup-01\n' +
        'Resgate: USD 500.000 BTC – Prazo: 48h\n\n' +
        'ISOLAR A REDE AGORA!'
    },
    log: '[CRITICAL] RANSOMWARE LockBit 4.0 – 47 hosts – NETWORK ISOLATION REQUIRED NOW',
    timeLimit: 120,
    crisis: true,
    options: [
      {
        text: 'Isolar a rede corporativa e cortar conexões externas',
        consequence: 'CORRETO! Propagação contida. Sistemas isolados preservados.',
        points: 50,
        affects: { risk: -30, availability: -25, maturity: 15, reputation: 5 },
        type: 'excellent'
      },
      {
        text: 'Ativar o Plano de Continuidade de Negócios (PCN)',
        consequence: 'Excelente! PCN ativado. Operações críticas preservadas com sucesso.',
        points: 45,
        affects: { risk: -25, availability: -15, compliance: 15, maturity: 15, reputation: 10 },
        type: 'excellent'
      },
      {
        text: 'Contratar empresa especializada em resposta a incidentes',
        consequence: 'Decisão profissional. Especialistas auxiliarão na contenção.',
        points: 30,
        affects: { risk: -20, compliance: 10, maturity: 10, financial: -10 },
        type: 'good'
      },
      {
        text: 'Restaurar backups imediatamente sem isolar a rede',
        consequence: 'ERRO! Sem isolamento o ransomware reinfectou os backups restaurados.',
        points: -20,
        affects: { risk: 15, availability: -20, maturity: -5, financial: -10 },
        type: 'bad'
      },
      {
        text: 'Pagar o resgate para recuperar os dados',
        consequence: 'ERRO GRAVE! Sem garantia de recuperação. Financia criminosos. Risco de multa LGPD.',
        points: -60,
        affects: { risk: -5, financial: -30, compliance: -20, reputation: -25 },
        type: 'bad'
      }
    ]
  },
  {
    id: 'ph3-breach',
    phase: 3,
    title: 'Vazamento de Dados na Dark Web',
    type: 'crisis',
    priority: 'critical',
    description:
      '85.000 registros de clientes da StelaCore estão sendo vendidos na dark web: CPF, e-mail e dados ' +
      'financeiros. A imprensa já entrou em contato. Exposição LGPD confirmada.',
    email: {
      from: 'CEO <ceo@stelacore.com.br>',
      subject: 'URGENTE: Nossos dados de clientes na dark web',
      body:
        'Equipe de Segurança,\n\n' +
        'Recebi ligação do Globo Repórter.\n' +
        '85.000 clientes afetados – CPF, dados bancários.\n' +
        'Qual nossa exposição LGPD?\n' +
        'Preciso de resposta em 1 hora.\n\n' +
        'CEO – Roberto Almeida'
    },
    log: '[CRITICAL] Data breach: 85k customer records on dark web – LGPD exposure confirmed',
    timeLimit: 100,
    options: [
      {
        text: 'Notificar ANPD e titulares afetados sem atraso',
        consequence: 'CORRETO! Obrigação LGPD cumprida. Boa fé e transparência demonstradas.',
        points: 45,
        affects: { compliance: 25, reputation: 5, financial: -5, maturity: 10 },
        type: 'excellent'
      },
      {
        text: 'Emitir comunicado público transparente aos clientes',
        consequence: 'Transparência valorizada por clientes e reguladores.',
        points: 30,
        affects: { reputation: 15, compliance: 10, satisfaction: 10 },
        type: 'good'
      },
      {
        text: 'Contratar assessoria jurídica especializada em LGPD',
        consequence: 'Boa decisão. Minimiza exposição legal da empresa.',
        points: 25,
        affects: { compliance: 15, financial: -8, reputation: 5 },
        type: 'good'
      },
      {
        text: 'Tentar esconder o incidente da mídia',
        consequence: 'DESASTRE! Imprensa confirmou o vazamento. Multa LGPD máxima aplicada.',
        points: -70,
        affects: { compliance: -30, reputation: -40, financial: -30, satisfaction: -30 },
        type: 'bad'
      }
    ]
  },
  {
    id: 'ph3-anpd',
    phase: 3,
    title: 'Fiscalização Emergencial da ANPD',
    type: 'audit',
    priority: 'critical',
    description:
      'A ANPD instaurou fiscalização emergencial após o incidente. Exige relatório de impacto, ' +
      'lista de titulares afetados e plano de ação corretivo em 72 horas. ' +
      'Penalidade por descumprimento: até 2% do faturamento anual.',
    email: {
      from: 'ANPD <fiscalizacao@anpd.gov.br>',
      subject: 'NOTIFICAÇÃO ANPD Nº 2024/0847 – Prazo: 72 horas',
      body:
        'StelaCore Systems – CNPJ 12.345.678/0001-90\n\n' +
        'Nos termos do Art. 52 da LGPD, fica a empresa notificada:\n\n' +
        '1. Relatório de Impacto em 72h\n' +
        '2. Plano de ação corretivo\n' +
        '3. Lista de titulares afetados\n\n' +
        'Penalidade: até 2% do faturamento anual\n\n' +
        'ANPD – Autoridade Nacional de Proteção de Dados'
    },
    log: '[CRITICAL] ANPD emergency audit – Art.52 LGPD – 72h deadline – 2% revenue penalty',
    timeLimit: 110,
    options: [
      {
        text: 'Montar força-tarefa e entregar tudo em 48h',
        consequence: 'Excelente! Empresa demonstra comprometimento total com a LGPD.',
        points: 50,
        affects: { compliance: 30, reputation: 15, maturity: 12, financial: -5 },
        type: 'excellent'
      },
      {
        text: 'Contratar DPO externo especializado para conduzir a resposta',
        consequence: 'Boa decisão. Especialização adequada para o momento crítico.',
        points: 30,
        affects: { compliance: 20, reputation: 8, financial: -10, maturity: 8 },
        type: 'good'
      },
      {
        text: 'Solicitar prazo adicional à ANPD',
        consequence: 'Possível, mas pode ser interpretado como falta de preparo.',
        points: 0,
        affects: { compliance: -5, reputation: -5 },
        type: 'neutral'
      },
      {
        text: 'Não responder dentro do prazo',
        consequence: 'MULTA MÁXIMA! 2% do faturamento anual aplicado imediatamente.',
        points: -80,
        affects: { compliance: -40, reputation: -30, financial: -25, satisfaction: -20 },
        type: 'bad'
      }
    ]
  },

  // ── FASE 4 – RECUPERAÇÃO ───────────────────────────────────
  {
    id: 'ph4-restore',
    phase: 4,
    title: 'Restauração dos Sistemas Afetados',
    type: 'recovery',
    priority: 'high',
    description:
      'Com o ataque contido, é preciso restaurar os sistemas. Backup disponível: ' +
      'último backup limpo de 3 dias atrás (verificado). 47 estações e 3 servidores afetados. ' +
      'Estimativa: 8–12 horas de trabalho.',
    email: {
      from: 'TI Operacional <ti@stelacore.local>',
      subject: 'Plano de restauração pronto – Aguardando aprovação',
      body:
        'Backup disponível: 3 dias atrás (verificado limpo)\n' +
        'Sistemas afetados: 47 estações + 3 servidores\n' +
        'Estimativa: 8–12 horas\n' +
        'Perda de dados: 3 dias\n\n' +
        'Aguardamos aprovação para iniciar.'
    },
    log: '[INFO] Clean backup available (3 days) – Restoration plan ready – awaiting approval',
    timeLimit: 100,
    options: [
      {
        text: 'Restaurar primeiro os sistemas críticos e depois o restante',
        consequence: 'Excelente priorização! Operação crítica normalizada primeiro.',
        points: 40,
        affects: { availability: 25, risk: -18, maturity: 12, satisfaction: 10 },
        type: 'excellent'
      },
      {
        text: 'Restaurar tudo a partir do backup e reimplantar sistemas',
        consequence: 'Correto. Sistemas restaurados. 3 dias de dados perdidos, empresa operando.',
        points: 30,
        affects: { availability: 20, risk: -15, maturity: 8 },
        type: 'good'
      },
      {
        text: 'Reimplantar do zero com infraestrutura mais segura',
        consequence: 'Decisão estratégica de longo prazo. Mais demorado, mas mais seguro.',
        points: 35,
        affects: { availability: 15, risk: -25, maturity: 15, financial: -15 },
        type: 'good'
      }
    ]
  },
  {
    id: 'ph4-communication',
    phase: 4,
    title: 'Comunicação com Stakeholders',
    type: 'recovery',
    priority: 'high',
    description:
      'Clientes, parceiros e imprensa aguardam posicionamento formal. ' +
      '347 e-mails recebidos de clientes preocupados. 892 menções negativas nas redes sociais.',
    email: {
      from: 'Marketing <marketing@stelacore.com.br>',
      subject: 'Clientes exigem posicionamento – Estratégia de comunicação?',
      body:
        '347 e-mails de clientes preocupados\n' +
        'Jornalistas aguardam coletiva de imprensa\n' +
        '892 menções negativas nas redes sociais\n\n' +
        'Precisamos definir estratégia de comunicação URGENTE.'
    },
    log: '[INFO] Stakeholder communication required – 347 client emails – media pressure',
    timeLimit: 90,
    options: [
      {
        text: 'Publicar comunicado transparente com plano e cronograma',
        consequence: 'Excelente! Transparência reconquista a confiança dos stakeholders.',
        points: 40,
        affects: { reputation: 25, satisfaction: 20, compliance: 10, risk: -5 },
        type: 'excellent'
      },
      {
        text: 'Comunicar individualmente cada cliente afetado',
        consequence: 'Atendimento personalizado. Demonstra cuidado e comprometimento.',
        points: 30,
        affects: { reputation: 15, satisfaction: 15, compliance: 5 },
        type: 'good'
      },
      {
        text: 'Aguardar a situação "esfriar" antes de comunicar',
        consequence: 'ERRO! Omissão amplificou a crise nas redes sociais.',
        points: -35,
        affects: { reputation: -25, satisfaction: -20, financial: -10 },
        type: 'bad'
      }
    ]
  },
  {
    id: 'ph4-lessons',
    phase: 4,
    title: 'Lições Aprendidas e Melhoria Contínua',
    type: 'recovery',
    priority: 'medium',
    description:
      'Com os sistemas restaurados, é hora do processo de lições aprendidas e ' +
      'implementação de melhorias. O ciclo PDCA exige revisão e melhoria contínua do SGSI.',
    email: {
      from: 'CISO <ciso@stelacore.local>',
      subject: 'Post-Mortem do incidente – Melhoria do SGSI',
      body:
        'Sugestões para revisão:\n' +
        '1. Análise de causa raiz (RCA)\n' +
        '2. Atualização do Plano de Resposta a Incidentes\n' +
        '3. Revisão de controles ISO 27001\n' +
        '4. Treinamento intensivo de usuários\n' +
        '5. Pentest externo\n\n' +
        'Vamos agendar a reunião de lições aprendidas?'
    },
    log: '[INFO] Post-incident review – PDCA cycle initiated – continuous improvement required',
    timeLimit: 120,
    options: [
      {
        text: 'Conduzir RCA completa e atualizar o SGSI formalmente',
        consequence: 'Excelente! Ciclo PDCA completo. SGSI mais maduro e resiliente.',
        points: 50,
        affects: { compliance: 20, maturity: 20, risk: -15, reputation: 10 },
        type: 'excellent'
      },
      {
        text: 'Implementar os controles adicionais identificados',
        consequence: 'Boa melhoria técnica. Segurança fortalecida.',
        points: 30,
        affects: { risk: -15, maturity: 12, compliance: 10 },
        type: 'good'
      },
      {
        text: 'Realizar novo treinamento de conscientização intensivo',
        consequence: 'Importante! Fator humano – principal vetor de ataque – reforçado.',
        points: 25,
        affects: { risk: -8, maturity: 8, satisfaction: 8, compliance: 5 },
        type: 'good'
      },
      {
        text: 'Voltar ao normal sem mudanças significativas',
        consequence: 'ERRO! Sem aprendizado, o próximo ataque pode ser ainda mais devastador.',
        points: -20,
        affects: { maturity: -5, compliance: -10, reputation: -5 },
        type: 'bad'
      }
    ]
  }
];

// ── Níveis de maturidade do SGSI ──────────────────────────────
const MATURITY_LEVELS = [
  { min: 0,  max: 20, level: 'Crítico',      color: '#ff0044', cls: 'maturity-critical',  description: 'SGSI inexistente. Empresa altamente vulnerável.' },
  { min: 21, max: 40, level: 'Fraco',         color: '#ff4400', cls: 'maturity-weak',      description: 'Controles básicos insuficientes. Alto risco.' },
  { min: 41, max: 60, level: 'Básico',        color: '#ffaa00', cls: 'maturity-basic',     description: 'Controles mínimos presentes. Melhorias necessárias.' },
  { min: 61, max: 75, level: 'Intermediário', color: '#ffcc00', cls: 'maturity-inter',     description: 'SGSI em desenvolvimento. Bons fundamentos.' },
  { min: 76, max: 85, level: 'Avançado',      color: '#88ff00', cls: 'maturity-advanced',  description: 'SGSI robusto e bem gerenciado.' },
  { min: 86, max: 100,level: 'Excelente',     color: '#00ff41', cls: 'maturity-excellent', description: 'SGSI maduro. Referência de mercado.' }
];

// ── Resultados de carreira ────────────────────────────────────
const CAREER_RESULTS = [
  {
    min: 86, max: 100,
    title: 'PROMOVIDO!',
    role: 'CISO Júnior – Chief Information Security Officer',
    color: '#00ff41',
    cls: 'result-excellent',
    message:
      'Desempenho excepcional! Sua liderança e visão estratégica salvaram a StelaCore de um colapso total. ' +
      'Você demonstrou domínio completo do SGSI e das normas ISO 27001/27002. ' +
      'A diretoria aprovou sua promoção imediata!'
  },
  {
    min: 71, max: 85,
    title: 'PROMOVIDO!',
    role: 'Coordenador de Segurança da Informação',
    color: '#88ff00',
    cls: 'result-good',
    message:
      'Excelente trabalho! Suas decisões foram majoritariamente corretas e a empresa sobreviveu ' +
      'ao incidente em boa condição. Você demonstrou competência técnica e visão estratégica. ' +
      'A diretoria reconhece seu desempenho com promoção e bônus!'
  },
  {
    min: 51, max: 70,
    title: 'MANTIDO NA EQUIPE',
    role: 'Analista de Segurança da Informação Sênior',
    color: '#ffcc00',
    cls: 'result-ok',
    message:
      'Desempenho satisfatório. A empresa sofreu alguns impactos evitáveis, mas você conseguiu ' +
      'estabilizar a situação. Há oportunidades de melhoria em tomada de decisão e ' +
      'aplicação dos controles ISO 27001.'
  },
  {
    min: 31, max: 50,
    title: 'ADVERTÊNCIA FORMAL',
    role: 'Analista de Segurança da Informação',
    color: '#ff6b00',
    cls: 'result-warn',
    message:
      'Desempenho abaixo do esperado. A empresa sofreu impactos significativos devido a decisões incorretas. ' +
      'Você receberá treinamento adicional e será reavaliado em 90 dias. ' +
      'A conformidade e a gestão de riscos precisam ser priorizadas.'
  },
  {
    min: 5, max: 30,
    title: 'REBAIXADO',
    role: 'Estagiário de Segurança da Informação',
    color: '#ff0044',
    cls: 'result-bad',
    message:
      'Desempenho crítico. A empresa sofreu impactos relevantes e você precisará retomar a trilha ' +
      'de capacitação na base operacional. Você seguirá como estagiário para reforçar fundamentos ' +
      'de SGSI, resposta a incidentes e conformidade.'
  },
  {
    min: 0, max: 4,
    title: 'DEMITIDO',
    role: 'Ex-Analista de Segurança',
    color: '#ff0044',
    cls: 'result-bad',
    message:
      'Desempenho crítico. Suas decisões causaram prejuízo irreparável à StelaCore: ' +
      'vazamento de dados, multas LGPD, perda de clientes e danos reputacionais severos. ' +
      'A empresa enfrenta risco de falência. Você foi desligado imediatamente.'
  }
];

// ── Mensagens de log do sistema (ambiente) ────────────────────
const AMBIENT_LOGS = [
  '[INFO] Backup iniciado – sistema de arquivos – duração estimada: 45min',
  '[INFO] Scan de vulnerabilidades em andamento – progresso: 23%',
  '[INFO] Autenticação MFA bem-sucedida – usuário admin01',
  '[INFO] Certificado SSL renovado – web-prod-01 – válido por 365 dias',
  '[INFO] Relatório de conformidade ISO 27001 gerado – 87% conforme',
  '[WARNING] Tentativa de acesso fora do horário – usuário dev05',
  '[INFO] Patch KB2024-0441 aplicado com sucesso – 12 sistemas',
  '[INFO] Revisão de acessos privilegiados concluída – 3 revogados',
  '[WARNING] Disco do servidor app-prod-02 em 85% de uso',
  '[INFO] Auditoria de logs completada – 0 anomalias críticas',
  '[INFO] VPN – 47 conexões ativas – tráfego normal',
  '[INFO] Firewall – 1.247 pacotes bloqueados na última hora',
  '[INFO] IDS – 0 alertas críticos ativos no momento',
  '[WARNING] Conta inativa há 90 dias detectada – user: temp2023',
  '[INFO] Pentest interno agendado para sexta-feira',
  '[INFO] DLP – 0 tentativas de exfiltração nas últimas 24h',
  '[INFO] SIEM correlacionou 4.521 eventos – 2 anomalias leves'
];
