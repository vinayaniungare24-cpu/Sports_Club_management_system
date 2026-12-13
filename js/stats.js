const statsGrids = document.querySelectorAll('.about-section .achievement-grid');

statsGrids.forEach((statsGrid) => {
  const counters = [...statsGrid.querySelectorAll('[data-stat-count]')];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const formatValue = (number, counter) => {
    const value = counter.dataset.format === 'compact'
      ? (number < 1000 ? String(number) : `${(number / 1000).toFixed(1)}k`)
      : counter.dataset.format === 'locale'
        ? number.toLocaleString('en-IN')
        : String(number);
    return `${value}${counter.dataset.suffix || ''}`;
  };

  const animateCounter = (counter) => {
    const target = Number(counter.dataset.count);
    if (!Number.isFinite(target)) return;
    if (reducedMotion) {
      counter.textContent = formatValue(target, counter);
      return;
    }

    const duration = 1500;
    const startTime = performance.now();
    const tick = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      counter.textContent = formatValue(Math.round(target * eased), counter);
      if (progress < 1) requestAnimationFrame(tick);
    };
    counter.textContent = formatValue(0, counter);
    requestAnimationFrame(tick);
  };

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      counters.forEach(animateCounter);
    }, { threshold: 0.35 });
    observer.observe(statsGrid);
  } else {
    counters.forEach(animateCounter);
  }
});
