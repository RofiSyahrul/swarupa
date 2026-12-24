/*
 * The behavior of the mockups. It is a classic script without the library, because a browser does not
 * load modules from the disk.
 */
(() => {
  const root = document.documentElement;
  const find = (selector) => document.querySelector(selector);

  function saveTheme(theme) {
    try {
      localStorage.setItem('theme', theme);
    } catch {
      // The browser can block the storage. The mode then lasts until the page closes.
    }
  }

  find('.icon-button').addEventListener('click', () => {
    const isDark = root.dataset.theme
      ? root.dataset.theme === 'dark'
      : matchMedia('(prefers-color-scheme: dark)').matches;
    root.dataset.theme = isDark ? 'light' : 'dark';
    saveTheme(root.dataset.theme);
  });

  const menu = find('.menu-button');
  menu.addEventListener('click', () => {
    const open = document.body.classList.toggle('menu-open');
    menu.setAttribute('aria-expanded', String(open));
  });

  /** Show the rows with the text of the input. Returns how many. */
  function filterRows(rows, input) {
    const text = input.value.trim().toLowerCase();
    for (const row of rows) row.hidden = !row.dataset.name.toLowerCase().includes(text);
    return rows.filter((row) => !row.hidden).length;
  }

  const cities = find('.city-filter');
  if (cities) {
    const input = cities.querySelector('input');
    const rows = [...cities.querySelectorAll('li')];
    const scriptSwitch = find('.switch');
    const isOn = () => scriptSwitch.getAttribute('aria-checked') === 'true';

    input.addEventListener('input', () => {
      if (isOn()) filterRows(rows, input);
    });
    cities.querySelector('form').addEventListener('submit', (event) => {
      event.preventDefault();
      filterRows(rows, input);
    });
    scriptSwitch.addEventListener('click', () => {
      const on = !isOn();
      scriptSwitch.setAttribute('aria-checked', String(on));
      find('.panel').classList.toggle('script-off', !on);
      find('.script-state').textContent = on ? 'the behavior' : 'not loaded';
      find('.switch-text').textContent = on
        ? 'On. The list follows each key.'
        : 'Off. The button sends the form to the server.';
    });
  }

  const planets = find('.planets');
  if (planets) {
    const input = planets.querySelector('input');
    const body = planets.querySelector('tbody');
    const rows = [...body.rows];
    const showCount = () => {
      const count = filterRows(rows, input);
      planets.querySelector('.count').textContent = count === 1 ? '1 planet' : `${count} planets`;
      planets.querySelector('.no-rows').hidden = count > 0;
    };

    input.addEventListener('input', showCount);
    planets.querySelector('form').addEventListener('submit', (event) => {
      event.preventDefault();
      showCount();
    });
    for (const button of planets.querySelectorAll('.sort-button')) {
      button.addEventListener('click', () => {
        const header = button.closest('th');
        const direction = header.getAttribute('aria-sort') === 'ascending' ? -1 : 1;
        planets.querySelector('[aria-sort]')?.removeAttribute('aria-sort');
        header.setAttribute('aria-sort', direction === 1 ? 'ascending' : 'descending');
        const textOf = (row) => row.cells[header.cellIndex].textContent.replaceAll(',', '');
        rows.sort(
          (a, b) => direction * textOf(a).localeCompare(textOf(b), 'en', { numeric: true }),
        );
        body.append(...rows);
      });
    }
  }

  for (const list of document.querySelectorAll('[role=tablist]')) {
    const tabs = [...list.querySelectorAll('[role=tab]')];
    const select = (selected) => {
      for (const tab of tabs) {
        tab.setAttribute('aria-selected', String(tab === selected));
        tab.tabIndex = tab === selected ? 0 : -1;
        document.getElementById(tab.getAttribute('aria-controls')).hidden = tab !== selected;
      }
    };
    list.addEventListener('click', (event) => {
      const tab = event.target.closest('[role=tab]');
      if (tab) select(tab);
    });
    list.addEventListener('keydown', (event) => {
      const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (!step) return;
      const next = tabs.at((tabs.indexOf(event.target) + step) % tabs.length);
      select(next);
      next.focus();
    });
  }

  find('save-button')?.addEventListener('click', (event) => {
    event.currentTarget.classList.add('saved');
  });

  const name = find('name-field');
  name?.addEventListener('input', () => {
    name.querySelector('output').textContent = name.querySelector('input').value;
  });
})();
