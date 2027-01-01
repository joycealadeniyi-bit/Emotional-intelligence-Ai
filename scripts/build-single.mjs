/**
 * Packages the built application into ONE self-contained HTML file:
 *   public/resulttrail.html
 *
 * Everything that can live inside a file is inlined — markup, styles, the whole
 * application bundle, the crest/favicon and every image (as data URIs).
 *
 * What cannot be contained is documented in the file itself and repeated in the
 * on-page notice: the Postgres database, authentication, evidence storage and
 * the serverless API routes that enforce permissions.
 *
 * Run with:  npm run build:single
 */
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = 'dist-single';
const TARGETS = ['public/resulttrail.html', 'resulttrail.html'];

const read = (file) => fs.readFileSync(file, 'utf8');

/* ------------------------------------------------------------------ */
/* Offline fallback for the public pages (no personal data)             */
/* ------------------------------------------------------------------ */
const STAGES = [
  ['lecturer', 'Course Lecturer', 'Verifies the course record and continuous assessment scores', 0.4],
  ['adviser', 'Level Adviser', "Reviews the student's academic history and prior results", 0.2],
  ['hod', 'Head of Department', 'Confirms the departmental position on the appeal', 0.2],
  ['dean', 'Faculty Dean', 'Grants faculty-level sign-off on the recommendation', 0.1],
  ['records', 'Exams & Records', 'Applies the correction in the registry and closes the appeal', 0.1],
].map(([key, label, description, sla_share], index) => ({
  id: index + 1,
  position: index + 1,
  key,
  label,
  description,
  sla_share,
}));

const DEPARTMENTS = [
  ['School of Computing & Engineering', ['Computer Science', 'Cyber Security', 'Software Engineering', 'Information Technology']],
  ['School of Communication', ['Mass Communication', 'Journalism']],
  ['Management Sciences', ['Accounting', 'Banking and Finance', 'Business Administration', 'Industrial Relations and Personnel Management', 'Marketing', 'Public Administration']],
  ['Social Sciences', ['Economics', 'Geography and Planning', 'Political Science', 'Psychology', 'Sociology', 'Criminology and Security Studies']],
  ['Science', ['Biochemistry', 'Botany', 'Chemistry', 'Geology', 'Mathematics', 'Microbiology', 'Physics', 'Zoology']],
  ['Arts', ['English', 'History and International Studies', 'Languages and Literature', 'Philosophy', 'Religious Studies', 'Theatre Arts and Music']],
  ['Education', ['Adult Education', 'Counselling Psychology', 'Curriculum and Instruction', 'Educational Management', 'Science and Technology Education']],
  ['Law', ['Law']],
  ['School of Agriculture', ['Agricultural Science', 'Animal Science', 'Crop Science', 'Soil Science']],
  ['College of Medicine (LASUCOM)', ['Medicine and Surgery', 'Nursing', 'Basic Medical Sciences', 'Pharmacy']],
  ['General Studies', ['General Studies']],
].flatMap(([faculty, names]) => names.map((name) => ({ faculty, name })));

const FALLBACK = {
  public: {
    metrics: {
      total: 0,
      resolved: 0,
      open: 0,
      overdue: 0,
      resolutionRate: 0,
      onTimeRate: null,
      medianTurnaroundHours: 0,
      courses: 0,
    },
    stages: STAGES,
    departments: DEPARTMENTS.map((d, index) => ({ id: index + 1, ...d })),
    settings: {
      portal_name: 'ResultTrail',
      sla_hours: 72,
      support_email: 'records@lasu.edu.ng',
      support_phone: '',
      session_current: '2026/2027 - Harmattan',
    },
  },
};

/* ------------------------------------------------------------------ */
/* Inline assets                                                        */
/* ------------------------------------------------------------------ */
const dataUri = (file) => {
  const ext = path.extname(file).toLowerCase();
  const mime =
    ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : ext === '.png' ? 'image/png' : ext === '.svg' ? 'image/svg+xml' : 'application/octet-stream';
  return `data:${mime};base64,${fs.readFileSync(file).toString('base64')}`;
};

let html = read(path.join(OUT_DIR, 'index.html'));

