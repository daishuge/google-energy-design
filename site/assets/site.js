/**
 * site.js — shared chrome for normal pages (MIT).
 * Fills <header data-site-header> and <footer data-site-footer>, marks the current nav item,
 * handles the light/dark toggle (dark default, saved in localStorage) and the mobile menu.
 * Also exports a small inline icon set (Material Symbols Rounded, Apache-2.0) for page scripts:
 * the lite Google Sans Flex build has no arrow glyphs (U+2190-2199), so never type arrows as text.
 * Usage: <script type="module" src="/assets/site.js"></script>
 */

/** Repository URL shown as "GitHub" in the nav and footer. */
export const GITHUB_URL = 'https://github.com/daishuge/google-energy-design';

/** Primary navigation (path prefixes decide the active item). */
export const NAV = [
  { href: '/film', label: 'Film' },
  { href: '/scenes/', label: 'Scenes' },
  { href: '/components', label: 'Components' },
  { href: '/tokens', label: 'Tokens' },
  { href: '/motion', label: 'Motion' },
  { href: '/skill', label: 'Skill' },
  { href: GITHUB_URL, label: 'GitHub', external: true },
];

/** Material Symbols Rounded path data (viewBox 0 -960 960 960). */
export const ICON_PATHS = {
  arrow_outward: 'M640-624 284-268q-11 11-28 11t-28-11q-11-11-11-28t11-28l356-356H280q-17 0-28.5-11.5T240-720q0-17 11.5-28.5T280-760h400q17 0 28.5 11.5T720-720v400q0 17-11.5 28.5T680-280q-17 0-28.5-11.5T640-320v-304Z',
  arrow_forward: 'M647-440H200q-17 0-28.5-11.5T160-480q0-17 11.5-28.5T200-520h447L451-716q-12-12-11.5-28t12.5-28q12-11 28-11.5t28 11.5l264 264q6 6 8.5 13t2.5 15q0 8-2.5 15t-8.5 13L508-188q-11 11-27.5 11T452-188q-12-12-12-28.5t12-28.5l195-195Z',
  play: 'M320-273v-414q0-17 12-28.5t28-11.5q5 0 10.5 1.5T381-721l326 207q9 6 13.5 15t4.5 19q0 10-4.5 19T707-446L381-239q-5 3-10.5 4.5T360-233q-16 0-28-11.5T320-273Z',
  pause: 'M640-200q-33 0-56.5-23.5T560-280v-400q0-33 23.5-56.5T640-760q33 0 56.5 23.5T720-680v400q0 33-23.5 56.5T640-200Zm-320 0q-33 0-56.5-23.5T240-280v-400q0-33 23.5-56.5T320-760q33 0 56.5 23.5T400-680v400q0 33-23.5 56.5T320-200Z',
  replay: 'M480-80q-75 0-140.5-28.5t-114-77q-48.5-48.5-77-114T120-440q0-17 11.5-28.5T160-480q17 0 28.5 11.5T200-440q0 117 81.5 198.5T480-160q117 0 198.5-81.5T760-440q0-117-81.5-198.5T480-720h-6l34 34q12 12 11.5 28T508-630q-12 12-28.5 12.5T451-629L348-732q-12-12-12-28t12-28l103-103q12-12 28.5-11.5T508-890q11 12 11.5 28T508-834l-34 34h6q75 0 140.5 28.5t114 77q48.5 48.5 77 114T840-440q0 75-28.5 140.5t-77 114q-48.5 48.5-114 77T480-80Z',
  skip_next: 'M660-280v-400q0-17 11.5-28.5T700-720q17 0 28.5 11.5T740-680v400q0 17-11.5 28.5T700-240q-17 0-28.5-11.5T660-280Zm-440-35v-330q0-18 12-29t28-11q5 0 11 1t11 5l248 166q9 6 13.5 14.5T548-480q0 10-4.5 18.5T530-447L282-281q-5 4-11 5t-11 1q-16 0-28-11t-12-29Z',
  skip_previous: 'M220-280v-400q0-17 11.5-28.5T260-720q17 0 28.5 11.5T300-680v400q0 17-11.5 28.5T260-240q-17 0-28.5-11.5T220-280Zm458-1L430-447q-9-6-13.5-14.5T412-480q0-10 4.5-18.5T430-513l248-166q5-4 11-5t11-1q16 0 28 11t12 29v330q0 18-12 29t-28 11q-5 0-11-1t-11-5Z',
  download: 'M480-337q-8 0-15-2.5t-13-8.5L308-492q-12-12-11.5-28t11.5-28q12-12 28.5-12.5T365-549l75 75v-286q0-17 11.5-28.5T480-800q17 0 28.5 11.5T520-760v286l75-75q12-12 28.5-11.5T652-548q11 12 11.5 28T652-492L508-348q-6 6-13 8.5t-15 2.5ZM240-160q-33 0-56.5-23.5T160-240v-80q0-17 11.5-28.5T200-360q17 0 28.5 11.5T240-320v80h480v-80q0-17 11.5-28.5T760-360q17 0 28.5 11.5T800-320v80q0 33-23.5 56.5T720-160H240Z',
  copy: 'M360-240q-33 0-56.5-23.5T280-320v-480q0-33 23.5-56.5T360-880h360q33 0 56.5 23.5T800-800v480q0 33-23.5 56.5T720-240H360Zm0-80h360v-480H360v480ZM200-80q-33 0-56.5-23.5T120-160v-520q0-17 11.5-28.5T160-720q17 0 28.5 11.5T200-680v520h400q17 0 28.5 11.5T640-120q0 17-11.5 28.5T600-80H200Zm160-240v-480 480Z',
  check: 'm382-354 339-339q12-12 28-12t28 12q12 12 12 28.5T777-636L410-268q-12 12-28 12t-28-12L182-440q-12-12-11.5-28.5T183-497q12-12 28.5-12t28.5 12l142 143Z',
  notes: 'M160-240q-17 0-28.5-11.5T120-280q0-17 11.5-28.5T160-320h400q17 0 28.5 11.5T600-280q0 17-11.5 28.5T560-240H160Zm0-200q-17 0-28.5-11.5T120-480q0-17 11.5-28.5T160-520h640q17 0 28.5 11.5T840-480q0 17-11.5 28.5T800-440H160Zm0-200q-17 0-28.5-11.5T120-680q0-17 11.5-28.5T160-720h640q17 0 28.5 11.5T840-680q0 17-11.5 28.5T800-640H160Z',
};

