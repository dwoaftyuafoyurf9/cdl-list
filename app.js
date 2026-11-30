// Crystalled Demon List - static site. Edit leaderboard.json, levels.json, completions.json.
const state = { view: 'list', levels: [], completions: [], leaderboard: [],
  selected: 0, showRecords: false, tab: 'verification', rankTab: 'players', search: '', openRec: null };
const $app = document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

function ytId(url) {
  if (!url) return null;
  const m = String(url).match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
  return m ? m[1] : null;
}
function videoEmbed(url) {
  const id = ytId(url);
  if (!id) return `<div class="video"><div class="novideo">No video available</div></div>`;
  return `<div class="video"><iframe src="https://www.youtube.com/embed/${id}" allowfullscreen loading="lazy"></iframe></div>`;
}
const initials = n => String(n).split(/\s+/).map(w => w[0]).join('').slice(0, 3).toUpperCase();
const rankClass = i => i < 3 ? ` r${i + 1}` : '';

/* ---------- data loading ---------- */
async function load() {
  try {
    const [l, c, p] = await Promise.all(['levels', 'completions', 'leaderboard'].map(f =>
      fetch(f + '.json', { cache: 'no-store' }).then(r => { if (!r.ok) throw 0; return r.json(); })));
    setData({ levels: l, completions: c, leaderboard: p });
  } catch (e) {
    document.getElementById('loadBanner').classList.remove('hidden');
    render();
  }
}
function setData(d) {
  state.levels = d.levels || state.levels;
  state.completions = d.completions || state.completions;
  state.leaderboard = d.leaderboard || state.leaderboard;
  document.getElementById('loadBanner').classList.add('hidden');
  render();
}
document.getElementById('filePicker').addEventListener('change', async e => {
  const out = {};
  for (const f of e.target.files) {
    const name = f.name.replace('.json', '');
    try { out[name] = JSON.parse(await f.text()); } catch { alert(f.name + ' is not valid JSON'); }
  }
  setData(out);
});

