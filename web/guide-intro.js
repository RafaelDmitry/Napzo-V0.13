// The landing page and a direct visit to the map share one introduction.
(() => {
  const landing = document.getElementById('landing');
  const guide = document.querySelector('.guideBtn, #guide');
  const key = 'napzo.v013.guideShown';
  if (!guide || (location.hash && location.hash !== '#') || document.querySelector('dialog[open]')) return;
  try { if (localStorage.getItem(key)) return; } catch {}

  const note = document.createElement('div');
  note.id = 'zozoIntro';
  note.innerHTML = '<button type="button" class="introOpen"><span class="introOwl">' +
    travelOwl('walk') + '</span><span><strong></strong><span class="introLink"></span></span></button>' +
    '<button type="button" class="introClose"><svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2"><path d="M5 5L15 15M15 5L5 15"/></svg></button>';
  const open = note.querySelector('.introOpen');
  const close = note.querySelector('.introClose');
  const header = guide.closest('header');
  header.append(note);
  guide.classList.add('showGuide');
  const root = document.documentElement;
  function place() {
    const button = guide.getBoundingClientRect();
    const bar = header.getBoundingClientRect();
    const center = button.left - bar.left + button.width / 2;
    const left = Math.max(10, Math.min(center - note.offsetWidth / 2, bar.width - note.offsetWidth - 10));
    note.style.left = left + 'px';
    note.style.top = (button.bottom - bar.top + 13) + 'px';
    note.style.setProperty('--arrow', (center - left) + 'px');
    if (landing) {
      const portrait = landing.querySelector('.sleep');
      const box = portrait.getBoundingClientRect();
      const room = box.bottom - note.getBoundingClientRect().bottom - 4;
      const overlaps = left < box.right && left + note.offsetWidth > box.left;
      const scale = overlaps ? Math.min(1, room / portrait.offsetHeight) : 1;
      portrait.style.setProperty('--intro-scale', Math.max(0, scale));
      landing.classList.toggle('introInFront', scale < 1);
      landing.classList.toggle('introCompact', overlaps && room < 60);
    }
  }
  function translate() {
    const language = root.lang === 'id';
    note.querySelector('strong').textContent = language ? 'Hai, aku Zozo!' : 'Hi, I’m Zozo!';
    note.querySelector('.introLink').textContent = language
      ? (landing ? 'Buka Cara pakai →' : 'Buka Panduan →') : 'Open the Guide →';
    close.setAttribute('aria-label', language ? 'Tutup sapaan Zozo' : 'Dismiss Zozo’s tip');
    place();
  }
  const listeners = new AbortController();
  const {signal} = listeners;
  const observer = new MutationObserver(translate);
  const size = new ResizeObserver(place);
  function dismiss() {
    if (note.contains(document.activeElement)) guide.focus({preventScroll:true});
    listeners.abort();
    observer.disconnect();
    size.disconnect();
    guide.classList.remove('showGuide');
    landing?.classList.remove('introInFront', 'introCompact');
    landing?.querySelector('.sleep').style.removeProperty('--intro-scale');
    note.remove();
  }
  close.onclick = dismiss;
  open.onclick = () => { dismiss(); guide.click(); };
  document.addEventListener('click', event => {
    if (!note.contains(event.target) && !event.target.closest('#lang,#language,#theme')) dismiss();
  }, {signal, capture:true});
  document.addEventListener('keydown', event => { if (event.key === 'Escape') dismiss(); }, {signal});
  document.addEventListener('focusin', event => {
    if (!header.contains(event.target) || event.target.closest('#searchForm')) dismiss();
  }, {signal});
  window.addEventListener('pagehide', dismiss, {signal});
  window.addEventListener('resize', place, {signal});
  observer.observe(root, {attributes:true, attributeFilter:['lang']});
  size.observe(guide);
  size.observe(note);
  translate();
  try { localStorage.setItem(key, '1'); } catch {}
})();
