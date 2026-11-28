const translations = {
    pt: {
        // Page titles
        page_title_home: "Felipe Oliboni — Infraestrutura & Cloud · DevOps · Automação & IA",
        page_title_resume: "Currículo — Felipe Oliboni",
        page_title_projects: "Projetos — Felipe Oliboni",

        // Nav & Global
        theme_dark: "Escuro",
        theme_light: "Claro",
        copy: "copiar",
        email_copied: "E-mail copiado.",
        back: "Voltar",
        print_pdf: "Imprimir / PDF",
        resume: "Currículo",
        projects: "Projetos",
        nav_lang_label: "Idioma",

        // Index
        kicker: "Infraestrutura & Cloud · DevOps · Automação & IA",
        lead: "Analista de Infraestrutura & Cloud com foco em DevOps, automação e IA aplicada. Há mais de 4 anos sustento a infraestrutura de uma plataforma de impacto social em Google Cloud: CI/CD com GitHub Actions, administração Linux, otimização de custos e governança de acessos e segurança. Também construo automações que tiram trabalho manual das equipes: workflows em n8n, integrações com APIs de LLM (Claude) e sistemas internos em Notion e Google Workspace.",
        dir_resume: "Currículo",
        dir_resume_meta: "Experiência, formação e certificações",
        dir_email: "E-mail",
        dir_projects: "Projetos",
        dir_projects_meta: "Planisfero, homelab e outros",

        glance_now_title: "Atualmente",
        glance_now_text: "Analista de Infraestrutura Cloud na Incentiv (remoto), cuidando de GCP, servidores Linux em produção, CI/CD com GitHub Actions, automações em n8n e IA aplicada, e otimização de custos em GCP.",
        glance_edu_title: "Formação",
        glance_edu_text: "Computação em Nuvem (Cruzeiro do Sul, 2025) e Bacharelado em Física (UFSC, 2022).",
        glance_certs_title: "Certificações",
        glance_certs_text: "GCP Associate Cloud Engineer, AWS Certified Cloud Practitioner, GitHub Foundations e Bootcamp Santander 2025 – Automação com n8n (DIO).",

        // Projects Page
        projects_heading: "Projetos",
        projects_sub: "Aplicações web e ambiente de infraestrutura pessoal mantidos fora do expediente.",
        project_open: "Abrir ↗",
        planisfero_title: "Planisfero",
        planisfero_desc: "Jogo web de geografia criado do zero: aparece uma bandeira, uma capital ou o nome de um país e o desafio é encontrá-lo no mapa-múndi.",
        planisfero_b1: "197 países soberanos + 38 territórios opcionais (235 no total).",
        planisfero_b2: "3 modos de jogo: Bandeiras, Capitais e Países, com filtros por região.",
        planisfero_b3: "Regras personalizáveis, revisão de erros e pins para microestados e ilhas.",
        planisfero_b4: "Disponível em PT, EN, ES e IT, com detecção automática de idioma.",
        planisfero_b5: "Mapa construído com d3-geo e dados Natural Earth.",
        omipods_title: "Omipods",
        omipods_desc: "Plugin para a barra de status do Omarchy que exibe a bateria individual de cada fone (esquerdo e direito) e controle de ANC para fones Redmi/Xiaomi no Linux.",
        omipods_b1: "Comunicação direta via Bluetooth clássico (RFCOMM) com o protocolo proprietário Xiaomi em Python puro, sem dependências externas.",
        omipods_b2: "Percentual de bateria individual (esquerdo/direito) e estado de carregamento em tempo real na barra e no popup.",
        omipods_b3: "Alternância de modo de escuta: Desligado, Transparência e Cancelamento de Ruído (ANC).",
        omipods_b4: "Widget em QML lendo JSON contínuo do script Python via socket.AF_BLUETOOTH.",
        omarchy_media_title: "Omarchy Media Strip",
        omarchy_media_desc: "Widget de mídia (now-playing) em QML para a barra do Omarchy 4, exibindo a faixa atual inline com capa do álbum e controles de reprodução.",
        omarchy_media_b1: "Exibição inline de ícone e \"artista — título\" na barra, com atalhos de mouse (clique do meio para play/pause, scroll para pular faixa).",
        omarchy_media_b2: "Popup com capa do álbum, barra de progresso, seletor de player e controles completos (shuffle, repeat e navegação por teclado).",
        omarchy_media_b3: "Menu de aparência no clique direito (largura, capa inline e ícone) e suporte a qualquer player MPRIS (Spotify, mpv, Firefox, VLC).",
        homelab_title: "Laboratório On-Premise (Homelab)",
        homelab_meta: "Infraestrutura local · Proxmox VE",
        homelab_desc: "Ambiente de virtualização com Proxmox VE para gerenciar múltiplas instâncias Linux e containers.",
        homelab_b1: "Serviços em LXC e Docker, incluindo aplicações reais como WordPress.",
        homelab_b2: "Proxy reverso com Nginx.",
        homelab_b3: "Configuração de autenticação de bancos de dados.",
        homelab_b4: "Políticas de backup para serviços críticos auto-hospedados.",

        // Resume Page
        cv_role: "Infraestrutura & Cloud · DevOps · Automação & IA",
        summary_title: "Resumo",
        summary_text: "Analista de Infraestrutura & Cloud com foco em DevOps, automação e IA aplicada. Há mais de 4 anos sustento a infraestrutura de uma plataforma de impacto social em Google Cloud: CI/CD com GitHub Actions, administração Linux, otimização de custos e governança de acessos e segurança. Também construo automações que tiram trabalho manual das equipes: workflows em n8n, integrações com APIs de LLM (Claude) e sistemas internos em Notion e Google Workspace.",
        exp_title: "Experiência",
        exp_incentiv_role: "Analista de Infraestrutura Cloud (Remoto)",
        exp_incentiv_date: "Jun. 2022 – Presente",
        exp_incentiv_b1: "Administração da infraestrutura em Google Cloud Platform (Compute, IAM, Cloud Storage, BigQuery), com auditoria e rightsizing que reduziram o custo mensal.",
        exp_incentiv_b2: "Pipelines de CI/CD com GitHub Actions para o ecossistema da plataforma, reduzindo o tempo de deploy.",
        exp_incentiv_b3: "Desenvolvimento de automações em n8n integrando Notion, Google Workspace, GCP e APIs internas, eliminando processos manuais do time comercial e de operações.",
        exp_incentiv_b4: "Integração de IA generativa (Claude API / LLMs) em fluxos internos: prompt engineering e pipelines automatizados.",
        exp_incentiv_b5: "Arquitetura do workspace Notion e do CRM da empresa (bancos, relações, automações e painéis de gestão).",
        exp_incentiv_b6: "Super administrador do Google Workspace e governança de segurança da informação: gestão de acessos, revisão de sistemas críticos e resposta a incidentes.",
        exp_incentiv_b7: "Administração de servidores Linux em produção e monitoramento contínuo dos serviços legados.",
        exp_sca_role: "Analista de Infraestrutura (Florianópolis, SC)",
        exp_sca_date: "Fev. 2022 – Jun. 2022",
        exp_sca_b1: "Reorganização de políticas de setor, diretórios e permissões, eliminando o tempo perdido com pedidos de acesso.",
        exp_sca_b2: "Suporte à infraestrutura local, rede e Active Directory para mais de 30 funcionários, com tempo médio de resolução inferior a 30 minutos.",
        exp_ufsc_date: "Fev. 2018 – Out. 2021",
        exp_ufsc_sub: "Atuação acadêmica e suporte técnico · Florianópolis, SC",
        exp_ufsc_r1: "Pesquisador em iniciação científica — nanoestruturas",
        exp_ufsc_r1_date: "Ago. 2020 – Out. 2021",
        exp_ufsc_r2: "Bolsista do laboratório de informática do Dep. de Física",
        exp_ufsc_r2_date: "Fev. 2019 – Ago. 2020",
        exp_ufsc_r3: "Monitor de Álgebra Linear",
        exp_ufsc_r3_date: "Fev. 2018 – Fev. 2019",
        exp_vscomp_role: "Analista de Suporte (Flores da Cunha, RS)",
        exp_vscomp_date: "Ago. 2012 – Dez. 2015",
        exp_vscomp_b1: "Atendimento técnico, troubleshooting e gestão de chamados para clientes corporativos.",
        exp_vscomp_b2: "Suporte de rede para empresas sem equipe interna de TI e manutenção de estações de trabalho.",
        edu_title: "Educação",
        edu_cloud: "CST em Computação em Nuvem",
        edu_cloud_date: "Concl. Dez. 2025",
        edu_physics: "Bacharelado em Física",
        edu_physics_date: "Concl. Ago. 2022",
        skills_title: "Habilidades",
        skills_tech: "Técnicas",
        skills_lang: "Idiomas",
        skills_lang_list: "Português (nativo), Inglês (avançado — EF SET C2), Italiano (intermediário).",
        cert_title: "Certificações",
        cert_dio_name: "Bootcamp Santander 2025 – Automação com n8n",
        cert_dio_issuer: "DIO, jan/2026"
    },
    en: {
        // Page titles
        page_title_home: "Felipe Oliboni — Infrastructure & Cloud · DevOps · Automation & AI",
        page_title_resume: "Resume — Felipe Oliboni",
        page_title_projects: "Projects — Felipe Oliboni",

        // Nav & Global
        theme_dark: "Dark",
        theme_light: "Light",
        copy: "copy",
        email_copied: "Email copied.",
        back: "Back",
        print_pdf: "Print / PDF",
        resume: "Resume",
        projects: "Projects",
        nav_lang_label: "Language",

        // Index
        kicker: "Infrastructure & Cloud · DevOps · Automation & AI",
        lead: "Infrastructure & Cloud Analyst focused on DevOps, automation and applied AI. For over 4 years I have run the infrastructure of a social impact platform on Google Cloud: CI/CD with GitHub Actions, Linux administration, cost optimization, and access and security governance. I also build automations that remove manual work from teams: n8n workflows, LLM API integrations (Claude) and internal systems on Notion and Google Workspace.",
        dir_resume: "Resume",
        dir_resume_meta: "Experience, education, and certifications",
        dir_email: "Email",
        dir_projects: "Projects",
        dir_projects_meta: "Planisfero, homelab, and more",

        glance_now_title: "Currently",
        glance_now_text: "Cloud Infrastructure Analyst at Incentiv (remote), managing GCP, production Linux servers, CI/CD with GitHub Actions, n8n and applied AI automations, and GCP cost optimization.",
        glance_edu_title: "Education",
        glance_edu_text: "Associate Degree in Cloud Computing (Cruzeiro do Sul, 2025) and B.Sc. in Physics (UFSC, 2022).",
        glance_certs_title: "Certifications",
        glance_certs_text: "GCP Associate Cloud Engineer, AWS Certified Cloud Practitioner, GitHub Foundations, and Santander Bootcamp 2025 – Automation with n8n (DIO).",

        // Projects Page
        projects_heading: "Projects",
        projects_sub: "Web applications and personal infrastructure built and maintained on the side.",
        project_open: "Open ↗",
        planisfero_title: "Planisfero",
        planisfero_desc: "Web geography game built from scratch: a flag, capital city, or country name appears and your challenge is to pinpoint it on the world map.",
        planisfero_b1: "197 sovereign countries + 38 optional territories (235 in total).",
        planisfero_b2: "3 game modes: Flags, Capitals, and Countries, with region filters.",
        planisfero_b3: "Customizable rules, mistake review, and pins for microstates and islands.",
        planisfero_b4: "Available in PT, EN, ES, and IT, with automatic language detection.",
        planisfero_b5: "Interactive map built with d3-geo and Natural Earth data.",
        omipods_title: "Omipods",
        omipods_desc: "Omarchy status bar plugin showing per-earbud battery (left and right) and ANC control for Redmi/Xiaomi earbuds on Linux.",
        omipods_b1: "Talks the proprietary Xiaomi protocol directly over classic Bluetooth RFCOMM in pure Python with zero third-party dependencies.",
        omipods_b2: "Real-time left/right battery percentage and charging state in the bar and popup panel.",
        omipods_b3: "Listening-mode switch: Off, Transparency, and Active Noise Cancellation (ANC).",
        omipods_b4: "QML widget streaming live JSON output from the Python client via socket.AF_BLUETOOTH.",
        omarchy_media_title: "Omarchy Media Strip",
        omarchy_media_desc: "QML now-playing bar widget for Omarchy 4 displaying the active track inline with album art and full playback controls.",
        omarchy_media_b1: "Inline icon and \"artist — title\" label in the bar with quick mouse shortcuts (middle-click to play/pause, scroll to skip).",
        omarchy_media_b2: "Popup with album art, seek bar, player switcher, and full transport controls (shuffle, repeat, and keyboard navigation).",
        omarchy_media_b3: "Right-click appearance menu (width, inline cover art, icon) supporting any MPRIS player (Spotify, mpv, Firefox, VLC).",
        homelab_title: "On-Premise Lab (Homelab)",
        homelab_meta: "Self-hosted infrastructure · Proxmox VE",
        homelab_desc: "Proxmox VE virtualization environment running multiple Linux instances and containerized workloads.",
        homelab_b1: "Services running in LXC and Docker, including production apps like WordPress.",
        homelab_b2: "Reverse proxy routing with Nginx.",
        homelab_b3: "Database authentication and access setup.",
        homelab_b4: "Backup policies for critical self-hosted services.",

        // Resume Page
        cv_role: "Infrastructure & Cloud · DevOps · Automation & AI",
        summary_title: "Summary",
        summary_text: "Infrastructure & Cloud Analyst focused on DevOps, automation and applied AI. For over 4 years I have run the infrastructure of a social impact platform on Google Cloud: CI/CD with GitHub Actions, Linux administration, cost optimization, and access and security governance. I also build automations that remove manual work from teams: n8n workflows, LLM API integrations (Claude) and internal systems on Notion and Google Workspace.",
        exp_title: "Experience",
        exp_incentiv_role: "Cloud Infrastructure Analyst (Remote)",
        exp_incentiv_date: "Jun. 2022 – Present",
        exp_incentiv_b1: "Google Cloud Platform infrastructure administration (Compute, IAM, Cloud Storage, BigQuery), with auditing and rightsizing that reduced monthly cloud spend.",
        exp_incentiv_b2: "CI/CD pipelines with GitHub Actions across the platform ecosystem, cutting deployment time.",
        exp_incentiv_b3: "Built n8n automations connecting Notion, Google Workspace, GCP, and internal APIs, eliminating manual work for sales and operations teams.",
        exp_incentiv_b4: "Integrated generative AI (Claude API / LLMs) into internal workflows through prompt engineering and automated pipelines.",
        exp_incentiv_b5: "Architected the company's Notion workspace and CRM (databases, relations, automations, and management dashboards).",
        exp_incentiv_b6: "Google Workspace super administrator and information security governance: access management, critical system reviews, and incident response.",
        exp_incentiv_b7: "Production Linux server administration and continuous monitoring of legacy services.",
        exp_sca_role: "IT Infrastructure Analyst (Florianópolis, SC)",
        exp_sca_date: "Feb. 2022 – Jun. 2022",
        exp_sca_b1: "Reorganized department policies, directories, and permissions, eliminating time lost on recurring access requests.",
        exp_sca_b2: "Supported on-premise infrastructure, networking, and Active Directory for 30+ employees, with an average resolution time under 30 minutes.",
        exp_ufsc_date: "Feb. 2018 – Oct. 2021",
        exp_ufsc_sub: "Academic research & technical support · Florianópolis, SC",
        exp_ufsc_r1: "Undergraduate Research Fellow — nanostructures",
        exp_ufsc_r1_date: "Aug. 2020 – Oct. 2021",
        exp_ufsc_r2: "Physics Dept. Computer Lab Assistant",
        exp_ufsc_r2_date: "Feb. 2019 – Aug. 2020",
        exp_ufsc_r3: "Linear Algebra Teaching Assistant",
        exp_ufsc_r3_date: "Feb. 2018 – Feb. 2019",
        exp_vscomp_role: "Support Analyst (Flores da Cunha, RS)",
        exp_vscomp_date: "Aug. 2012 – Dec. 2015",
        exp_vscomp_b1: "Technical support, troubleshooting, and ticket management for business clients.",
        exp_vscomp_b2: "Network support for companies without internal IT teams and workstation maintenance.",
        edu_title: "Education",
        edu_cloud: "Associate Degree in Cloud Computing",
        edu_cloud_date: "Grad. Dec. 2025",
        edu_physics: "Bachelor of Physics",
        edu_physics_date: "Grad. Aug. 2022",
        skills_title: "Skills",
        skills_tech: "Technical",
        skills_lang: "Languages",
        skills_lang_list: "Portuguese (native), English (advanced — EF SET C2), Italian (intermediate).",
        cert_title: "Certifications",
        cert_dio_name: "Santander Bootcamp 2025 – Automation with n8n",
        cert_dio_issuer: "DIO, Jan 2026"
    },
    it: {
        // Page titles
        page_title_home: "Felipe Oliboni — Infrastrutture & Cloud · DevOps · Automazione & IA",
        page_title_resume: "Curriculum — Felipe Oliboni",
        page_title_projects: "Progetti — Felipe Oliboni",

        // Nav & Global
        theme_dark: "Scuro",
        theme_light: "Chiaro",
        copy: "copia",
        email_copied: "Email copiata.",
        back: "Indietro",
        print_pdf: "Stampa / PDF",
        resume: "Curriculum",
        projects: "Progetti",
        nav_lang_label: "Lingua",

        // Index
        kicker: "Infrastrutture & Cloud · DevOps · Automazione & IA",
        lead: "Analista Infrastrutture & Cloud con focus su DevOps, automazione e IA applicata. Da oltre 4 anni gestisco l'infrastruttura di una piattaforma a impatto sociale su Google Cloud: CI/CD con GitHub Actions, amministrazione Linux, ottimizzazione dei costi e governance di accessi e sicurezza. Realizzo anche automazioni che eliminano il lavoro manuale dei team: workflow in n8n, integrazioni con API di LLM (Claude) e sistemi interni su Notion e Google Workspace.",
        dir_resume: "Curriculum",
        dir_resume_meta: "Esperienza, istruzione e certificazioni",
        dir_email: "Email",
        dir_projects: "Progetti",
        dir_projects_meta: "Planisfero, homelab e altro",

        glance_now_title: "Attualmente",
        glance_now_text: "Analista Infrastrutture Cloud presso Incentiv (da remoto), su GCP, server Linux in produzione, CI/CD con GitHub Actions, automazioni in n8n e IA applicata, e ottimizzazione dei costi su GCP.",
        glance_edu_title: "Istruzione",
        glance_edu_text: "Cloud Computing (Cruzeiro do Sul, 2025) e Laurea in Fisica (UFSC, 2022).",
        glance_certs_title: "Certificazioni",
        glance_certs_text: "GCP Associate Cloud Engineer, AWS Certified Cloud Practitioner, GitHub Foundations e Bootcamp Santander 2025 – Automazione con n8n (DIO).",

        // Projects Page
        projects_heading: "Progetti",
        projects_sub: "Applicazioni web e infrastruttura personale sviluppate e gestite nel tempo libero.",
        project_open: "Apri ↗",
        planisfero_title: "Planisfero",
        planisfero_desc: "Gioco web di geografia creato da zero: compare una bandiera, una capitale o il nome di un paese e la sfida è individuarlo sul planisfero.",
        planisfero_b1: "197 stati sovrani + 38 territori opzionali (235 in totale).",
        planisfero_b2: "3 modalità di gioco: Bandiere, Capitali e Paesi, con filtri per area geografica.",
        planisfero_b3: "Regole personalizzabili, ripasso degli errori e segnaposto per microstati e isole.",
        planisfero_b4: "Disponibile in PT, EN, ES e IT, con rilevamento automatico della lingua.",
        planisfero_b5: "Mappa interattiva realizzata con d3-geo e dati Natural Earth.",
        omipods_title: "Omipods",
        omipods_desc: "Plugin per la barra di stato di Omarchy che mostra la batteria separata di ciascun auricolare (sinistro e destro) e il controllo ANC per auricolari Redmi/Xiaomi su Linux.",
        omipods_b1: "Comunica direttamente via Bluetooth classico (RFCOMM) con il protocollo proprietario Xiaomi in puro Python, senza dipendenze esterne.",
        omipods_b2: "Percentuale di batteria individuale (sinistro/destro) e stato di ricarica in tempo reale nella barra e nel popup.",
        omipods_b3: "Selettore modalità d'ascolto: Disattivo, Trasparenza e Cancellazione del Rumore (ANC).",
        omipods_b4: "Widget QML che legge in tempo reale lo stream JSON dallo script Python via socket.AF_BLUETOOTH.",
        omarchy_media_title: "Omarchy Media Strip",
        omarchy_media_desc: "Widget multimediale (now-playing) in QML per la barra di Omarchy 4, con brano corrente inline, copertina dell'album e controlli completi.",
        omarchy_media_b1: "Etichetta inline \"artista — titolo\" nella barra con scorciatoie rapide del mouse (clic centrale per play/pausa, scroll per cambiare traccia).",
        omarchy_media_b2: "Popup con copertina dell'album, barra di avanzamento, selettore del player e controlli completi (shuffle, repeat e navigazione da tastiera).",
        omarchy_media_b3: "Menu aspetto con clic destro (larghezza, copertina inline e icona), compatibile con qualsiasi player MPRIS (Spotify, mpv, Firefox, VLC).",
        homelab_title: "Laboratorio On-Premise (Homelab)",
        homelab_meta: "Infrastruttura locale · Proxmox VE",
        homelab_desc: "Ambiente di virtualizzazione basato su Proxmox VE per gestire più istanze Linux e container.",
        homelab_b1: "Servizi in LXC e Docker, tra cui applicazioni reali come WordPress.",
        homelab_b2: "Reverse proxy configurato con Nginx.",
        homelab_b3: "Gestione dell'autenticazione e degli accessi ai database.",
        homelab_b4: "Policy di backup per i servizi critici in self-hosting.",

        // Resume Page
        cv_role: "Infrastrutture & Cloud · DevOps · Automazione & IA",
        summary_title: "Profilo",
        summary_text: "Analista Infrastrutture & Cloud con focus su DevOps, automazione e IA applicata. Da oltre 4 anni gestisco l'infrastruttura di una piattaforma a impatto sociale su Google Cloud: CI/CD con GitHub Actions, amministrazione Linux, ottimizzazione dei costi e governance di accessi e sicurezza. Realizzo anche automazioni che eliminano il lavoro manuale dei team: workflow in n8n, integrazioni con API di LLM (Claude) e sistemi interni su Notion e Google Workspace.",
        exp_title: "Esperienza",
        exp_incentiv_role: "Analista Infrastrutture Cloud (Remoto)",
        exp_incentiv_date: "Giu. 2022 – Presente",
        exp_incentiv_b1: "Amministrazione dell'infrastruttura su Google Cloud Platform (Compute, IAM, Cloud Storage, BigQuery), con audit e rightsizing che hanno ridotto i costi mensili.",
        exp_incentiv_b2: "Pipeline CI/CD con GitHub Actions per l'ecosistema della piattaforma, riducendo i tempi di deploy.",
        exp_incentiv_b3: "Sviluppo di automazioni in n8n integrando Notion, Google Workspace, GCP e API interne, eliminando attività manuali per i team commerciale e operativo.",
        exp_incentiv_b4: "Integrazione di IA generativa (Claude API / LLM) nei flussi interni tramite prompt engineering e pipeline automatizzate.",
        exp_incentiv_b5: "Progettazione del workspace Notion e del CRM aziendale (database, relazioni, automazioni e dashboard direzionali).",
        exp_incentiv_b6: "Super amministratore di Google Workspace e governance della sicurezza informatica: gestione accessi, revisione dei sistemi critici e risposta agli incidenti.",
        exp_incentiv_b7: "Amministrazione di server Linux in produzione e monitoraggio continuo dei servizi legacy.",
        exp_sca_role: "Sistemista IT (Florianópolis, SC)",
        exp_sca_date: "Feb. 2022 – Giu. 2022",
        exp_sca_b1: "Riorganizzazione delle policy di reparto, directory e permessi, eliminando i tempi morti legati alle richieste di accesso.",
        exp_sca_b2: "Supporto per infrastruttura locale, rete e Active Directory a oltre 30 dipendenti, con tempo medio di risoluzione inferiore a 30 minuti.",
        exp_ufsc_date: "Feb. 2018 – Ott. 2021",
        exp_ufsc_sub: "Ricerca accademica e supporto tecnico · Florianópolis, SC",
        exp_ufsc_r1: "Ricercatore universitario (iniziazione scientifica) — nanostrutture",
        exp_ufsc_r1_date: "Ago. 2020 – Ott. 2021",
        exp_ufsc_r2: "Borsista del laboratorio informatico del Dip. di Fisica",
        exp_ufsc_r2_date: "Feb. 2019 – Ago. 2020",
        exp_ufsc_r3: "Tutor di Algebra Lineare",
        exp_ufsc_r3_date: "Feb. 2018 – Feb. 2019",
        exp_vscomp_role: "Tecnico di Supporto IT (Flores da Cunha, RS)",
        exp_vscomp_date: "Ago. 2012 – Dic. 2015",
        exp_vscomp_b1: "Assistenza tecnica, troubleshooting e gestione ticket per aziende clienti.",
        exp_vscomp_b2: "Supporto di rete per realtà prive di un reparto IT interno e manutenzione delle postazioni di lavoro.",
        edu_title: "Istruzione",
        edu_cloud: "Laurea breve in Cloud Computing (CST)",
        edu_cloud_date: "Fine Dic. 2025",
        edu_physics: "Laurea in Fisica",
        edu_physics_date: "Fine Ago. 2022",
        skills_title: "Competenze",
        skills_tech: "Tecniche",
        skills_lang: "Lingue",
        skills_lang_list: "Portoghese (madrelingua), Inglese (avanzato — EF SET C2), Italiano (intermedio).",
        cert_title: "Certificazioni",
        cert_dio_name: "Bootcamp Santander 2025 – Automazione con n8n",
        cert_dio_issuer: "DIO, gen 2026"
    }
};

