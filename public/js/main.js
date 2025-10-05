// public/js/main.js
const API = location.origin;

async function fetchJson(path, opts){
  try {
    const r = await fetch(path, opts);
    if (!r.ok) {
      const txt = await r.text();
      throw new Error(`${r.status} ${r.statusText} — ${txt}`);
    }
    return r.json();
  } catch (e) {
    console.error('fetch error', e);
    return { error: e.message || String(e) };
  }
}

async function refreshStats() {
  const out = document.getElementById('statusLog');
  out.textContent = 'Checking…';
  // health
  const health = await fetchJson('/healthz');
  document.getElementById('server-health').textContent = health?.ok ? 'OK' : 'DOWN';

  // resumes count
  const res1 = await fetchJson('/api/resumes?limit=1&offset=0');
  if (res1 && res1.meta) {
    document.getElementById('resumes-count').textContent = res1.meta.total ?? '-';
  } else {
    // fallback query to count via /api/resumes without params
    const all = await fetchJson('/api/resumes');
    document.getElementById('resumes-count').textContent = (all.items && all.items.length) ? (all.meta?.total ?? all.items.length) : '0';
  }

  // resume_chunks count (try endpoint if available)
  try {
    const rc = await fetchJson('/internal/counts?which=chunks');
    if (rc && rc.count !== undefined) document.getElementById('chunks-count').textContent = rc.count;
  } catch(e){ document.getElementById('chunks-count').textContent = '—'; }

  // jobs count
  try {
    const jobs = await fetchJson('/api/jobs/0'); // intentionally fails; fallback
    document.getElementById('jobs-count').textContent = '—';
  } catch(e){
    document.getElementById('jobs-count').textContent = '—';
  }

  out.textContent = 'Checked at ' + new Date().toLocaleString();
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('upload-btn').addEventListener('click', ()=> location.href = '/upload.html');
  document.getElementById('search-btn').addEventListener('click', ()=> location.href = '/search.html');
  document.getElementById('jobs-btn').addEventListener('click', ()=> location.href = '/jobs.html');
  document.getElementById('candidate-btn').addEventListener('click', ()=> location.href = '/candidate.html');
  document.getElementById('refresh-btn').addEventListener('click', refreshStats);

  // initial refresh
  refreshStats();

  // ping health every 30s
  setInterval(refreshStats, 30000);
});
