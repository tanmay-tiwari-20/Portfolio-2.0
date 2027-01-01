const COUNT_DURATION_MS = 1800;

/** Starts the counter before hydration and releases the cover if startup fails. */
export const PRELOADER_BOOTSTRAP = String.raw`(() => {
  const root = document.documentElement;
  const isAutomated = /Googlebot|Bingbot|Slurp|DuckDuckBot|Baiduspider|YandexBot|OAI-SearchBot|GPTBot|PerplexityBot|Claude-SearchBot|ClaudeBot|Applebot|LinkedInBot|Twitterbot|facebookexternalhit/i.test(navigator.userAgent || '');
  const isDeepRoute = location.pathname !== '/' && location.pathname !== '';
  if (location.pathname.startsWith('/secret-admin') || root.dataset.preloaderComplete === 'true' || isAutomated || isDeepRoute) {
    root.dataset.preloaderComplete = 'true';
    root.dataset.preloaderState = 'complete';
    return;
  }
  root.classList.add('portfolio-loading');
  root.dataset.preloaderState = 'preparing';
  const startedAt = performance.now();
  root.dataset.preloaderStartedAt = String(startedAt);

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  let resourcesReady = false;
  let progress = 0;
  let number;
  let bar;
  const count = (now) => {
    const previousNumber = number;
    const previousBar = bar;
    if (!number?.isConnected) number = document.querySelector('[data-preloader-progress]')?.firstChild;
    if (!bar?.isConnected) bar = document.querySelector('[data-preloader-bar]');
    if (number && bar) {
      const skipMotion = resourcesReady && (motion.matches || document.hidden);
      // Keep the loading clock moving through individual asset events.
      // Cap catch-up jumps after dropped frames and reserve 100 for readiness.
      const elapsed = Math.max(0, now - startedAt);
      const linear = elapsed * 100 / ${COUNT_DURATION_MS};
      // Ease toward 99 on slow loads, leaving room for the final ready event.
      const target = resourcesReady ? Math.min(100, linear)
        : linear < 82 ? linear : 99 - 17 * Math.exp((82 - linear) / 24);
      // Paint the final two-digit frame even if readiness arrives between ticks.
      const next = skipMotion ? 100 : Math.min(target, progress + 2, progress < 99 ? 99 : 100);
      if (next !== progress || bar !== previousBar) bar.style.transform = 'scaleX(' + next / 100 + ')';
      const value = Math.floor(next);
      if (value !== Math.floor(progress) || number !== previousNumber) {
        number.nodeValue = String(value).padStart(2, '0');
      }
      progress = next;
      if (progress === 100) {
        window.dispatchEvent(new Event('portfolio:preloader-counted'));
        return;
      }
    }
    frame = window.requestAnimationFrame(count);
  };
  const ready = () => {
    resourcesReady = true;
    window.cancelAnimationFrame(frame);
    if (motion.matches || document.hidden) count(performance.now());
    else frame = window.requestAnimationFrame(count);
  };
  if (!motion.matches) frame = window.requestAnimationFrame(count);

  const release = () => {
    root.classList.remove('portfolio-loading');
    root.dataset.preloaderComplete = 'true';
    root.dataset.preloaderState = 'complete';
    const page = document.querySelector('[data-preloader-page]');
    if (page) { page.inert = false; page.removeAttribute('aria-busy'); }
    window.dispatchEvent(new Event('portfolio:preloader-complete'));
  };
  let timer = window.setTimeout(release, 8000);
  const hydrated = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(release, 8000);
  };
  const handoff = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(release, 10000);
  };
  const cleanup = () => {
    window.cancelAnimationFrame(frame);
    window.clearTimeout(timer);
    window.removeEventListener('pagehide', release);
    window.removeEventListener('portfolio:preloader-hydrated', hydrated);
    window.removeEventListener('portfolio:preloader-ready', ready);
    window.removeEventListener('portfolio:preloader-handoff', handoff);
    window.removeEventListener('portfolio:preloader-complete', cleanup);
  };
  window.addEventListener('pagehide', release, { once: true });
  window.addEventListener('portfolio:preloader-hydrated', hydrated);
  window.addEventListener('portfolio:preloader-ready', ready, { once: true });
  window.addEventListener('portfolio:preloader-handoff', handoff, { once: true });
  window.addEventListener('portfolio:preloader-complete', cleanup, { once: true });
})();`;
