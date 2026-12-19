const menu = document.querySelector('.toggle');
const header = document.querySelector('.bar');
const narrow = matchMedia('(max-width: 820px)');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const isOpen = () => menu.getAttribute('aria-expanded') === 'true';
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.querySelector('span').textContent = open ? 'Zavřít' : 'Menu';
}
menu.addEventListener('click', () => setMenu(!isOpen()));
narrow.addEventListener('change', () => setMenu(false));
document.addEventListener('click', event => {
  if (isOpen() && (!header.contains(event.target) || event.target.closest('a'))) setMenu(false);
});
document.addEventListener('focusin', event => {
  if (!header.contains(event.target) && isOpen()) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && isOpen()) {
    setMenu(false);
    menu.focus();
  }
});
// Scroll one course at a time. Touch and trackpad gestures use native scroll snapping.
const rail = document.querySelector('.rail');
const previous = document.querySelector('.previous');
const next = document.querySelector('.next');
function syncControls() {
  previous.disabled = rail.scrollLeft <= 2;
  next.disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 2;
}
function step(direction) {
  const pitch = rail.children[1].offsetLeft - rail.children[0].offsetLeft;
  rail.scrollBy({left: direction * pitch, behavior: motion.matches ? 'instant' : 'smooth'});
}
previous.addEventListener('click', () => step(-1));
next.addEventListener('click', () => step(1));
rail.addEventListener('scroll', syncControls, {passive:true});
window.addEventListener('resize', syncControls);
window.addEventListener('pageshow', syncControls);
syncControls();
document.getElementById('year').textContent = new Date().getFullYear();

// Intersection-based entrance transitions. Mark only off-screen items as hidden,
// so anchor navigation, back/forward restoration and no-JS remain usable.
if ('IntersectionObserver' in window && !motion.matches) {
  const items = [...document.querySelectorAll('[data-reveal]')];
  const revealObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      revealObserver.unobserve(entry.target);
    }
  }, {threshold:0.12, rootMargin:'0px 0px -35px 0px'});
  items.forEach(item => {
    const r = item.getBoundingClientRect();
    if (r.bottom < 0 || r.top < innerHeight * 0.9) item.classList.add('is-visible');
  });
  document.documentElement.classList.add('js-motion');
  items.forEach(item => revealObserver.observe(item));
  document.querySelectorAll('a[href^="#"]').forEach(link => link.addEventListener('click', () => {
    const target = document.querySelector(link.getAttribute('href'));
    if (target) target.querySelectorAll('[data-reveal]').forEach(el => el.classList.add('is-visible'));
  }));
}

// A quiet progress indicator helps orient visitors on longer pages.
const progress = document.querySelector('.scroll-progress');
let scrollScheduled = false;
function updateProgress() {
  const available = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.transform = `scaleX(${available > 0 ? Math.min(1, window.scrollY / available) : 0})`;
  scrollScheduled = false;
}
window.addEventListener('scroll', () => {
  if (!scrollScheduled) { requestAnimationFrame(updateProgress); scrollScheduled = true; }
}, {passive:true});
window.addEventListener('resize', updateProgress);
updateProgress();

// Play a one-time cinematic introduction without delaying content or trapping focus.
if (!motion.matches) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    document.documentElement.classList.add('intro-play');
  }));
}

// Ensure content is visible on bfcache restoration and in reduced-motion mode.
window.addEventListener("pageshow", event => { if (event.persisted || motion.matches) document.documentElement.classList.add("intro-play"); });

// Keep navigation context visible while moving between editorial sections.
const sectionLinks = [...document.querySelectorAll('.links a[href^="#"]')];
const sections = sectionLinks.map(link => document.querySelector(link.getAttribute('href'))).filter(Boolean);
if ('IntersectionObserver' in window) {
  const activeSectionObserver = new IntersectionObserver(entries => {
    const candidates = entries.filter(entry => entry.isIntersecting);
    if (!candidates.length) return;
    candidates.sort((a,b) => b.intersectionRatio - a.intersectionRatio);
    const current = `#${candidates[0].target.id}`;
    sectionLinks.forEach(link => {
      if (link.getAttribute('href') === current) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
  }, {rootMargin:'-25% 0px -45% 0px',threshold:[0,.15,.4]});
  sections.forEach(section => activeSectionObserver.observe(section));
}

// Make the hero introduction resilient when restoring a tab or page.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) document.documentElement.classList.add('intro-play');
});