/* ---------- views ---------- */
function viewList() {
  const q = state.search.toLowerCase();
  const filtered = state.levels.map((l, i) => ({ ...l, rank: i }))
    .filter(l => !q || l.name.toLowerCase().includes(q) || (l.creator || '').toLowerCase().includes(q));
  const lvl = state.levels[state.selected];

  if (!state.showRecords) {
    return `
    <div class="row-head"><div class="seg"><button class="active">Levels</button></div></div>
    <div class="search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
      <input id="search" placeholder="Search levels..." value="${esc(state.search)}"></div>
    <div class="layout two">
      <div class="list">${filtered.length ? filtered.map(l => `
        <div class="item ${l.rank === state.selected ? 'selected' : ''}" data-level="${l.rank}">
          <div class="icon">CDL</div>
          <div><div class="name"><span class="rank">#${l.rank + 1}</span> ${esc(l.name)}</div>
          <div class="sub">by ${esc(l.creator)}</div></div>
        </div>`).join('') : '<div class="empty">No levels found</div>'}</div>
      <div>${lvl ? levelDetail(lvl) : '<div class="empty">No levels yet. Add some to levels.json</div>'}</div>
    </div>`;
  }
  return `
    <div class="row-head"><h2>Crystalled Demon List</h2>
      <button class="btn primary" id="toggleRecords">🏆 Hide Records</button></div>
    <div class="layout two">
      <div class="list">${state.levels.map((l, i) => `
        <div class="item ${i === state.selected ? 'selected' : ''}" data-level="${i}">
          <span class="rank">#${i + 1}</span><div class="name">${esc(l.name)}</div></div>`).join('')}</div>
      <div>${lvl ? recordsPanel(lvl) : ''}</div>
    </div>`;
}

function levelDetail(l) {
  const i = state.levels.indexOf(l);
  const recs = completionsFor(l).length;
  const showcase = l.showcaseVideo;
  const tab = state.tab === 'showcase' && showcase ? 'showcase' : 'verification';
  return `
  <div class="card">
    <div class="detail-head"><div class="icon">CDL</div>
      <div><h2><span>#${i + 1}</span>${esc(l.name)} (${esc(l.creator)})</h2>
      <div class="meta">Creator:<b>${esc(l.creator)}</b><br>Verifier:<b>${esc(l.verifier || l.creator)}</b><br>Publisher:<b>${esc(l.publisher || l.creator)}</b></div></div>
    </div>
  </div>
  <div class="card">
    <div class="tabs"><button data-tab="verification" class="${tab === 'verification' ? 'active' : ''}">Verification</button>
      <button data-tab="showcase" class="${tab === 'showcase' ? 'active' : ''}">Showcase</button></div>
    ${videoEmbed(tab === 'showcase' ? showcase : l.verificationVideo)}
    <div class="stats">
      <div class="stat"><small>POINTS</small><strong class="pts">${Number(l.points || 0).toFixed(2)}</strong></div>
      <div class="stat"><small>LEVEL ID</small><strong>${esc(l.levelId || 'N/A')}</strong></div>
      <div class="stat full"><small>LDM ID</small><strong>${esc(l.ldmId || 'N/A')}</strong></div>
    </div>
  </div>
  <div style="margin-top:14px"><button class="btn" id="toggleRecords">🏆 Records (${recs})</button></div>`;
}

function completionsFor(l) {
  return state.completions.filter(c => c.level.toLowerCase() === l.name.toLowerCase());
}
function recordsPanel(l) {
  const recs = completionsFor(l).sort((a, b) => (b.percent ?? 100) - (a.percent ?? 100));
  return `<div class="card records-panel">
    <h3><span>🏆 Records</span><span>(${recs.length})</span></h3>
    ${recs.length ? recs.map((r, i) => {
      const key = l.name + '|' + i;
      return `<div class="rec"><div class="rec-row"><span class="rank">#${i + 1}</span>
        <span class="nm">${esc(r.player)}</span><span class="pct">${r.percent ?? 100}%</span>
        <button class="watch" data-rec="${esc(key)}">Watch ↗</button></div>
        ${state.openRec === key ? videoEmbed(r.video) : ''}</div>`;
    }).join('') : '<div class="empty">No completions yet</div>'}
  </div>`;
}

function viewRankings() {
  let rows;
  if (state.rankTab === 'players') {
    rows = state.leaderboard.map(p => ({ name: p.player, pts: Number(p.points) || 0 }));
  } else {
    const m = {};
    state.levels.forEach(l => { m[l.creator] = (m[l.creator] || 0) + (Number(l.points) || 0); });
    rows = Object.entries(m).map(([name, pts]) => ({ name, pts }));
  }
  const q = state.search.toLowerCase();
  rows.sort((a, b) => b.pts - a.pts);
  rows = rows.map((r, i) => ({ ...r, rank: i })).filter(r => !q || r.name.toLowerCase().includes(q));
  const unit = state.rankTab === 'players' ? 'pts' : 'CrP';
  return `
    <div class="row-head"><div class="seg">
      <button data-rank="players" class="${state.rankTab === 'players' ? 'active' : ''}">Players</button>
      <button data-rank="creators" class="${state.rankTab === 'creators' ? 'active' : ''}">Creators</button></div></div>
    <div class="search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
      <input id="search" placeholder="Search ${state.rankTab === 'players' ? 'player' : 'creator'}..." value="${esc(state.search)}"></div>
    <div class="list">${rows.length ? rows.map(r => `
      <div class="item ${r.rank === 0 ? 'selected' : ''}"><span class="rank${rankClass(r.rank)}">#${r.rank + 1}</span>
        <div class="name">${esc(r.name)}</div><div class="pts">${r.pts.toFixed(2)} ${unit}</div></div>`).join('')
      : '<div class="empty">Nothing here yet</div>'}</div>`;
}

const pages = {
  submit: `<div class="card page"><h2>Submit</h2>Submissions are managed by editing the JSON files:
    <ul><li>New completion → add an entry to <code>completions.json</code></li>
    <li>New level → add it to <code>levels.json</code> (order = rank)</li>
    <li>Points → <code>leaderboard.json</code></li></ul></div>`,
  info: `<div class="card page"><h2>Crystalled Demon List</h2>A list of the most crystalled demons.
    Level order comes from <code>levels.json</code>, player points from <code>leaderboard.json</code>
    and records from <code>completions.json</code>.</div>`,
  more: `<div class="card page"><h2>More</h2>Nothing here yet. Edit <code>app.js</code> to add your own pages.</div>`,
  login: `<div class="card page"><h2>Login</h2>Login isn't available because this site has no server.</div>`
};

function render() {
  const keepFocus = document.activeElement && document.activeElement.id === 'search';
  $app.innerHTML = state.view === 'list' ? viewList() : state.view === 'rankings' ? viewRankings() : pages[state.view];
  document.querySelectorAll('.bottomnav button').forEach(b => b.classList.toggle('active', b.dataset.view === state.view));
  const s = document.getElementById('search');
  if (s) {
    s.addEventListener('input', e => { state.search = e.target.value; render(); });
    if (keepFocus) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
  }
}

/* ---------- events ---------- */
document.querySelector('.bottomnav').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  state.view = b.dataset.view; state.search = ''; render();
});
$app.addEventListener('click', e => {
  const t = e.target;
  const lvl = t.closest('[data-level]'); if (lvl) { state.selected = +lvl.dataset.level; state.tab = 'verification'; state.openRec = null; render(); return; }
  const tab = t.closest('[data-tab]'); if (tab) { state.tab = tab.dataset.tab; render(); return; }
  const rk = t.closest('[data-rank]'); if (rk) { state.rankTab = rk.dataset.rank; state.search = ''; render(); return; }
  if (t.closest('#toggleRecords')) { state.showRecords = !state.showRecords; state.openRec = null; render(); return; }
  const w = t.closest('[data-rec]'); if (w) { state.openRec = state.openRec === w.dataset.rec ? null : w.dataset.rec; render(); }
});

load();
