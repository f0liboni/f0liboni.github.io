# f0liboni.github.io

Personal website, resume, and projects page for **Felipe Oliboni** — hosted on GitHub Pages at [f0liboni.github.io](https://f0liboni.github.io).

## Overview

Static site built with plain HTML, CSS, and JavaScript (no frameworks or build step), featuring a dark-only Linux terminal look (JetBrains Mono + Geist, Tango palette) and automatic location-based internationalization in **PT**, **EN**, and **IT** (with a manual language switcher).

### Pages
- **`index.html`** — Intro, numbered link directory, and at-a-glance overview.
- **`resume.html`** — Full resume: experience, grouped skills, certifications and courses, education, and selected projects, with print styles tuned to a two-page A4 PDF (`@media print`).
- **`projects.html`** — Personal projects (*Planisfero*, *Omipods*, *Omarchy Media Strip*, and *On-Premise Lab / Homelab*).

### Structure
```text
.
├── index.html      # Home page
├── resume.html     # Resume
├── projects.html   # Personal projects
├── styles.css      # Terminal-style stylesheet (+ @media print)
├── app.js          # Utilities (toast notifications and copy email)
├── i18n.js         # PT / EN / IT translations and location-based language detection
├── og-image.png    # Open Graph card (1200×630)
```

## Run Locally

Any static file server works. For example, with Python:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

## Deployment

Published automatically from `main` via GitHub Pages to [f0liboni.github.io](https://f0liboni.github.io).

## Links

- Website: [f0liboni.github.io](https://f0liboni.github.io)
- GitHub: [github.com/f0liboni](https://github.com/f0liboni)
- LinkedIn: [linkedin.com/in/felipeoliboni](https://linkedin.com/in/felipeoliboni)
