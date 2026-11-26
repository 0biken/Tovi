import '@fontsource-variable/outfit';
import './style.css';

// ---- Platform hint: put the visitor's own platform first. Both options always show. ----
const ua = navigator.userAgent;
const onAndroid = /Android/i.test(ua);
const onPhone = onAndroid || /iPhone|iPad|iPod/i.test(ua);

function putFirst(container, platform) {
  const el = container?.querySelector(`:scope > [data-platform="${platform}"]`);
  if (el && el !== container.firstElementChild) container.prepend(el);
}

if (onAndroid) {
  const cta = document.querySelector('[data-cta-row]');
  putFirst(cta, 'android');
  cta.querySelector('[data-platform="android"]').className = 'btn btn-primary';
  cta.querySelector('[data-platform="windows"]').className = 'btn btn-secondary';
  putFirst(document.querySelector('[data-cards]'), 'android');
}

// ---- Phones: no QR to scan (you're already on the phone); offer to copy the link instead. ----
if (onPhone) {
  document.querySelector('[data-qr]')?.setAttribute('hidden', '');
  const copy = document.querySelector('[data-copy-link]');
  const status = document.querySelector('[data-copy-status]');
  if (copy && navigator.clipboard) {
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      const url = `${location.origin}${location.pathname}#download`;
      try {
        await navigator.clipboard.writeText(url);
        status.textContent = 'Link copied.';
      } catch {
        status.textContent = url;
      }
    });
  }
}

// ---- Pending downloads (before the first release): point screen readers at the "not live yet" note. ----
for (const a of document.querySelectorAll('a[data-pending]')) {
  a.setAttribute('aria-describedby', 'pending-note');
}

// ---- Tabs (ARIA tabs pattern: arrow keys move, Home/End jump) ----
const tablist = document.querySelector('[role="tablist"]');
if (tablist) {
  const tabs = [...tablist.querySelectorAll('[role="tab"]')];
  const select = (tab) => {
    for (const t of tabs) {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    }
  };
  tablist.addEventListener('click', (e) => {
    const tab = e.target.closest('[role="tab"]');
    if (tab) select(tab);
  });
  tablist.addEventListener('keydown', (e) => {
    const i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const tab = tabs[(next + tabs.length) % tabs.length];
    tab.focus();
    select(tab);
  });
}

// ---- Hero: load three.js after first paint, so the headline is never waiting on it. ----
const stage = document.querySelector('[data-hero]');
if (stage) {
  const start = () => import('./hero.js').then(({ mountHero }) => mountHero(stage));
  if ('requestIdleCallback' in window) requestIdleCallback(start, { timeout: 1500 });
  else setTimeout(start, 200);
}
