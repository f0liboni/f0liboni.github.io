/* ==========================================================================
   Shared UI Interactions & Interactive DevOps Terminal
   ========================================================================== */

function toggleContactMenu(event) {
    if (event) event.stopPropagation();
    const menu = document.getElementById('contact-menu');
    const trigger = document.getElementById('contact-trigger');
    if (!menu) return;
    const isOpen = menu.classList.toggle('open');
    if (trigger) trigger.setAttribute('aria-expanded', String(isOpen));
}

function closeContactMenu() {
    const menu = document.getElementById('contact-menu');
    const trigger = document.getElementById('contact-trigger');
    if (menu && menu.classList.contains('open')) {
        menu.classList.remove('open');
        if (trigger) trigger.setAttribute('aria-expanded', 'false');
    }
}

document.addEventListener('click', (event) => {
    const menu = document.getElementById('contact-menu');
    if (menu && !menu.contains(event.target)) {
        closeContactMenu();
    }
});

document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeContactMenu();
});

/* Toast helper & Email copy */
let toastTimer = null;
function showToast(message) {
    let toast = document.getElementById('site-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'site-toast';
        toast.className = 'toast';
        document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
}

function copyEmail(event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    const email = 'foliboni@gmail.com';
    const lang = window.currentLang || 'pt';
    const msg = (typeof translations !== 'undefined' && translations[lang]?.email_copied)
        ? translations[lang].email_copied
        : 'Email copied!';

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(() => showToast(msg)).catch(() => showToast(email));
    } else {
        showToast(email);
    }
}

/* Mouse-tracking spotlight glow on glass cards */
document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.card').forEach((card) => {
        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            card.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
            card.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
        });
    });

    initInteractiveTerminal();
});

/* Interactive Terminal Widget (index.html) */
function initInteractiveTerminal() {
    const output = document.getElementById('terminal-output');
    const input = document.getElementById('terminal-input');
    const body = document.getElementById('terminal-body');
    if (!output || !input || !body) return;

    const commands = {
        help: () => [
            '<span class="term-emerald">Available commands:</span>',
            '  <span class="term-cmd">whoami</span>    — profile & role summary',
            '  <span class="term-cmd">skills</span>    — cloud, containers & devops stack',
            '  <span class="term-cmd">certs</span>     — active cloud certifications',
            '  <span class="term-cmd">contact</span>   — github, linkedin, email & whatsapp',
            '  <span class="term-cmd">clear</span>     — clear terminal output'
        ],
        whoami: () => [
            '<span class="term-emerald">Felipe Oliboni</span> — DevOps | SRE | Infrastructure Analyst',
            '<span class="term-muted">Background:</span> Cloud Computing (CST) & Physics (B.Sc. UFSC)',
            '<span class="term-muted">Focus:</span> Linux, GCP, AWS, Kubernetes, CI/CD & FinOps (-75% GCP cost)'
        ],
        skills: () => [
            '<span class="term-sky">Cloud/OS:</span>    GCP, AWS, Linux, GSuite',
            '<span class="term-sky">Containers:</span>  Kubernetes, Docker, Terraform',
            '<span class="term-sky">DevOps/Code:</span> Git, CI/CD (GitLab), Python, SQL, n8n'
        ],
        certs: () => [
            '<span class="term-emerald">✓</span> GCP — Associate Cloud Engineer',
            '<span class="term-emerald">✓</span> AWS — Certified Cloud Practitioner',
            '<span class="term-emerald">✓</span> GitHub — GitHub Foundations'
        ],
        contact: () => [
            '<span class="term-sky">GitHub:</span>   <a href="https://github.com/f0liboni" target="_blank" rel="noopener noreferrer" style="color:#34d399;text-decoration:underline;">github.com/f0liboni</a>',
            '<span class="term-sky">LinkedIn:</span> <a href="https://linkedin.com/in/felipeoliboni" target="_blank" rel="noopener noreferrer" style="color:#34d399;text-decoration:underline;">linkedin.com/in/felipeoliboni</a>',
            '<span class="term-sky">Email:</span>    <a href="mailto:foliboni@gmail.com" style="color:#34d399;text-decoration:underline;">foliboni@gmail.com</a>',
            '<span class="term-sky">WhatsApp:</span> <a href="https://wa.me/5554999777842" target="_blank" rel="noopener noreferrer" style="color:#34d399;text-decoration:underline;">wa.me/5554999777842</a>'
        ]
    };

    function appendLine(html) {
        const div = document.createElement('div');
        div.className = 'term-line';
        div.innerHTML = html;
        output.appendChild(div);
    }

    function runCommand(rawCmd) {
        const cmd = rawCmd.trim().toLowerCase();
        if (!cmd) return;

        if (cmd === 'clear') {
            output.innerHTML = '';
            return;
        }

        appendLine(`<span class="term-prompt">foliboni@cloud:~$</span> <span class="term-cmd">${escapeHtml(cmd)}</span>`);

        if (commands[cmd]) {
            commands[cmd]().forEach((line) => appendLine(line));
        } else {
            appendLine(`<span class="term-muted">bash: ${escapeHtml(cmd)}: command not found. Type <span class="term-emerald">help</span>.</span>`);
        }

        body.scrollTop = body.scrollHeight;
    }

    function escapeHtml(str) {
        return str.replace(/[&<>"']/g, (c) => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[c]));
    }

    // Initial boot output
    runCommand('whoami');

    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            runCommand(input.value);
            input.value = '';
        }
    });

    body.addEventListener('click', (e) => {
        if (e.target.tagName !== 'A') input.focus();
    });

    document.querySelectorAll('[data-term-cmd]').forEach((btn) => {
        btn.addEventListener('click', () => {
            runCommand(btn.getAttribute('data-term-cmd'));
            input.focus();
        });
    });
}
