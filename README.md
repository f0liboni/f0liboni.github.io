# foliboni.dev

Site pessoal, currículo e página de projetos de **Felipe Oliboni** — hospedado via GitHub Pages no domínio [foliboni.dev](https://foliboni.dev).

## Visão geral

Projeto estático em HTML, CSS e JavaScript puro (sem frameworks ou etapa de build), com layout editorial minimalista em tema escuro e internacionalização em **PT**, **EN** e **IT** detectada automaticamente pela localização do visitante.

### Páginas
- **`index.html`** — Apresentação, índice numerado de links e resumo rápido.
- **`resume.html`** — Currículo completo com experiência, formação, habilidades, certificações e estilo dedicado de impressão (`Imprimir / PDF`).
- **`projects.html`** — Projetos pessoais (*Planisfero*, *Omipods*, *Omarchy Media Strip* e *Laboratório On-Premise / Homelab*).

### Estrutura
```text
.
├── index.html      # Página inicial
├── resume.html     # Currículo
├── projects.html   # Projetos pessoais
├── styles.css      # Sistema visual editorial (tema escuro + @media print)
├── app.js          # Utilitários (toast e copiar e-mail)
├── i18n.js         # Traduções PT / EN / IT e detecção de idioma por localização
├── og-image.png    # Card Open Graph (1200×630)
└── CNAME           # Domínio customizado (foliboni.dev)
```

## Rodar localmente

Qualquer servidor estático funciona. Por exemplo, com Python:

```bash
python3 -m http.server 8000
```

Depois basta abrir `http://localhost:8000` no navegador.

## Branches

- **`main`** — Produção (publicada automaticamente pelo GitHub Pages em `foliboni.dev`).
- **`develop`** — Branch de desenvolvimento e testes antes de subir para `main`.

## Links

- Site: [foliboni.dev](https://foliboni.dev)
- GitHub: [github.com/f0liboni](https://github.com/f0liboni)
- LinkedIn: [linkedin.com/in/felipeoliboni](https://linkedin.com/in/felipeoliboni)
