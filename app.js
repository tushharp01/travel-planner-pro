(() => {
  'use strict';

  const KEY = 'travelPlannerPro.v1';
  const CATEGORIES = ['Transport', 'Stay', 'Food', 'Activity', 'Shopping', 'Other'];
  const STARTER = ['Passport / ID', 'Tickets & bookings', 'Wallet & cards', 'Phone & charger',
    'Power adapter', 'Medicines', 'Toiletries', 'Clothes', 'Comfortable shoes', 'Sunglasses', 'Water bottle'];

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const uid = () => Math.random().toString(36).slice(2, 10);
  const esc = s => String(s ?? '').replace(/[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- State ---------- */
  let state = load();
  let editing = false;

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && Array.isArray(s.trips)) return s;
    } catch (e) { /* ignore corrupt data */ }
    return { trips: [], current: null };
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage blocked */ }
  }
  const trip = () => state.trips.find(t => t.id === state.current) || null;

  /* ---------- Helpers ---------- */
  const money = (n, cur) => {
    try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: cur || 'USD' }).format(n || 0); }
    catch (e) { return `${cur || ''} ${(n || 0).toFixed(2)}`; }
  };
  const parse = d => new Date(d + 'T00:00:00');
  const fmtDate = d => parse(d).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  const todayStr = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const dayCount = t => Math.round((parse(t.end) - parse(t.start)) / 864e5) + 1;
  const dayNumber = (t, d) => Math.round((parse(d) - parse(t.start)) / 864e5) + 1;

  function countdown(t) {
    const now = parse(todayStr());
    const s = parse(t.start), e = parse(t.end);
    if (now < s) return `${Math.round((s - now) / 864e5)} days to go`;
    if (now > e) return 'Trip completed';
    return `Day ${Math.round((now - s) / 864e5) + 1} of ${dayCount(t)} — happening now`;
  }

  /* ---------- Render ---------- */
  function render() {
    const t = trip();
    const sel = $('#tripSelect');
    sel.innerHTML = state.trips.map(x =>
      `<option value="${x.id}" ${x.id === state.current ? 'selected' : ''}>${esc(x.name)}</option>`).join('');
    sel.hidden = !state.trips.length;
    $('#empty').hidden = !!t;
    $('#trip').hidden = !t;
    if (!t) return;

    $('#summary').innerHTML = `
      <h2>${esc(t.name)}</h2>
      <div>
        ${t.destination ? `<span class="pill">📍 ${esc(t.destination)}</span>` : ''}
        <span class="pill">📅 ${fmtDate(t.start)} → ${fmtDate(t.end)}</span>
        <span class="pill">${dayCount(t)} days</span>
        <span class="pill">⏳ ${esc(countdown(t))}</span>
      </div>`;

    $$('select[name=category]').forEach(s => {
      if (!s.options.length) s.innerHTML = CATEGORIES.map(c => `<option>${c}</option>`).join('');
    });
    const df = $('#itemForm [name=date]');
    df.min = t.start; df.max = t.end;
    if (!df.value) df.value = t.start;

    renderItinerary(t);
    renderBudget(t);
    renderPacking(t);
    const notes = $('#notes');
    if (document.activeElement !== notes) notes.value = t.notes || '';
  }

  function renderItinerary(t) {
    const groups = {};
    t.items.forEach(i => (groups[i.date] ||= []).push(i));
    const dates = Object.keys(groups).sort();
    if (!dates.length) {
      $('#itineraryList').innerHTML = '<p class="muted">No activities yet. Add your first one above.</p>';
      return;
    }
    $('#itineraryList').innerHTML = dates.map(d => {
      const items = groups[d].sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));
      const total = items.reduce((s, i) => s + (i.cost || 0), 0);
      const inRange = d >= t.start && d <= t.end;
      return `<div class="day card">
        <h3>${inRange ? `Day ${dayNumber(t, d)} · ` : ''}${fmtDate(d)}
          <span class="tag">${total ? '· planned ' + money(total, t.currency) : ''}</span></h3>
        ${items.map(i => `
          <div class="item">
            <div class="time">${esc(i.time || '—')}</div>
            <div class="main">
              <div>${esc(i.title)}</div>
              <div class="sub">${esc(i.category)}${i.place ? ' · 📍 ' + esc(i.place) : ''}</div>
            </div>
            ${i.cost ? `<div class="cost">${money(i.cost, t.currency)}</div>` : ''}
            <button class="icon" data-del-item="${i.id}" aria-label="Delete activity">✕</button>
          </div>`).join('')}
      </div>`;
    }).join('');
  }

  function renderBudget(t) {
    const spent = t.expenses.reduce((s, e) => s + e.amount, 0);
    const planned = t.items.reduce((s, i) => s + (i.cost || 0), 0);
    const budget = t.budget || 0;
    const remaining = budget - spent;
    const pct = budget ? Math.min(100, (spent / budget) * 100) : 0;

    const byCat = {};
    t.expenses.forEach(e => byCat[e.category] = (byCat[e.category] || 0) + e.amount);

    $('#budgetSummary').innerHTML = `
      <div class="stats">
        <div class="stat"><span class="muted">Budget</span><b>${money(budget, t.currency)}</b></div>
        <div class="stat"><span class="muted">Spent</span><b>${money(spent, t.currency)}</b></div>
        <div class="stat"><span class="muted">Remaining</span><b class="${remaining < 0 ? 'neg' : ''}">${money(remaining, t.currency)}</b></div>
        <div class="stat"><span class="muted">Planned activities</span><b>${money(planned, t.currency)}</b></div>
      </div>
      <div class="bar ${spent > budget && budget ? 'over' : ''}"><div style="width:${pct}%"></div></div>
      ${Object.entries(byCat).sort((a, b) => b[1] - a[1]).map(([c, v]) =>
        `<div class="cat-row"><span>${esc(c)}</span><span>${money(v, t.currency)}</span></div>`).join('')}`;

    const list = [...t.expenses].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    $('#expenseList').innerHTML = list.length ? list.map(e => `
      <div class="item">
        <div class="main"><div>${esc(e.title)}</div>
          <div class="sub">${esc(e.category)}${e.date ? ' · ' + fmtDate(e.date) : ''}</div></div>
        <div class="cost">${money(e.amount, t.currency)}</div>
        <button class="icon" data-del-exp="${e.id}" aria-label="Delete expense">✕</button>
      </div>`).join('') : '<span class="muted">No expenses yet.</span>';
  }

  function renderPacking(t) {
    const done = t.packing.filter(p => p.done).length;
    const pct = t.packing.length ? (done / t.packing.length) * 100 : 0;
    $('#packProgress').innerHTML = t.packing.length
      ? `<div class="muted">${done} of ${t.packing.length} packed</div><div class="bar"><div style="width:${pct}%"></div></div>` : '';
    $('#packList').innerHTML = t.packing.length ? t.packing.map(p => `
      <li class="${p.done ? 'done' : ''}">
        <input type="checkbox" data-pack="${p.id}" ${p.done ? 'checked' : ''} aria-label="Packed">
        <span>${esc(p.text)}</span>
        <button class="icon" data-del-pack="${p.id}" aria-label="Delete item">✕</button>
      </li>`).join('') : '<li class="muted">Your packing list is empty.</li>';
  }

  /* ---------- Trip dialog ---------- */
  const dlg = $('#tripDialog'), tf = $('#tripForm');

  function openTrip(edit) {
    editing = edit;
    tf.reset();
    $('#dlgTitle').textContent = edit ? 'Edit trip' : 'New trip';
    const t = trip();
    if (edit && t) {
      tf.name.value = t.name; tf.destination.value = t.destination || '';
      tf.start.value = t.start; tf.end.value = t.end;
      tf.currency.value = t.currency; tf.budget.value = t.budget || '';
    }
    dlg.showModal();
  }

  tf.addEventListener('submit', e => {
    e.preventDefault();
    const f = tf;
    if (f.end.value < f.start.value) { alert('End date must be on or after the start date.'); return; }
    const data = {
      name: f.name.value.trim(), destination: f.destination.value.trim(),
      start: f.start.value, end: f.end.value, currency: f.currency.value,
      budget: parseFloat(f.budget.value) || 0
    };
    if (editing && trip()) Object.assign(trip(), data);
    else {
      const t = { id: uid(), ...data, items: [], expenses: [], packing: [], notes: '' };
      state.trips.push(t); state.current = t.id;
    }
    save(); dlg.close(); $('#itemForm [name=date]').value = ''; render();
  });
  $('#cancelTrip').onclick = () => dlg.close();

  /* ---------- Events ---------- */
  $('#newTrip').onclick = () => openTrip(false);
  $('#emptyNew').onclick = () => openTrip(false);
  $('#editTrip').onclick = () => openTrip(true);
  $('#tripSelect').onchange = e => { state.current = e.target.value; save(); $('#itemForm [name=date]').value = ''; render(); };
  $('#deleteTrip').onclick = () => {
    const t = trip();
    if (!t || !confirm(`Delete "${t.name}"? This cannot be undone.`)) return;
    state.trips = state.trips.filter(x => x.id !== t.id);
    state.current = state.trips[0]?.id || null;
    save(); render();
  };

  $$('.tabs button').forEach(b => b.onclick = () => {
    $$('.tabs button').forEach(x => x.classList.toggle('active', x === b));
    $$('.panel').forEach(p => p.hidden = p.id !== 'tab-' + b.dataset.tab);
  });

  $('#itemForm').addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target, t = trip();
    t.items.push({
      id: uid(), date: f.date.value, time: f.time.value, title: f.title.value.trim(),
      place: f.place.value.trim(), category: f.category.value, cost: parseFloat(f.cost.value) || 0
    });
    save();
    const keep = f.date.value; f.reset(); f.date.value = keep; render();
  });

  $('#expenseForm').addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target, t = trip();
    t.expenses.push({
      id: uid(), title: f.title.value.trim(), category: f.category.value,
      amount: parseFloat(f.amount.value) || 0, date: f.date.value
    });
    save(); f.reset(); render();
  });

  $('#packForm').addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target;
    trip().packing.push({ id: uid(), text: f.text.value.trim(), done: false });
    save(); f.reset(); render();
  });
  $('#starterList').onclick = () => {
    const t = trip(), have = new Set(t.packing.map(p => p.text.toLowerCase()));
    STARTER.filter(s => !have.has(s.toLowerCase()))
      .forEach(s => t.packing.push({ id: uid(), text: s, done: false }));
    save(); render();
  };

  $('#notes').addEventListener('input', e => { trip().notes = e.target.value; save(); });

  document.addEventListener('click', e => {
    const t = trip(); if (!t) return;
    const d = e.target.dataset;
    if (d.delItem) t.items = t.items.filter(i => i.id !== d.delItem);
    else if (d.delExp) t.expenses = t.expenses.filter(i => i.id !== d.delExp);
    else if (d.delPack) t.packing = t.packing.filter(i => i.id !== d.delPack);
    else return;
    save(); render();
  });
  document.addEventListener('change', e => {
    const id = e.target.dataset.pack; if (!id) return;
    const p = trip().packing.find(x => x.id === id);
    if (p) { p.done = e.target.checked; save(); render(); }
  });

  /* ---------- Export / Import / Print ---------- */
  $('#exportBtn').onclick = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `travel-planner-pro-${todayStr()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $('#importFile').onchange = async e => {
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!data || !Array.isArray(data.trips)) throw new Error('Invalid file');
      if (!confirm('Importing replaces all current data. Continue?')) return;
      data.trips.forEach(t => {
        t.items ||= []; t.expenses ||= []; t.packing ||= []; t.notes ||= '';
      });
      state = { trips: data.trips, current: data.current || data.trips[0]?.id || null };
      save(); render();
    } catch (err) { alert('Could not import that file: ' + err.message); }
  };
  $('#printBtn').onclick = () => window.print();

  render();
})();
