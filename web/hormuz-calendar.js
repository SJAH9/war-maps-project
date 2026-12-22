/* Historical damage calendar. Calendar dates follow the reader's local day. */
(() => {
  'use strict';
  const root = document.querySelector('#hormuz-calendar');
  const dataNode = document.querySelector('#hormuz-calendar-data');
  const checkbox = document.querySelector('#hormuz-include-unconfirmed');
  if (!root || !dataNode || !checkbox) return;
  const data = JSON.parse(dataNode.textContent);
  const days = new Map(data.days.map(row => [row.date, row]));
  const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const monthName = new Intl.DateTimeFormat('en', {month: 'long', year: 'numeric', timeZone: 'UTC'});
  const dateName = new Intl.DateTimeFormat('en', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'});
  const make = (tag, cls, content) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (content !== undefined) node.textContent = content;
    return node;
  };
  const dateKey = date => date.toISOString().slice(0, 10);
  const addDays = (date, n) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + n));
  const monday = date => addDays(date, -((date.getUTCDay() + 6) % 7));
  function marker(symbol, value, label, kind, unconfirmed = false) {
    const badge = make('span', `hormuz-calendar-event ${kind}`, `${symbol} ${value}`);
    badge.title = `${label}: ${value}`;
    badge.setAttribute('aria-label', badge.title);
    if (unconfirmed) badge.dataset.evidence = 'unconfirmed';
    return badge;
  }
  function cell(date, today, inMonth = true) {
    const key = dateKey(date), row = days.get(key) || {};
    const box = make('div', 'hormuz-calendar-cell');
    if (!inMonth) { box.classList.add('outside-month'); box.setAttribute('aria-hidden', 'true'); return box; }
    box.dataset.date = key;
    if (key === today) box.classList.add('is-today');
    box.setAttribute('aria-label', dateName.format(date));
    const day = make('time', 'hormuz-calendar-date', date.getUTCDate());
    day.dateTime = key;
    if (key === today) day.setAttribute('aria-current', 'date');
    box.append(day);
    const events = make('div', 'hormuz-calendar-events');
    if (row.damaged) events.append(marker('●', row.damaged, 'Documented ships damaged (minimum)', 'damage'));
    else if (key > today || key > data.coverage_end || key < data.coverage_start) {
      events.append(marker('?', '', key > today ? 'Future date' : 'Ship damage coverage unavailable', 'unknown'));
    } else events.append(marker('–', '', 'No listed ship damage record', 'no-record'));
    if (row.sunk) events.append(marker('×', row.sunk, 'Confirmed sinking outcome (incident date)', 'sunk'));
    if (row.sunk_unconfirmed) events.append(marker('×', row.sunk_unconfirmed, 'Unconfirmed sinking outcome', 'claim', true));
    if (row.crew) events.append(marker('✦', row.crew, 'Crew fatalities recorded', 'crew'));
    if (row.missile_confirmed) events.append(marker('▲', row.missile_confirmed, 'Confirmed missile hits', 'missile'));
    if (row.missile_unconfirmed) events.append(marker('▲', row.missile_unconfirmed, 'Unconfirmed missile reports', 'claim', true));
    if (row.mine_confirmed) events.append(marker('◆', row.mine_confirmed, 'Verified mine hits', 'mine'));
    if (row.mine_claimed) events.append(marker('◇', row.mine_claimed, 'Unverified mine claim (statement date)', 'claim', true));
    if (row.immobilized) events.append(marker('■', row.immobilized, 'Immobilized with repairable damage', 'damage'));
    if (row.oil_barrels) events.append(marker('◉', row.oil_barrels, 'Oil barrels lost', 'damage'));
    if (row.containers) events.append(marker('▤', row.containers, 'Containers lost', 'damage'));
    if (row.land_strike) events.append(marker('▣', row.land_strike, 'Documented land strike incidents', 'land'));
    if (row.land_debris) events.append(marker('▧', row.land_debris, 'Documented land debris incidents', 'land'));
    if (row.land_unconfirmed) events.append(marker('▣', row.land_unconfirmed, 'Unresolved land reports', 'claim', true));
    box.append(events);
    return box;
  }
  function grid(title, dates, today, month = null) {
    const section = make('section', 'hormuz-calendar-panel');
    section.append(make('h3', '', title));
    const board = make('div', 'hormuz-calendar-grid');
    weekdays.forEach(name => board.append(make('div', 'hormuz-calendar-weekday', name)));
    dates.forEach(day => board.append(cell(day, today, month === null || day.getUTCMonth() === month)));
    section.append(board);
    return section;
  }
  let displayedDate;
  function render() {
    const now = new Date(), today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    const key = dateKey(today);
    if (displayedDate === key) return;
    displayedDate = key;
    const first = monday(today), last = addDays(first, 6);
    const weekDates = Array.from({length: 7}, (_, i) => addDays(first, i));
    const fmt = new Intl.DateTimeFormat('en', {day: 'numeric', month: 'short', timeZone: 'UTC'});
    const week = grid(`Current week · ${fmt.format(first)} – ${fmt.format(last)}`, weekDates, key);
    week.classList.add('hormuz-current-week');
    const observed = weekDates.map(dateKey).filter(day => day <= key && day >= data.coverage_start && day <= data.coverage_end);
    const total = observed.reduce((sum, day) => sum + (days.get(day)?.damaged || 0), 0);
    const summary = make('p', 'hormuz-week-summary');
    if (observed.length) {
      summary.append(make('strong', '', total), document.createTextNode(' ship damage records this week · through ' + fmt.format(new Date(observed[observed.length - 1] + 'T00:00:00Z'))));
    } else {
      summary.textContent = 'Current week is outside the available reporting period.';
    }
    week.firstElementChild.after(summary);
    const navigation = make('div', 'hormuz-month-nav');
    navigation.setAttribute('aria-label', 'Choose a calendar month');
    const months = make('div', 'hormuz-calendar-months');
    for (let offset = -2; offset <= 0; offset++) {
      const month = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + offset, 1));
      const end = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0));
      const start = monday(month), finish = addDays(monday(end), 6);
      const dates = [];
      for (let day = start; day <= finish; day = addDays(day, 1)) dates.push(day);
      const panel = grid(monthName.format(month), dates, key, month.getUTCMonth());
      panel.id = `hormuz-month-${dateKey(month)}`;
      const button = make('button', '', monthName.format(month));
      button.type = 'button';
      button.setAttribute('aria-controls', panel.id);
      button.setAttribute('aria-pressed', String(offset === 0));
      panel.classList.toggle('is-selected', offset === 0);
      button.addEventListener('click', () => {
        months.querySelectorAll('.hormuz-calendar-panel').forEach(item => item.classList.toggle('is-selected', item === panel));
        navigation.querySelectorAll('button').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      });
      navigation.append(button);
      months.append(panel);
    }
    root.replaceChildren(week, navigation, months);
  }
  function filter() {
    document.querySelector('.hormuz-main').classList.toggle('hide-unconfirmed', !checkbox.checked);
  }
  checkbox.addEventListener('change', filter);
  filter();
  render();
  // A dashboard left open across midnight advances to the new local day.
  setInterval(render, 60000);
})();
