'use strict';
(() => {
  const grid = document.getElementById('photo-grid');
  if (!grid || !document.body.classList.contains('client-page')) return;
  const boxes = Array.from(grid.querySelectorAll('input[data-select]'));
  const eventId = document.body.dataset.eventId;
  const title = document.getElementById('gallery-title').textContent;
  const key = `portfolio-retouch-v1:${eventId}`;
  const count = document.getElementById('selection-count');
  const status = document.getElementById('selection-status');
  const download = document.getElementById('download-selection');
  const copy = document.getElementById('copy-selection');
  const clear = document.getElementById('clear-selection');
  const email = document.getElementById('email-selection');
  const textarea = document.getElementById('selection-text');
  const viewer = document.getElementById('lightbox');
  const viewerCheck = document.getElementById('viewer-select');
  let current = null;
  let storageAvailable = true;
  try {
    const saved = new Set(JSON.parse(localStorage.getItem(key) || '[]'));
    boxes.forEach(box => { box.checked = saved.has(box.value); });
  } catch (_) { storageAvailable = false; }

  const selected = () => boxes.filter(box => box.checked).map(box => box.value);
  function selectionText() {
    const names = selected();
    return [`Event: ${title}`, `Gallery ID: ${eventId}`, `Selected: ${names.length}`, '', ...names, ''].join('\n');
  }
  function refresh() {
    status.textContent = '';
    const names = selected();
    count.textContent = `${names.length} selected`;
    [download, copy, clear, email].forEach(button => { button.disabled = names.length === 0; });
    boxes.forEach(box => box.closest('.client-photo').classList.toggle('is-selected', box.checked));
    if (current) viewerCheck.checked = current.checked;
    textarea.value = selectionText();
    if (storageAvailable) {
      try { localStorage.setItem(key, JSON.stringify(names)); }
      catch (_) { storageAvailable = false; }
    }
    if (!storageAvailable) status.textContent = 'This browser cannot save your selection after closing the page. Download it before leaving.';
  }
  function exportFile() {
    const url = URL.createObjectURL(new Blob([selectionText()], {type: 'text/plain;charset=utf-8'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${eventId}-retouch.txt`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    status.textContent = 'Your selection file is ready. Send it to your photographer.';
  }
  boxes.forEach(box => box.addEventListener('change', refresh));
  viewer.addEventListener('photochange', event => {
    current = event.detail.closest('.client-photo').querySelector('[data-select]');
    viewerCheck.checked = current.checked;
  });
  viewerCheck.addEventListener('change', () => {
    if (current) { current.checked = viewerCheck.checked; refresh(); }
  });
  clear.addEventListener('click', () => { boxes.forEach(box => { box.checked = false; }); refresh(); });
  download.addEventListener('click', exportFile);
  copy.addEventListener('click', async () => {
    try {
      if (!navigator.clipboard) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(selectionText());
      status.textContent = 'Selection copied. Paste it into a message to your photographer.';
    } catch (_) {
      textarea.hidden = false;
      textarea.focus();
      textarea.select();
      status.textContent = 'Copy the highlighted list, or download the selection file.';
    }
  });
  const recipient = window.PORTFOLIO?.email;
  if (recipient && /^[^\s@?&#]+@[^\s@?&#]+$/.test(recipient)) {
    email.hidden = false;
    email.addEventListener('click', () => {
      const subject = encodeURIComponent(`Retouch selection: ${title}`);
      const base = `mailto:${recipient}?subject=${subject}&body=`;
      const full = base + encodeURIComponent(selectionText());
      if (full.length <= 1800) {
        location.href = full;
        status.textContent = 'Review and send the message in your email app.';
      } else {
        exportFile();
        location.href = base + encodeURIComponent(`Please find my retouch selection for ${title} in the attached text file.`);
        status.textContent = 'Attach the downloaded selection file to your email before sending.';
      }
    });
  }
  refresh();
})();
