// Same origin as the page: nginx proxies /api/notes to PostgREST's /notes.
const list = document.getElementById('notes');
const error = document.getElementById('error');

async function loadRelease() {
  const res = await fetch('/release/release.json');
  const rel = await res.json();
  document.documentElement.style.setProperty('--accent', rel.color);
  document.getElementById('banner').textContent = rel.version + ': ' + rel.banner;
}

async function loadNotes() {
  const res = await fetch('/api/notes?order=created_at.desc&limit=50');
  if (!res.ok) throw new Error('GET /api/notes returned HTTP ' + res.status);
  const notes = await res.json();
  list.replaceChildren(...notes.map((n) => {
    const li = document.createElement('li');
    const title = document.createElement('strong');
    title.textContent = n.title;
    const when = document.createElement('small');
    when.textContent = ' ' + new Date(n.created_at).toLocaleString();
    const body = document.createElement('div');
    body.textContent = n.body;
    li.append(title, when, body);
    return li;
  }));
}

document.getElementById('new-note').addEventListener('submit', async (event) => {
  event.preventDefault();
  const title = document.getElementById('title');
  const body = document.getElementById('body');
  const res = await fetch('/api/notes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
    body: JSON.stringify({ title: title.value, body: body.value })
  });
  if (!res.ok) { error.textContent = 'Could not save: HTTP ' + res.status; return; }
  title.value = '';
  body.value = '';
  error.textContent = '';
  await loadNotes();
});

loadRelease().catch((err) => { error.textContent = err.message; });
loadNotes().catch((err) => { error.textContent = err.message; });
