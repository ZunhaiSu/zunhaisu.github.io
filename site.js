(() => {
  const languageOptions = document.querySelectorAll('.language-option');
  const languageMenu = document.querySelector('.language-menu');
  const search = document.getElementById('paper-search');
  const newsFilters = document.querySelector('.news-filters');
  const root = document.documentElement;
  const chinese = root.lang.startsWith('zh');
  const theme = document.querySelector('.theme-toggle');
  const params = new URLSearchParams(location.search);
  let paperType = 'all';

  for (const trigger of document.querySelectorAll('[data-contact-dialog]')) {
    const dialog = document.getElementById(trigger.dataset.contactDialog);
    if (typeof dialog?.showModal !== 'function') continue;
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-controls', dialog.id);
    trigger.addEventListener('click', event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || dialog.open) return;
      event.preventDefault();
      dialog.showModal();
    });
  }
  for (const dialog of document.querySelectorAll('.contact-dialog')) {
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
  }

  if (languageMenu) {
    document.addEventListener('pointerdown', event => {
      if (!languageMenu.contains(event.target)) languageMenu.open = false;
    });
    languageMenu.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !languageMenu.open) return;
      languageMenu.open = false;
      languageMenu.querySelector('summary').focus();
    });
  }

  function syncTheme() {
    const dark = root.dataset.theme === 'dark';
    const label = dark ? theme.dataset.dayLabel : theme.dataset.nightLabel;
    theme.setAttribute('aria-label', label);
    theme.title = label;
    theme.querySelector('span').textContent = dark ? '☀️' : '🌙';
    if (location.protocol === 'file:') {
      document.querySelectorAll('a[href$=".html"], a[href*=".html?"], a[href*=".html#"]').forEach(link => {
        const url = new URL(link.href);
        if (url.protocol !== 'file:') return;
        url.searchParams.set('theme', root.dataset.theme);
        link.href = url.href;
      });
    }
    window.dispatchEvent(new Event('zunhai-theme-change'));
  }

  if (theme) {
    theme.hidden = false;
    theme.addEventListener('click', () => {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('zunhai-theme', root.dataset.theme); } catch {}
      syncTheme();
    });
    syncTheme();
  }
  function updateLanguageLinks() {
    const selectedNewsType = newsFilters?.querySelector('[aria-pressed="true"]')?.dataset.newsCategory;
    const selectedType = search ? paperType : selectedNewsType;
    for (const option of languageOptions) {
      const alternate = new URL(option.href);
      alternate.hash = location.hash;
      if (search && search.value.trim()) alternate.searchParams.set('q', search.value.trim());
      else alternate.searchParams.delete('q');
      if (selectedType && selectedType !== 'all') alternate.searchParams.set('type', selectedType);
      else alternate.searchParams.delete('type');
      option.href = alternate.href;
    }
  }
  window.addEventListener('hashchange', updateLanguageLinks);
  if (newsFilters) {
    const controls = [...newsFilters.querySelectorAll('.news-filter')];
    const entries = document.querySelectorAll('#news-list > li');
    const status = document.getElementById('news-filter-status');

    function filterNews(category) {
      let visible = 0;
      for (const entry of entries) {
        entry.hidden = category !== 'all' && entry.dataset.newsCategory !== category;
        if (!entry.hidden) visible++;
      }
      for (const control of controls) {
        control.setAttribute('aria-pressed', String(control.dataset.newsCategory === category));
      }
      if (chinese) status.textContent = `${root.lang === 'zh-HK' ? '顯示' : '显示'} ${visible} ${root.lang === 'zh-HK' ? '則動態' : '条动态'}`;
      else status.textContent = `${visible} ${visible === 1 ? 'update' : 'updates'} shown`;
      updateLanguageLinks();
    }

    const requested = params.get('type');
    const initial = controls.some(control => control.dataset.newsCategory === requested) ? requested : 'all';
    for (const control of controls) {
      control.addEventListener('click', () => filterNews(control.dataset.newsCategory));
    }
    filterNews(initial);
    newsFilters.hidden = false;
  } else {
    updateLanguageLinks();
  }
  const paperControls = [...document.querySelectorAll('[data-paper-filter]')];
  if (!search || !paperControls.length) return;
  const groups = [...document.querySelectorAll('.pub-group')];
  const rows = [...document.querySelectorAll('.pub-row')];
  const count = document.getElementById('paper-count');
  const empty = document.getElementById('paper-empty');
  const acceptedFilters = document.querySelector('.paper-subfilters');
  const acceptedTypes = new Set([...acceptedFilters.querySelectorAll('[data-paper-filter]')].map(button => button.dataset.paperFilter));
  search.value = params.get('q') || '';
  const initialType = params.get('type');

  function applySearch() {
    const tokens = search.value.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
    const works = new Set();
    for (const row of rows) {
      const haystack = row.dataset.paper.toLocaleLowerCase();
      const kindMatches = ['all', row.dataset.kind, row.dataset.category].includes(paperType);
      row.hidden = !kindMatches || !tokens.every(token => haystack.includes(token));
      if (!row.hidden) works.add(row.dataset.work);
    }
    for (const group of groups) {
      group.hidden = !group.querySelector('.pub-row:not([hidden])');
    }
    const visible = works.size;
    const englishCount = `${visible} ${visible === 1 ? 'work' : 'works'}`;
    const chineseCount = `${visible} ${root.lang === 'zh-HK' ? '項成果' : '项成果'}`;
    count.textContent = chinese ? chineseCount : englishCount;
    empty.hidden = visible > 0;
    updateLanguageLinks();
  }

  function selectPaperType(type) {
    paperType = type;
    const hasVenueType = acceptedTypes.has(type);
    acceptedFilters.hidden = type !== 'published' && !hasVenueType;
    for (const button of paperControls) {
      const filter = button.dataset.paperFilter;
      button.setAttribute('aria-pressed', String(filter === type || (filter === 'published' && hasVenueType)));
    }
    applySearch();
  }

  for (const button of paperControls) {
    button.disabled = false;
    button.addEventListener('click', () => selectPaperType(button.dataset.paperFilter));
  }
  search.addEventListener('input', applySearch);
  selectPaperType(paperControls.some(button => button.dataset.paperFilter === initialType) ? initialType : 'all');
  search.closest('.paper-tools').hidden = false;
})();
