const bar = document.querySelector('[data-area-nav]');
if (bar) {
  const nav = bar.querySelector('nav');
  const links = [...nav.querySelectorAll('a[href^="#"]')];
  const sections = links.map((link) => document.getElementById(link.hash.slice(1)));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const behavior = () => (reduceMotion.matches ? 'auto' : 'smooth');
  let current = null;
  let pending = false;
  // After a chip is tapped, keep it selected until the user scrolls again, rather
  // than flickering through every section the smooth scroll passes.
  let clicked = false;

  function updateFades() {
    const max = nav.scrollWidth - nav.clientWidth;
    bar.classList.toggle('fade-start', nav.scrollLeft > 1);
    bar.classList.toggle('fade-end', nav.scrollLeft < max - 1);
  }

  function setCurrent(link) {
    if (link === current) return;
    if (current) current.removeAttribute('aria-current');
    current = link;
    link.setAttribute('aria-current', 'location');
    if (nav.scrollWidth <= nav.clientWidth) return;
    const navBox = nav.getBoundingClientRect();
    const box = link.getBoundingClientRect();
    nav.scrollTo({
      left: nav.scrollLeft + box.left - navBox.left - (navBox.width - box.width) / 2,
      behavior: behavior()
    });
  }

  function update() {
    pending = false;
    bar.classList.toggle('is-stuck', window.scrollY > 0 && bar.getBoundingClientRect().top <= 0.5);
    if (clicked) return;
    const line = bar.getBoundingClientRect().bottom + 24;
    let index = 0;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= line) index = i;
    });
    // Short final sections may never reach the line, so the page bottom selects the last one.
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
      index = sections.length - 1;
    }
    setCurrent(links[index]);
  }

  function schedule() {
    if (!pending) {
      pending = true;
      requestAnimationFrame(update);
    }
  }

  function release() {
    clicked = false;
  }

  nav.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    const section = link && document.getElementById(link.hash.slice(1));
    if (!section) return;
    event.preventDefault();
    history.pushState(null, '', link.hash);
    setCurrent(link);
    clicked = true;
    section.scrollIntoView({ behavior: behavior() });
    const heading = section.querySelector('h2');
    heading.setAttribute('tabindex', '-1');
    heading.focus({ preventScroll: true });
  });

  ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach((type) => {
    window.addEventListener(type, release, { passive: true });
  });
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', () => {
    updateFades();
    schedule();
  });
  nav.addEventListener('scroll', updateFades, { passive: true });
  updateFades();
  update();
}
