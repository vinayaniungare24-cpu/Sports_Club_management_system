(() => {
  const toggle = document.querySelector('.nav-toggle');
  const menu = document.querySelector('#primary-menu');
  const header = document.querySelector('.site-header');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const navLinks = [...document.querySelectorAll('.navbar-nav .nav-link[href^="#"]')];

  const setActiveNav = (targetId) => {
    navLinks.forEach((link) => {
      const active = link.hash === `#${targetId}`;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  };

  const updateHeader = () => {
    const scrolled = window.scrollY > 8;
    header?.classList.toggle('is-scrolled', scrolled);
    header?.classList.toggle('is-compact', window.scrollY > 72);
  };

  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });

  if (toggle && menu) {
    const closeMenu = () => {
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Open navigation');
      menu.classList.remove('is-open');
    };

    toggle.addEventListener('click', () => {
      const isOpen = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!isOpen));
      toggle.setAttribute('aria-label', isOpen ? 'Open navigation' : 'Close navigation');
      menu.classList.toggle('is-open', !isOpen);
    });

    menu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menu.classList.contains('is-open')) {
        closeMenu();
        toggle.focus();
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth >= 992) closeMenu();
    });
  }

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const href = link.getAttribute('href');
      if (!href || href === '#') return;
      const target = document.querySelector(href);
      if (!target) return;
      event.preventDefault();
      if (link.matches('.navbar-nav .nav-link')) setActiveNav(href.slice(1));
      target.scrollIntoView({ behavior: prefersReducedMotion.matches ? 'auto' : 'smooth' });
      history.replaceState(null, '', href);
    });
  });

  const sections = [...document.querySelectorAll('main section[id], #contact')];
  if ('IntersectionObserver' in window && navLinks.length && sections.length) {
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        setActiveNav(entry.target.id);
      });
    }, { rootMargin: '-22% 0px -66% 0px', threshold: 0 });
    sections.forEach((section) => sectionObserver.observe(section));
  }

  const revealTargets = document.querySelectorAll(
    '.section-heading, .sport-card, .program-card, .event-row, .facility-photo, .coach-card, .membership-box, .testimonial-card, .plan-card, .achievement-grid article, .about-layout > div, .contact-layout > *'
  );
  if (!prefersReducedMotion.matches && 'IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });
    revealTargets.forEach((element) => {
      element.classList.add('reveal-on-scroll');
      revealObserver.observe(element);
    });
  }

  const carousel = document.querySelector('[data-testimonial-carousel]');
  if (carousel) {
    const testimonials = [
      {
        quote: '“I came for the workouts. I stayed because it feels like my team. That changes everything.”',
        name: 'Sam R.',
        meta: 'MEMBER SINCE 2023 · CRICKET',
        avatar: 'https://images.pexels.com/photos/18084233/pexels-photo-18084233/free-photo-of-cricket-player-walking-on-field.jpeg?auto=compress&cs=tinysrgb&w=160',
        alt: 'Sam R., Rally Sports Club member',
      },
      {
        quote: '“Weekend badminton mornings gave me a routine I actually look forward to—the coaches know everyone by name.”',
        name: 'Ananya K.',
        meta: 'MEMBER SINCE 2024 · BADMINTON',
        avatar: 'https://images.pexels.com/photos/7351734/pexels-photo-7351734.jpeg?auto=compress&cs=tinysrgb&w=160',
        alt: 'Ananya K., Rally Sports Club member',
      },
      {
        quote: '“Starting Run Club as a complete beginner felt intimidating until day one. Now 5K Sundays are my favourite hour.”',
        name: 'Devika M.',
        meta: 'MEMBER SINCE 2022 · RUN CLUB & YOGA',
        avatar: 'https://images.pexels.com/photos/30945117/pexels-photo-30945117/free-photo-of-relaxed-woman-practicing-yoga-outdoors-in-bengaluru.jpeg?auto=compress&cs=tinysrgb&w=160',
        alt: 'Devika M., Rally Sports Club member',
      },
    ];
    const quoteEl = carousel.querySelector('[data-quote-text]');
    const avatarEl = carousel.querySelector('[data-quote-avatar]');
    const nameEl = carousel.querySelector('[data-quote-name]');
    const metaEl = carousel.querySelector('[data-quote-meta]');
    const indexEl = carousel.querySelector('[data-quote-index]');
    let currentIndex = 0;

    const renderQuote = (nextIndex) => {
      currentIndex = (nextIndex + testimonials.length) % testimonials.length;
      const item = testimonials[currentIndex];
      quoteEl.textContent = item.quote;
      avatarEl.src = item.avatar;
      avatarEl.alt = item.alt;
      nameEl.textContent = item.name;
      metaEl.textContent = item.meta;
      indexEl.innerHTML = `0${currentIndex + 1} <span>/ 0${testimonials.length}</span>`;
    };

    carousel.querySelector('[data-quote-prev]')?.addEventListener('click', () => renderQuote(currentIndex - 1));
    carousel.querySelector('[data-quote-next]')?.addEventListener('click', () => renderQuote(currentIndex + 1));
  }

  const eventRows = document.querySelectorAll('[data-event-id]');
  if (eventRows.length) {
    const storageKey = 'rally-event-rsvps';
    let saved = {};
    try {
      saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
    } catch {
      saved = {};
    }
    const feedback = document.querySelector('#event-rsvp-feedback');

    const syncRow = (row) => {
      const id = row.dataset.eventId;
      const isReserved = Boolean(saved[id]);
      const btn = row.querySelector('[data-rsvp-btn]');
      if (btn) {
        btn.classList.toggle('is-reserved', isReserved);
        btn.setAttribute('aria-pressed', String(isReserved));
        btn.textContent = isReserved ? 'Interest saved on this device' : 'Save interest on this device';
      }
    };

    eventRows.forEach((row) => {
      syncRow(row);
      row.querySelector('[data-rsvp-btn]')?.addEventListener('click', () => {
        const id = row.dataset.eventId;
        const title = row.querySelector('h3')?.textContent || 'Event';
        const nextState = !saved[id];
        saved[id] = nextState;
        try {
          localStorage.setItem(storageKey, JSON.stringify(saved));
        } catch {
          // Ignore storage quota errors in private browsing.
        }
        syncRow(row);
        if (feedback) {
          feedback.textContent = nextState
            ? `Interest in ${title} was saved in this browser only. This is not an event reservation.`
            : `Saved interest in ${title} was removed from this browser.`;
          feedback.classList.add('show');
        }
      });
    });
  }
})();
