// portfolio-performance-v1
'use strict';
(() => {
  const settings = window.PORTFOLIO;
  const categories = {
    portraits: 'Portraits',
    studio: 'Studio Sessions',
    couples: 'Couple Sessions',
    birthdays: 'Birthdays',
    reportage: 'Reportage',
    street: 'Street Photography'
  };
  const supported = /\.(avif|webp|jpe?g|png|gif)$/i;

  document.querySelectorAll('[data-name]').forEach(el => { el.textContent = settings.name; });
  if (!document.body.classList.contains('client-page')) {
    document.title = `${settings.name} — Photography`;
  }
  document.querySelectorAll('[data-contact]').forEach(el => {
    if (settings.email) {
      el.href = `mailto:${settings.email}`;
      el.hidden = false;
    }
  });

  // No network requests for directory listings. All file paths are relative,
  // and work both with file:// and with HTTP(S).
  function listPhotos(key) {
    const directory = key === 'title' ? 'title_photos/' : `photos/${key}/`;
    const assets = window.PORTFOLIO_ASSETS?.[key] || {};
    const versioned = (path, version) =>
      version && /^https?:$/.test(location.protocol) ? `${path}?v=${version}` : path;
    return (settings[key] || [])
      .filter(name => typeof name === 'string' && !/[\\/]/.test(name) && supported.test(name))
      .map(name => {
        const asset = assets[name];
        const encoded = encodeURIComponent(name);
        const url = versioned(directory + encoded, asset?.version);
        return { name, url, originalName: asset?.originalName || name,
          width: asset?.width, height: asset?.height,
          previewWidth: asset?.previewWidth, previewHeight: asset?.previewHeight,
          previewUrl: asset ? versioned(directory + '_preview/' + encoded, asset.previewVersion) : url };
      });
  }

  function makeImage(photo, alt, lazy = true, preview = false) {
    const img = document.createElement('img');
    img.alt = alt;
    img.loading = lazy ? 'lazy' : 'eager';
    img.decoding = 'async';
    const width = preview ? photo.previewWidth : photo.width;
    const height = preview ? photo.previewHeight : photo.height;
    if (width && height) {
      img.width = width;
      img.height = height;
    }
    return img;
  }

  function loadHome() {
    const titlePhotos = listPhotos('title');
    if (titlePhotos.length) {
      const hero = document.querySelector('.hero');
      const photo = settings.heroMode === 'first'
        ? titlePhotos[0]
        : titlePhotos[Math.floor(Math.random() * titlePhotos.length)];
      const img = makeImage(photo, '', false);
      img.className = 'hero-image';
      img.fetchPriority = 'high';
      img.addEventListener('error', () => img.remove(), { once: true });
      img.src = photo.url;
      hero.prepend(img);
    }

    Object.keys(categories).forEach(slug => {
      const container = document.querySelector(`[data-cover="${slug}"]`);
      const photos = listPhotos(slug);
      const fixed = window.PORTFOLIO_COVERS?.[slug];
      const match = fixed ? photos.find(p => p.name === fixed || p.originalName === fixed) : null;
      const photo = match || photos[0];
      if (fixed && !match) console.warn(`Cover not in photos.js: ${slug}/${fixed}`);
      if (!photo) return;
      const img = makeImage(photo, '', true, true);
      img.addEventListener('load', () => container.classList.remove('card-empty'), { once: true });
      img.addEventListener('error', () => img.remove(), { once: true });
      img.src = photo.previewUrl;
      container.append(img);
    });
  }

  function loadGallery() {
    const slug = new URLSearchParams(location.search).get('category');
    const heading = document.querySelector('#gallery-title');
    const crumb = document.querySelector('#gallery-crumb');
    const count = document.querySelector('#photo-count');
    const status = document.querySelector('#gallery-status');
    const grid = document.querySelector('#photo-grid');

    if (!Object.prototype.hasOwnProperty.call(categories, slug)) {
      heading.textContent = 'Collection not found';
      status.textContent = 'Choose a collection from the portfolio.';
      return;
    }
    const title = categories[slug];
    heading.textContent = title;
    crumb.textContent = `Portfolio / ${title}`;
    document.title = `${title} — ${settings.name}`;
    const photos = listPhotos(slug);
    const updateCount = () => {
      const n = grid.childElementCount;
      count.textContent = `${n} ${n === 1 ? 'photograph' : 'photographs'}`;
      status.hidden = n !== 0;
      status.textContent = photos.length ? 'The photographs could not be loaded.' : 'Photographs will appear here.';
    };
    photos.forEach((photo, i) => {
      const link = document.createElement('a');
      link.className = 'photo';
      link.href = photo.url;
      link.dataset.photo = '';
      link.setAttribute('aria-label', `View photograph ${i + 1}`);
      const img = makeImage(photo, `${title} — photograph ${i + 1}`, i >= 3, true);
      img.addEventListener('error', () => {
        link.remove();
        updateCount();
      }, { once: true });
      img.src = photo.previewUrl;
      link.append(img);
      grid.append(link);
    });
    updateCount();
    initLightbox();
  }

  function initLightbox() {
    const dialog = document.querySelector('#lightbox');
    if (!dialog || typeof dialog.showModal !== 'function') return;
    const grid = document.querySelector('#photo-grid');
    const image = dialog.querySelector('#lightbox-image');
    const count = dialog.querySelector('.lightbox-count');
    const prev = dialog.querySelector('.lightbox-prev');
    const next = dialog.querySelector('.lightbox-next');
    const photos = () => Array.from(grid.querySelectorAll('[data-photo]'));
    let current = null;
    let opener = null;

    function show(index) {
      const items = photos();
      if (!items.length) { if (dialog.open) dialog.close(); return false; }
      const i = (index + items.length) % items.length;
      current = items[i];
      image.src = current.href;
      image.alt = current.querySelector('img').alt;
      count.textContent = `${i + 1} / ${items.length}`;
      prev.hidden = next.hidden = items.length <= 1;
      dialog.dispatchEvent(new CustomEvent('photochange', { detail: current }));
      return true;
    }
    function step(delta) {
      const i = photos().indexOf(current);
      show(i < 0 ? 0 : i + delta);
    }
    grid.addEventListener('click', event => {
      const link = event.target.closest('[data-photo]');
      if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      opener = link;
      if (show(photos().indexOf(link))) {
        dialog.showModal();
        document.body.classList.add('viewer-open');
      }
    });
    prev.addEventListener('click', () => step(-1));
    next.addEventListener('click', () => step(1));
    dialog.querySelector('.lightbox-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => {
      document.body.classList.remove('viewer-open');
      if (opener?.isConnected) opener.focus({ preventScroll: true });
      image.removeAttribute('src');
    });
    dialog.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft') { event.preventDefault(); step(-1); }
      if (event.key === 'ArrowRight') { event.preventDefault(); step(1); }
    });
    dialog.querySelector('figure').addEventListener('click', event => {
      if (event.target !== image) dialog.close();
    });
    let touchStart = null;
    image.addEventListener('touchstart', event => {
      touchStart = [event.changedTouches[0].clientX, event.changedTouches[0].clientY];
    }, { passive: true });
    image.addEventListener('touchend', event => {
      if (!touchStart) return;
      const dx = event.changedTouches[0].clientX - touchStart[0];
      const dy = event.changedTouches[0].clientY - touchStart[1];
      touchStart = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
    }, { passive: true });
  }

  if (document.body.classList.contains('home-page')) loadHome();
  else if (document.body.classList.contains('client-page')) initLightbox();
  else loadGallery();
})();
