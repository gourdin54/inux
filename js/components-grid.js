/* === Grille interactive Atomic Design (composants.html) === */
(() => {
  const tabs = document.getElementById('dsTabs');
  const search = document.getElementById('dsSearch');
  const sections = [...document.querySelectorAll('[data-section]')];
  let activeLevel = 'all';

  function applyFilters() {
    const q = search.value.trim().toLowerCase();
    sections.forEach(sec => {
      const levelMatch = activeLevel === 'all' || sec.dataset.section === activeLevel;
      const secCards = [...sec.querySelectorAll('.ds-card')];
      let visibleCount = 0;
      secCards.forEach(card => {
        const text = (card.textContent + ' ' + (card.dataset.keywords || '')).toLowerCase();
        const show = levelMatch && (!q || text.includes(q));
        card.hidden = !show;
        if (show) visibleCount++;
      });
      sec.hidden = visibleCount === 0;
    });
  }

  tabs.addEventListener('click', e => {
    const btn = e.target.closest('.ds-tab');
    if (!btn) return;
    activeLevel = btn.dataset.filter;
    tabs.querySelectorAll('.ds-tab').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    applyFilters();
  });
  search.addEventListener('input', applyFilters);

  /* Interactions live des composants */
  document.addEventListener('click', e => {
    const rchk = e.target.closest('.rchk');
    if (rchk) {
      const next = rchk.getAttribute('aria-pressed') !== 'true';
      rchk.setAttribute('aria-pressed', String(next));
      const row = rchk.closest('.rr');
      if (row) row.classList.toggle('done', next);
      return;
    }

    const chip = e.target.closest('.chip');
    if (chip) {
      chip.setAttribute('aria-pressed', String(chip.getAttribute('aria-pressed') !== 'true'));
      return;
    }

    const segBtn = e.target.closest('.seg button');
    if (segBtn) {
      segBtn.closest('.seg').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === segBtn)));
      return;
    }

    const tile = e.target.closest('.htile');
    if (tile) {
      tile.setAttribute('aria-pressed', String(tile.getAttribute('aria-pressed') !== 'true'));
    }
  });

  /* Pastille glissante du Dock */
  const dock = document.getElementById('dsDockDemo');
  const ind = document.getElementById('dsDockInd');
  function moveDockInd(btn) {
    if (!btn || !ind) return;
    ind.style.transform = `translateX(${btn.offsetLeft - 5}px)`;
  }
  dock.addEventListener('click', e => {
    const btn = e.target.closest('.ab-mid button');
    if (!btn) return;
    dock.querySelectorAll('.ab-mid button').forEach(b => b.removeAttribute('aria-current'));
    btn.setAttribute('aria-current', 'page');
    moveDockInd(btn);
  });
  moveDockInd(dock.querySelector('.ab-mid button[aria-current="page"]'));

  /* Curseur de volume */
  const volRange = document.getElementById('dsVolRange');
  const volCard = document.getElementById('dsVolCard');
  const volVal = document.getElementById('dsVolVal');
  if (volRange) {
    volRange.addEventListener('input', () => {
      volCard.style.setProperty('--p', volRange.value + '%');
      volVal.textContent = volRange.value + '%';
    });
  }

  /* Boutons Copier HTML / CSS */
  document.addEventListener('click', async e => {
    const copyBtn = e.target.closest('.ds-copy');
    if (!copyBtn) return;
    const card = copyBtn.closest('.ds-card');
    const stage = card.querySelector('.ds-stage');
    const code = stage ? stage.innerHTML.trim() : '';
    try {
      await navigator.clipboard.writeText(code);
      const old = copyBtn.textContent;
      copyBtn.textContent = 'Copié !';
      copyBtn.classList.add('copied');
      setTimeout(() => {
        copyBtn.textContent = old;
        copyBtn.classList.remove('copied');
      }, 1400);
    } catch {
      copyBtn.textContent = 'Sélectionne le code';
    }
  });
})();
