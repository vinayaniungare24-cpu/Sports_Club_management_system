const slider = document.querySelector('[data-facility-slider]');

if (slider && slider.dataset.sliderInitialized !== 'true') {
  slider.dataset.sliderInitialized = 'true';

  const slides = [...slider.querySelectorAll('.facility-slide')];
  let activeIndex = slides.findIndex((slide) => slide.classList.contains('is-active'));
  let timer = null;
  let paused = false;

  if (activeIndex < 0 && slides.length) {
    activeIndex = 0;
    slides[0].classList.add('is-active');
  }

  slides.forEach((slide, index) => {
    slide.loading = 'eager';
    slide.setAttribute('aria-hidden', String(index !== activeIndex));
  });

  // Trigger requests for all three local images before the first transition.
  const preloadedImages = slides.map((slide) => {
    const image = new Image();
    image.src = slide.currentSrc || slide.src;
    return image;
  });

  const stopTimer = () => {
    if (timer === null) return;
    window.clearInterval(timer);
    timer = null;
  };

  const startTimer = () => {
    if (timer !== null || paused || document.hidden || slides.length < 2) return;
    timer = window.setInterval(() => {
      slides[activeIndex].classList.remove('is-active');
      slides[activeIndex].setAttribute('aria-hidden', 'true');
      activeIndex = (activeIndex + 1) % slides.length;
      slides[activeIndex].classList.add('is-active');
      slides[activeIndex].setAttribute('aria-hidden', 'false');
    }, 2000);
  };

  slider.addEventListener('mouseenter', () => {
    paused = true;
    stopTimer();
  });
  slider.addEventListener('mouseleave', () => {
    paused = false;
    startTimer();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopTimer();
    else startTimer();
  });

  startTimer();
}
