// Destaques do dia no formato do Status (DESIGN.md › The Movimento com Freio Rule):
// troca sozinho a cada 5 s; segurar o dedo pausa; botão de pausa sempre à vista; laterais voltam e avançam;
// arrastar para o lado troca; para fora da tela ou com a aba escondida; com "reduzir movimento", começa parado.
export const ICON_PAUSE = '<svg class="vt-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6v12M15 6v12"/></svg>';
export const ICON_PLAY = '<svg class="vt-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10-6.5z"/></svg>';

const DURATION = 5000;
const SWIPE = 40;

export function mountStories(section) {
  const story = section.querySelector('.vt-story');
  const slides = [...section.querySelectorAll('.vt-slide')];
  const bars = [...section.querySelectorAll('.vt-bars b')];
  const rings = [...section.querySelectorAll('.vt-ring')];
  const pauseBtn = section.querySelector('.vt-pause');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let i = 0, elapsed = 0, last = 0, raf = 0;
  let userPaused = reduce, holding = false, onScreen = true;

  const setPauseUI = () => {
    pauseBtn.setAttribute('aria-pressed', String(userPaused));
    pauseBtn.setAttribute('aria-label', userPaused ? 'Continuar destaques' : 'Pausar destaques');
    pauseBtn.innerHTML = userPaused ? ICON_PLAY : ICON_PAUSE;
    story.classList.toggle('paused', userPaused);
  };

  function show(n) {
    i = (n + slides.length) % slides.length;
    slides.forEach((s, k) => {
      const on = k === i;
      s.classList.toggle('on', on);
      s.inert = !on;
    });
    bars.forEach((b, k) => b.style.transform = `scaleX(${k < i ? 1 : 0})`);
    rings.forEach((r, k) => {
      r.setAttribute('aria-current', String(k === i));
      if (k === i) r.classList.add('seen');
    });
    elapsed = 0;
  }

  function frame(t) {
    if (!section.isConnected) return; // a tela mudou: encerra o laço
    raf = requestAnimationFrame(frame);
    const dt = last ? t - last : 0; last = t;
    if (userPaused || holding || !onScreen || document.hidden) return;
    elapsed += dt;
    bars[i].style.transform = `scaleX(${Math.min(1, elapsed / DURATION)})`;
    if (elapsed >= DURATION) show(i + 1);
  }

  section.querySelector('.vt-prev').addEventListener('click', () => show(i - 1));
  section.querySelector('.vt-next').addEventListener('click', () => show(i + 1));
  rings.forEach(r => r.addEventListener('click', () => {
    show(Number(r.dataset.go));
    story.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
  }));
  pauseBtn.addEventListener('click', () => { userPaused = !userPaused; setPauseUI(); });

  // Segurar pausa (como no Status); arrastar na horizontal troca.
  let x0 = null, y0 = null;
  const stage = story;
  stage.addEventListener('pointerdown', e => {
    if (e.target.closest('a, .vt-pause')) return;
    x0 = e.clientX; y0 = e.clientY; holding = true;
  });
  const release = e => {
    if (x0 === null) return;
    const dx = e.clientX - x0, dy = e.clientY - y0;
    holding = false; x0 = null;
    if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(dy)) {
      show(dx < 0 ? i + 1 : i - 1);
      e.preventDefault();
    }
  };
  stage.addEventListener('pointerup', release);
  stage.addEventListener('pointercancel', () => { holding = false; x0 = null; });
  stage.addEventListener('pointerleave', () => { holding = false; x0 = null; });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => { onScreen = en.isIntersecting; }, { threshold: 0.35 }).observe(story);
  }

  setPauseUI();
  show(0);
  raf = requestAnimationFrame(frame);
}
