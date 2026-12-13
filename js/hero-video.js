const heroVideo = document.querySelector('[data-hero-video]');

if (heroVideo) {
  const desktopMotion = window.matchMedia('(min-width: 992px) and (prefers-reduced-motion: no-preference)');
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  let sourceLoaded = false;

  const canPlayVideo = () => desktopMotion.matches && !document.hidden && !connection?.saveData;

  const pauseAndUsePoster = () => {
    heroVideo.pause();
    heroVideo.classList.remove('is-playing');
    if (sourceLoaded) {
      heroVideo.removeAttribute('src');
      heroVideo.load();
      sourceLoaded = false;
    }
  };

  const startVideo = () => {
    if (!canPlayVideo()) {
      pauseAndUsePoster();
      return;
    }

    if (!sourceLoaded) {
      heroVideo.src = heroVideo.dataset.videoSrc;
      heroVideo.load();
      sourceLoaded = true;
    }

    const playback = heroVideo.play();
    if (playback?.then) playback.then(() => heroVideo.classList.add('is-playing')).catch(pauseAndUsePoster);
  };

  heroVideo.addEventListener('playing', () => heroVideo.classList.add('is-playing'));
  heroVideo.addEventListener('error', pauseAndUsePoster);
  desktopMotion.addEventListener?.('change', startVideo);
  connection?.addEventListener?.('change', startVideo);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) heroVideo.pause();
    else startVideo();
  });

  startVideo();
}
