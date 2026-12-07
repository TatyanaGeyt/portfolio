'use strict';
(() => {
  // Extra guard: never restrict access to a client's purchased photographs.
  if (document.body.classList.contains('client-page')) return;

  const selector = 'img, .photo, .card-image, .portfolio-card, .hero, .lightbox-figure';
  const isPhoto = target => target instanceof Element && Boolean(target.closest(selector));

  for (const type of ['contextmenu', 'dragstart']) {
    document.addEventListener(type, event => {
      if (isPhoto(event.target)) event.preventDefault();
    }, true);
  }
  // Keep the normal click/lightbox and keyboard controls working.
  document.addEventListener('auxclick', event => {
    if (event.target instanceof Element && event.target.closest('.photo')) event.preventDefault();
  }, true);
  document.addEventListener('click', event => {
    if (event.target instanceof Element && event.target.closest('.photo') &&
        (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) {
      event.preventDefault();
    }
  }, true);

  const style = document.createElement('style');
  style.textContent = `
    body:not(.client-page) img,
    body:not(.client-page) .photo,
    body:not(.client-page) .card-image,
    body:not(.client-page) .portfolio-card,
    body:not(.client-page) .lightbox-figure {
      -webkit-touch-callout: none;
      -webkit-user-drag: none;
      -webkit-user-select: none;
      user-select: none;
    }
  `;
  document.head.append(style);
})();