window.currentLang = 'pt';

function setLanguage(lang) {
    if (!translations[lang]) lang = 'en';
    window.currentLang = lang;
    localStorage.setItem('selectedLanguage', lang);
    applyLanguage(lang);
}

function applyLanguage(lang) {
    const dict = translations[lang] || translations.en;
    document.documentElement.lang = lang === 'pt' ? 'pt-BR' : lang;

    document.querySelectorAll('[data-i18n]').forEach((el) => {
        const key = el.getAttribute('data-i18n');
        if (dict[key]) el.textContent = dict[key];
    });

    const page = document.body.dataset.page;
    if (page === 'home' && dict.page_title_home) {
        document.title = dict.page_title_home;
    } else if (page === 'resume' && dict.page_title_resume) {
        document.title = dict.page_title_resume;
    } else if (page === 'projects' && dict.page_title_projects) {
        document.title = dict.page_title_projects;
    }

    document.querySelectorAll('.lang-btn').forEach((btn) => {
        btn.classList.remove('active');
        btn.setAttribute('aria-pressed', 'false');
    });

    const activeBtn = document.getElementById(`lang-${lang}`);
    if (activeBtn) {
        activeBtn.classList.add('active');
        activeBtn.setAttribute('aria-pressed', 'true');
    }

    if (typeof updateThemeButtonLabel === 'function') {
        updateThemeButtonLabel();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    let savedLang = localStorage.getItem('selectedLanguage');
    if (!savedLang || !translations[savedLang]) {
        const browserLang = (navigator.language || navigator.userLanguage || 'en').toLowerCase();
        if (browserLang.startsWith('pt')) savedLang = 'pt';
        else if (browserLang.startsWith('it')) savedLang = 'it';
        else savedLang = 'en';
    }
    window.currentLang = savedLang;
    applyLanguage(savedLang);
});
