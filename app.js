/* ==========================================================================
   Minimal Utilities: Theme Toggle & Copy Email
   ========================================================================== */

function getCurrentTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

function updateThemeButtonLabel() {
    const btn = document.getElementById('theme-toggle');
    if (!btn) return;
    const lang = window.currentLang || 'pt';
    const dict = (typeof translations !== 'undefined' && translations[lang]) ? translations[lang] : { theme_dark: 'Dark', theme_light: 'Light' };
    btn.textContent = getCurrentTheme() === 'dark' ? dict.theme_light : dict.theme_dark;
}

function toggleTheme() {
    const next = getCurrentTheme() === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('theme', next);
    updateThemeButtonLabel();
}

(function initTheme() {
    const saved = localStorage.getItem('theme');
    if (saved === 'dark' || saved === 'light') {
        document.documentElement.setAttribute('data-theme', saved);
    }
})();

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
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2000);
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
        : 'Email copied.';

    const fallbackCopy = () => {
        const ta = document.createElement('textarea');
        ta.value = email;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); } catch (_) {}
        document.body.removeChild(ta);
        showToast(msg);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(() => showToast(msg)).catch(fallbackCopy);
    } else {
        fallbackCopy();
    }
}

document.addEventListener('DOMContentLoaded', updateThemeButtonLabel);
