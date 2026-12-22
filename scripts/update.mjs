// يجمع حالة كل المستودعات ويكتب site/data.json
// الاستخدام: node scripts/update.mjs [ملف البيانات السابق]
import fs from 'node:fs';
import { OWNER, HIDE, CATS, APPS } from '../catalog.mjs';
import { COUNTRIES } from '../countries.mjs';
const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';
const API = 'https://api.github.com';
let prev = { repos: {} };
try { prev = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')); } catch { /* أول تشغيل */ }
const old = {};
for (const [k, v] of Object.entries(prev.repos || {})) if (!old[k] || v.checked >= old[k].checked) old[k] = v;

async function get(path) {
  const r = await fetch(API + path, { headers: { accept: 'application/vnd.github+json', 'user-agent': 'allapp', ...(TOKEN && { authorization: 'Bearer ' + TOKEN }) } });
  if (!r.ok) throw Object.assign(new Error(r.status + ' ' + path), { status: r.status });
  const last = /[?&]page=(\d+)>; rel="last"/.exec(r.headers.get('link') || '');
  return { body: await r.json(), last: last ? +last[1] : null };
}
const count = x => x.last ?? x.body.length;
const soft = p => p.catch(e => { if ([404, 409].includes(e.status)) return { body: [], last: null }; throw e; });
const line = s => s.split('\n')[0].trim().slice(0, 140);

async function repo(name) {
  const base = `/repos/${OWNER}/${name}`;
  const { body: m } = await get(base);
  if (m.private) throw Object.assign(new Error('private ' + name), { status: 404, gone: true });
  const [c, r, l] = await Promise.all([soft(get(`${base}/commits?per_page=1`)), soft(get(`${base}/releases?per_page=1`)), soft(get(`${base}/releases/latest`))]);
  const o = { name: m.name, private: m.private, desc: (m.description || '').trim(), branch: m.default_branch, commits: count(c), releases: count(r),
    last: c.body[0]?.commit.committer.date || m.pushed_at, msg: m.private ? '' : line(c.body[0]?.commit.message || ''), checked: new Date().toISOString() };
  const hasApk = x => x?.assets?.some(a => /\.apk$/i.test(a.name));
  if (l.body.assets && !hasApk(l.body)) {
    const all = await soft(get(`${base}/releases?per_page=30`));
    const f = all.body.filter(x => !x.draft && hasApk(x)).sort((a, b) => a.published_at < b.published_at ? 1 : -1)[0];
    if (f) l.body = f;
  }
  if (l.body.assets) {
    o.tag = l.body.tag_name; o.rdate = l.body.published_at; o.rname = l.body.name || '';
    o.apks = l.body.assets.filter(a => /\.apk$/i.test(a.name)).map(a => ({ kind: 'release', name: a.name, size: a.size, url: a.browser_download_url }))
      .sort((a, b) => /arm|x86/i.test(a.name) - /arm|x86/i.test(b.name));
  }
  if (!o.apks?.length) {
    const a = await get(`${base}/actions/artifacts?per_page=20`).catch(() => null);
    const f = a?.body.artifacts.find(x => /apk/i.test(x.name) && !x.expired);
    if (f) { o.apks = [{ kind: 'artifact', id: f.id, name: f.name + '.zip', size: f.size_in_bytes, url: `https://github.com/${OWNER}/${name}/actions/runs/${f.workflow_run.id}/artifacts/${f.id}` }]; o.rdate = f.created_at; }
  }
  const pages = `https://${OWNER}.github.io/${name}/`;
  if (m.has_pages) o.web = pages;
  if (!m.description) {
    const rd = await get(`${base}/readme`).catch(() => null);
    const t = rd && Buffer.from(rd.body.content, 'base64').toString().split('\n').map(s => s.trim());
    if (t) { o.title = t.find(s => /^# /.test(s))?.slice(2); o.desc = (t.find(s => s && !/^[#!\-*>|<`]/.test(s)) || '').slice(0, 220); }
  }
  return o;
}

const listed = [];
for (let p = 1; ; p++) {
  const { body } = await get(`/users/${OWNER}/repos?per_page=100&page=${p}`).catch(e => { console.log('list', e.message); return { body: [] }; });
  listed.push(...body.filter(r => !r.fork && r.owner.login === OWNER).map(r => r.name));
  if (body.length < 100) break;
}
const names = [...new Set([...APPS.flatMap(a => a.repos.map(r => r[0])), ...listed, ...Object.keys(old)])].filter(n => !HIDE.includes(n));
const repos = {}; let fresh = 0;
const q = [...names];
await Promise.all(Array.from({ length: 5 }, async () => {
  for (let n; (n = q.shift());) {
    try { repos[n] = await repo(n); fresh++; }
    catch (e) { if (old[n] && !e.gone && e.status !== 404) repos[n] = { ...old[n], stale: true }; console.log(n, e.message); }
  }
}));
const known = new Set(APPS.flatMap(a => a.repos.map(r => r[0])));
const cats = [...CATS];
const extra = Object.values(repos).filter(r => !known.has(r.name)).map(r => ({ id: 'r-' + r.name.toLowerCase(), name: r.title || r.name, cat: cats.length, blurb: r.desc || 'مستودع جديد لم تُكتب نبذته بعد.', repos: [[r.name, r.apks?.length ? 'android' : r.web ? 'web' : 'support']] }));
if (extra.length) cats.push('جديد');
const apps = [...APPS, ...extra].map(a => {
  const rs = a.repos.map(([n, role, label]) => repos[n] && { n: repos[n].name, role, label: label || '', private: repos[n].private, commits: repos[n].commits, releases: repos[n].releases, last: repos[n].last, msg: repos[n].msg, stale: repos[n].stale, web: repos[n].web }).filter(Boolean);
  const and = a.repos.filter(r => r[1] === 'android').map(r => repos[r[0]]).find(r => r?.apks?.length);
  let apks = and?.apks || [];
  if (!apks.length && a.file) apks = [{ kind: 'file', path: a.file[1], name: a.file[1].split('/').pop(), size: 0, url: `https://github.com/${OWNER}/${a.file[0]}/raw/${repos[a.file[0]]?.branch || 'main'}/${a.file[1]}` }];
  const src = and?.name || a.file?.[0];
  const ver = a.file ? a.file[2] : /\d+(\.\d+)+/.exec(`${and?.tag} ${and?.rname} ${and?.apks[0]?.name}`)?.[0] || /\d+/.exec(and?.tag || '')?.[0] || '';
  const webs = [...rs.filter(r => r.web && r.role !== 'support').map(r => ({ label: r.label, url: r.web, git: true })), ...(a.web || []).map(url => ({ label: '', url })), ...(a.claude || []).map(([label, url]) => ({ label, url, claude: true }))];
  return { id: a.id, name: a.name, cat: a.cat, blurb: a.blurb, icon: fs.existsSync(`site/icons/${a.id}.png`), repos: rs, apks, src, private: src ? !!repos[src]?.private : false, ver, webs,
    commits: rs.reduce((s, r) => s + r.commits, 0), releases: rs.reduce((s, r) => s + r.releases, 0), last: rs.map(r => r.last).sort().pop() || a.date, msg: rs.slice().sort((x, y) => x.last < y.last ? 1 : -1)[0]?.msg || '' };
});
const trials = fs.readdirSync('trials').filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync('trials/' + f, 'utf8'))).sort((a, b) => a.made < b.made ? 1 : -1);
const now = new Date().toISOString();
fs.writeFileSync('site/data.json', JSON.stringify({ checked: now, owner: OWNER, cats, apps, countries: COUNTRIES.map(c => c.slice(0, 2)), trials: trials.map(({ codeHash, ...t }) => t), repos }));
fs.mkdirSync('site/trials', { recursive: true });
for (const t of trials.filter(t => t.kind === 'web')) fs.writeFileSync(`site/trials/${t.id}.json`, JSON.stringify(t));
console.log(`fresh ${fresh}/${names.length}`, `apps ${apps.length}`);