// 1. Stylesheet (external font stylesheets are left alone)
html = html.replace(/<link[^>]*rel="stylesheet"[^>]*>/g, (tag) => {
  const href = tag.match(/href="([^"]+)"/)?.[1];
  if (!href || /^(https?:)?\/\//.test(href) || href.startsWith('data:')) return tag;
  const file = path.join(OUT_DIR, href.replace(/^\//, ''));
  return `<style>${read(file)}</style>`;
});

// 2. Application bundle
html = html.replace(/<script[^>]*src="[^"]+\.js"[^>]*><\/script>/g, (tag) => {
  const src = tag.match(/src="([^"]+)"/)?.[1];
  if (!src || /^(https?:)?\/\//.test(src)) return tag;
  const file = path.join(OUT_DIR, src.replace(/^\//, ''));
  const code = read(file).replace(/<\/script/gi, '<\\/script');
  return `<script type="module">${code}</script>`;
});

// 3. Favicon and photographs
html = html.replace(/<link[^>]*rel="icon"[^>]*>/g, (tag) => {
  const href = tag.match(/href="([^"]+)"/)?.[1];
  if (!href || href.startsWith('data:')) return tag;
  const file = path.join('public', href.replace(/^\//, ''));
  if (!fs.existsSync(file)) return tag;
  return tag.replace(href, dataUri(file));
});

for (const image of fs.readdirSync('public/images')) {
  const reference = `/images/${image}`;
  if (!html.includes(reference)) continue;
  html = html.split(reference).join(dataUri(path.join('public/images', image)));
}

// 4. Drop build-time tooling that is not part of the website
html = html.replace(/<script data-element-picker>[\s\S]*?<\/script>/g, '');

// 5. Fallback data, routing flag and dismiss behaviour
const notice = `
<script>
  window.__RT_FALLBACK__ = ${JSON.stringify(FALLBACK)};
  window.__RT_SINGLE_FILE__ = true;
  document.addEventListener('DOMContentLoaded', function () {
    var bar = document.getElementById('rt-single-bar');
    if (bar) bar.querySelector('button').onclick = function () { bar.remove(); };
  });
</script>`;

const header = `<!--
  ResultTrail — LASU Result Tracking Portal (single-file build)
  Generated by scripts/build-single.mjs — do not edit by hand.

  CONTAINED IN THIS FILE
    • Complete user interface: markup, styles and the application bundle
    • Crest, favicon and every photograph (inlined as data URIs)
    • Offline fallback for the public pages (workflow, departments, metrics)

  NOT CONTAINED — these are hosted services the file talks to over the network
    • PostgreSQL database (Supabase) holding profiles, appeals, results, audit log
    • Authentication (Supabase Auth: email/password and Google sign-in)
    • Evidence storage bucket and short-lived signed links
    • Serverless API routes (/api/*) that enforce roles, workflow and hashing
  Without them the public pages render from the embedded snapshot, while
  sign-in, filing appeals, uploads, review actions and administration are unavailable.
  Web fonts are loaded from Google Fonts when online.
-->
`;

html = html.replace('<!doctype html>', `<!doctype html>\n${header}`);
html = html.replace(
  '<body>',
  `<body>
  <div id="rt-single-bar" style="position:relative;z-index:60;display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:8px 14px;background:#041733;color:#fff;font:500 12px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif">
    <strong style="font-size:12px">Single-file build</strong>
    <span style="opacity:.85">The whole site — interface, styles and images — is inside this one HTML file. Accounts, appeals, evidence uploads and the audit log are served by the hosted backend.</span>
    <span style="display:flex;gap:8px;margin-left:auto">
      <a href="" download="resulttrail-single-file.html" style="background:#e0b838;color:#041733;text-decoration:none;border-radius:8px;padding:4px 10px;font-weight:700;font-size:11px">Save this file</a>
      <button type="button" style="background:rgba(255,255,255,.16);border:0;color:#fff;border-radius:8px;padding:4px 10px;font-weight:600;font-size:11px;cursor:pointer">Dismiss</button>
    </span>
  </div>
  <noscript>
    <div style="max-width:40rem;margin:2rem auto;padding:1rem 1.25rem;border:1px solid #e5e7eb;border-radius:12px;font:500 15px/1.6 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#0f172a">
      <strong>ResultTrail — single-file build.</strong> This file contains the complete interface, styles and images.
      JavaScript is required to run it. Accounts, appeals, evidence storage and the audit log are served by the hosted backend
      (Supabase database, authentication and storage plus serverless API routes) and are not contained in this file.
    </div>
  </noscript>`,
);
html = html.replace('</body>', `${notice}\n</body>`);

fs.writeFileSync(TARGETS[0], html);
fs.writeFileSync(TARGETS[1], html);
const kb = (fs.statSync(TARGETS[0]).size / 1024).toFixed(0);
console.log(`Wrote ${TARGETS.join(' and ')} (${kb} kB, one self-contained file).`);
