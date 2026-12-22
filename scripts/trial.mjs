// يبني نسخة تجريبية من طلب (Issue) أو يلغيها عند إغلاقه
import fs from 'node:fs';
import { execFileSync as run } from 'node:child_process';
import { OWNER } from '../catalog.mjs';
import { COUNTRIES } from '../countries.mjs';
const { ISSUE, BODY = '', ACTION, GITHUB_REPOSITORY: REPO } = process.env;
const TOK = process.env.GITHUB_TOKEN;
const gh = (args, token = process.env.GITHUB_TOKEN, opt = {}) => run('gh', args, { env: { ...process.env, GH_TOKEN: token }, maxBuffer: 1 << 30, ...opt });
const say = t => gh(['issue', 'comment', ISSUE, '-R', REPO, '--body', t]);
const id = 't' + Number(ISSUE);
const FILE = `trials/${id}.json`;

if (ACTION === 'closed') {
  if (fs.existsSync(FILE)) {
    fs.rmSync(FILE);
    try { gh(['release', 'delete', 'trial-' + id, '-R', REPO, '-y', '--cleanup-tag']); } catch { /* نسخة ويب */ }
  }
  process.exit(0);
}
class Bad extends Error {}
const num = (v, min, max, n, int = true) => { if (v == null) return; const x = Number(v); if (!(x >= min && x <= max) || (int && !Number.isInteger(x))) throw new Bad(`قيمة «${n}» يجب أن تكون بين ${min} و${max}.`); return x; };
try {
  const raw = /```json\s*([\s\S]*?)```/.exec(BODY)?.[1];
  let q; try { q = JSON.parse(raw); } catch { throw new Bad('تعذّرت قراءة الطلب. أنشئه من زر «نسخة تجريبية» في التطبيق دون تعديل النص.'); }
  const data = JSON.parse(fs.readFileSync('site/data.json', 'utf8'));
  const app = data.apps.find(a => a.id === q.app); if (!app) throw new Bad('التطبيق المطلوب غير موجود.');
  const t = { id, app: app.id, name: app.name, kind: q.kind === 'web' ? 'web' : 'apk', to: String(q.to || '').replace(/[<>`\n\r]/g, '').slice(0, 60), made: new Date().toISOString() };
  for (const [k, a] of Object.entries({ days: [1, 365, 'الأيام'], opens: [1, 1000, 'مرات الفتح'], minutes: [1, 10000, 'الدقائق'] })) { const v = num(q[k], ...a); if (v != null) t[k] = v; }
  if (q.end) { if (!/^\d{4}-\d\d-\d\d$/.test(q.end)) throw new Bad('التاريخ غير صحيح.'); t.end = q.end; t.endMs = Date.parse(q.end + 'T23:59:59+03:00'); if (!(t.endMs > Date.now())) throw new Bad('تاريخ الانتهاء مضى.'); }
  if (q.countries?.length) { t.countries = q.countries.filter(c => COUNTRIES.some(x => x[0] === c)); if (!t.countries.length) throw new Bad('البلد غير معروف.'); if (t.kind === 'web') t.zones = COUNTRIES.filter(x => t.countries.includes(x[0])).flatMap(x => x[2]); }
  if (q.area) t.area = { lat: num(q.area.lat, -90, 90, 'خط العرض', false), lng: num(q.area.lng, -180, 180, 'خط الطول', false), km: num(q.area.km, 0.1, 2000, 'نصف القطر', false) };
  if (t.area && Object.values(t.area).some(v => v == null)) throw new Bad('المنطقة ناقصة.');
  if (q.codeHash) { if (!/^[0-9a-f]{64}$/.test(q.codeHash) || !/^[0-9a-f]{16}$/.test(q.salt)) throw new Bad('الرمز غير صحيح.'); t.codeHash = q.codeHash; t.salt = q.salt; }
  if (!['days', 'opens', 'minutes', 'end', 'countries', 'area', 'codeHash'].some(k => t[k])) throw new Bad('اختر شرطًا واحدًا على الأقل.');
  if (t.kind === 'web') {
    const w = app.webs.filter(w => w.git)[Number(q.web) || 0]; if (!w) throw new Bad('ليس لهذا التطبيق نسخة ويب على GitHub.');
    t.target = w.url; t.url = `https://${OWNER}.github.io/${REPO.split('/')[1]}/trial.html#${id}`;
  } else {
    const k = app.apks[Number(q.file) || 0]; if (!k) throw new Bad('ليس لهذا التطبيق ملف APK.');
    fs.rmSync('work', { recursive: true, force: true }); fs.mkdirSync('work');
    const src = `${OWNER}/${app.src}`;
    if (k.kind === 'release') gh(['release', 'download', data.repos[app.src].tag, '-R', src, '-p', k.name, '-O', 'work/in.apk'], TOK);
    else if (k.kind === 'file') fs.writeFileSync('work/in.apk', gh(['api', '-H', 'Accept: application/vnd.github.raw', `repos/${src}/contents/${k.path}`], TOK));
    else { fs.writeFileSync('work/a.zip', gh(['api', `repos/${src}/actions/artifacts/${k.id}/zip`], TOK)); run('unzip', ['-q', 'work/a.zip', '-d', 'work/a']); fs.renameSync(run('find', ['work/a', '-name', '*.apk']).toString().trim().split('\n')[0], 'work/in.apk'); }
    fs.writeFileSync('work/cfg.json', JSON.stringify(t));
    t.file = `${app.id}-trial-${id}.apk`;
    run('trial/build.sh', ['work/in.apk', 'work/cfg.json', 'work/' + t.file], { stdio: 'inherit' });
    try { gh(['release', 'delete', 'trial-' + id, '-R', REPO, '-y', '--cleanup-tag'], undefined, { stdio: 'ignore' }); } catch { /* أول بناء */ }
    gh(['release', 'create', 'trial-' + id, 'work/' + t.file, '-R', REPO, '--title', `${app.name} – نسخة تجريبية`, '--notes', 'نسخة مقيّدة بشروط. احذف النسخة الكاملة من الجوال قبل تثبيتها.', '--latest=false']);
    t.url = `https://github.com/${REPO}/releases/download/trial-${id}/${t.file}`; t.ver = app.ver;
  }
  fs.writeFileSync(FILE, JSON.stringify(t, null, 1));
  say(`النسخة التجريبية من «${app.name}» جاهزة:\n\n${t.url}\n\nلإلغائها أغلق هذا الطلب: يُحذف الملف ويتوقف رابط الويب. أما من ثبّت ملف APK فتبقى عنده حتى تنتهي شروطها.`);
} catch (e) {
  say(e instanceof Bad ? e.message : 'تعذّر بناء النسخة. التفاصيل في سجل Actions.');
  if (!(e instanceof Bad)) throw e;
}
