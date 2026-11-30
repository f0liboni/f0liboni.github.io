/* ==========================================================================
   Minimal Utilities: Toast & Copy Email
   ========================================================================== */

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