/** Inline SVG markup for an icon from ICON_PATHS (decorative, aria-hidden). */
export function icon(name, cls = 'site-i') {
  return `<svg class="${cls}" viewBox="0 -960 960 960" aria-hidden="true" focusable="false"><path d="${ICON_PATHS[name]}"/></svg>`;
}

const THEME_KEY = 'energy-theme';

/** Current theme: 'dark' (default) or 'light'. */
export function getTheme() {
  const q = new URLSearchParams(location.search).get('theme');
  if (q === 'light' || q === 'dark') return q;
  try { return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark'; } catch { return 'dark'; }
}

/** Apply and remember a theme. @param {'dark'|'light'} theme */
export function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem(THEME_KEY, theme); } catch { /* private mode */ }
  const btn = document.querySelector('.site-theme-btn');
  if (btn) btn.setAttribute('aria-label', theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function isCurrent(href) {
  const p = location.pathname.replace(/\.html$/, '').replace(/\/index$/, '/');
  if (href.endsWith('/')) return p === href || p.startsWith(href);
  return p === href || p.startsWith(`${href}/`);
}

function headerHTML() {
  const links = NAV.map((n) => n.external
    ? `<a class="site-nav__ext" href="${esc(n.href)}" rel="noopener">${esc(n.label)}${icon('arrow_outward', 'site-i site-i--ext')}</a>`
    : `<a href="${esc(n.href)}"${isCurrent(n.href) ? ' aria-current="page"' : ''}>${esc(n.label)}</a>`).join('');
  return `<a class="site-skip" href="#main">Skip to content</a>
  <div class="site-wrap site-header__in">
    <a class="site-brand" href="/" aria-label="Energy home">
      <img src="/assets/energy/c-mark.svg" alt="" width="28" height="28">
      <span class="site-brand__word">Energy</span>
    </a>
    <button class="site-icon-btn site-menu-btn" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="site-nav">
      <svg class="i-close" viewBox="0 -960 960 960" aria-hidden="true"><path d="M480-424 284-228q-11 11-28 11t-28-11q-11-11-11-28t11-28l196-196-196-196q-11-11-11-28t11-28q11-11 28-11t28 11l196 196 196-196q11-11 28-11t28 11q11 11 11 28t-11 28L536-480l196 196q11 11 11 28t-11 28q-11 11-28 11t-28-11L480-424Z"/></svg>
      <svg class="i-menu" viewBox="0 -960 960 960" aria-hidden="true"><path d="M160-240q-17 0-28.5-11.5T120-280q0-17 11.5-28.5T160-320h640q17 0 28.5 11.5T840-280q0 17-11.5 28.5T800-240H160Zm0-200q-17 0-28.5-11.5T120-480q0-17 11.5-28.5T160-520h640q17 0 28.5 11.5T840-480q0 17-11.5 28.5T800-440H160Zm0-200q-17 0-28.5-11.5T120-680q0-17 11.5-28.5T160-720h640q17 0 28.5 11.5T840-680q0 17-11.5 28.5T800-640H160Z"/></svg>
    </button>
    <nav class="site-nav" id="site-nav" aria-label="Primary">${links}</nav>
    <button class="site-icon-btn site-theme-btn" type="button" aria-label="Switch to light theme">
      <svg class="i-sun" viewBox="0 -960 960 960" aria-hidden="true"><path d="M480-280q-83 0-141.5-58.5T280-480q0-83 58.5-141.5T480-680q83 0 141.5 58.5T680-480q0 83-58.5 141.5T480-280ZM200-440H80q-17 0-28.5-11.5T40-480q0-17 11.5-28.5T80-520h120q17 0 28.5 11.5T240-480q0 17-11.5 28.5T200-440Zm680 0H760q-17 0-28.5-11.5T720-480q0-17 11.5-28.5T760-520h120q17 0 28.5 11.5T920-480q0 17-11.5 28.5T880-440ZM480-760q-17 0-28.5-11.5T440-800v-120q0-17 11.5-28.5T480-960q17 0 28.5 11.5T520-920v120q0 17-11.5 28.5T480-760Zm0 720q-17 0-28.5-11.5T440-80v-120q0-17 11.5-28.5T480-240q17 0 28.5 11.5T520-200v120q0 17-11.5 28.5T480-40Z"/></svg>
      <svg class="i-moon" viewBox="0 -960 960 960" aria-hidden="true"><path d="M480-120q-150 0-255-105T120-480q0-150 105-255t255-105q14 0 27.5 1t26.5 3q-41 29-65.5 75.5T444-660q0 90 63 153t153 63q55 0 101-24.5t75-65.5q2 13 3 26.5t1 27.5q0 150-105 255T480-120Z"/></svg>
    </button>
  </div>`;
}

function footerHTML() {
  return `<div class="site-wrap site-footer__in">
    <p>Unofficial study. Not affiliated with or endorsed by Google. No Google logos or film frames are included; the name appears only to say what was studied. The C mark is original. Code and docs MIT, photos public domain.</p>
    <nav aria-label="Footer">
      <a href="/credits">Credits</a>
      <a href="/credits#licences">Licences</a>
      <a href="/skill">Skill</a>
      <a href="${esc(GITHUB_URL)}" rel="noopener">GitHub</a>
    </nav>
  </div>`;
}

/** Render header/footer and wire interactions. Safe to call more than once. */
export function initSite() {
  setTheme(getTheme());
  const header = document.querySelector('[data-site-header]');
  const footer = document.querySelector('[data-site-footer]');
  if (header && !header.dataset.ready) {
    header.classList.add('site-header');
    header.innerHTML = headerHTML();
    header.dataset.ready = '1';
    const menu = header.querySelector('.site-menu-btn');
    const setMenu = (open) => {
      const was = document.body.classList.contains('nav-open');
      document.body.classList.toggle('nav-open', open);
      menu.setAttribute('aria-expanded', String(open));
      menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      // the open menu covers the page: make everything outside the header inert (no Tab stops or
      // clicks on hidden content) and move focus into the menu
      for (const el of document.body.children) if (el !== header && el.tagName !== 'SCRIPT') el.inert = open;
      if (open && !was) header.querySelector('.site-nav a')?.focus();
    };
    menu.addEventListener('click', () => setMenu(!document.body.classList.contains('nav-open')));
    header.querySelectorAll('.site-nav a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
    header.querySelector('.site-theme-btn').addEventListener('click', () => setTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.body.classList.contains('nav-open')) { setMenu(false); menu.focus(); }
    });
    // the menu is a mobile-only overlay: close it when the viewport grows past the breakpoint
    matchMedia('(min-width: 861px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });
  }
  if (footer && !footer.dataset.ready) {
    footer.classList.add('site-footer');
    footer.innerHTML = footerHTML();
    footer.dataset.ready = '1';
  }
}

/**
 * Horizontally scrolling chip rows (.gx-index): mark which ends are clipped (CSS fades them, the
 * scroll cue) and keep the highlighted chip (.is-current) in view as the reader scrolls the page.
 * Links may be added later (tokens.js builds its row), so a MutationObserver re-checks.
 */
export function initScrollRows(root = document) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const row of root.querySelectorAll('.gx-index')) {
    if (row.dataset.scrollRow) continue;
    row.dataset.scrollRow = '1';
    const edges = () => {
      const max = row.scrollWidth - row.clientWidth;
      row.classList.toggle('is-clip-start', row.scrollLeft > 2);
      row.classList.toggle('is-clip-end', max - row.scrollLeft > 2);
    };
    let last = null;
    const follow = () => {
      const cur = row.querySelector('a.is-current');
      if (!cur || cur === last) return;
      last = cur;
      const pad = 28, l = cur.getBoundingClientRect().left - row.getBoundingClientRect().left + row.scrollLeft, r = l + cur.offsetWidth;
      let x = row.scrollLeft;
      if (l - pad < x) x = l - pad;
      else if (r + pad > x + row.clientWidth) x = r + pad - row.clientWidth;
      if (x !== row.scrollLeft) row.scrollTo({ left: Math.max(0, x), behavior: reduced ? 'auto' : 'smooth' });
    };
    row.addEventListener('scroll', edges, { passive: true });
    addEventListener('resize', edges, { passive: true });
    new MutationObserver(() => { edges(); follow(); }).observe(row, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    edges();
  }
}

initSite();
addEventListener('DOMContentLoaded', () => initScrollRows());
if (document.readyState !== 'loading') initScrollRows();
