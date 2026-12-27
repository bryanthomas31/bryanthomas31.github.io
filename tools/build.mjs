// Builds the GitHub Pages site from the portfolio source page.
// Usage: node tools/build.mjs <path-to-source-index.html>
// Writes: index.html (with search head tags and a text version of the work),
//         work/<slug>/index.html for every case and AI tool, sitemap.xml, robots.txt.
// When the site moves to a custom domain, change BASE and rebuild.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = 'https://bryanmthomas.com';
const LINKEDIN = 'https://www.linkedin.com/in/bryanmthomas/';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = fs.readFileSync(process.argv[2], 'utf8');
const today = new Date().toISOString().slice(0, 10);

// the page keeps its work data in one array: var R=[...];
const a = src.indexOf('var R=['), b = src.indexOf('];', a);
const R = new Function(src.slice(a, b + 2) + ';return R;')();
const PF = R.filter(r => r.g === 'pf'), AI = R.filter(r => r.g === 'ai');

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const strip = s => String(s ?? '').replace(/<[^>]+>/g, '');
const star = s => esc(s).replace(/\*([^*]+)\*/g, '<b>$1</b>');
const name = r => r.g === 'ai' ? r.t : r.c;
const url = r => `${BASE}/work/${r.slug}/`;
const descOf = r => strip(r.sum).slice(0, 158);

function vizText(v) {
  if (v.t === 'stat') return '<ul class="stats">' + v.items.map(x => `<li><b>${esc(x[0])}</b> ${esc(x[1])}</li>`).join('') + '</ul>';
  const head = v.h ? `<p class="vh">${esc(v.h)}</p>` : '';
  const unit = v.t === 'div' ? (n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n) + '%') : v.t === 'share' ? (n => n + '%') : (n => String(n));
  const rows = v.items.map(x => x.length > 2 ? `<li>${esc(x[0])}: ${x.slice(1).map(String).join(' → ')}</li>` : `<li>${esc(x[0])}: ${unit(x[1])}</li>`);
  return head + '<ul>' + rows.join('') + '</ul>';
}

function workBody(r, h) {
  const H = 'h' + h, H2 = 'h' + (h + 1), multi = r.pj.length > 1;
  let o = `<dl class="glance">${r.glance.map(g => `<div><dt>${esc(g[0])}</dt><dd>${star(g[1])}</dd></div>`).join('')}</dl>`;
  o += `<${H}>Where it started</${H}><p>${esc(r.sit)}</p>`;
  r.pj.forEach(q => {
    o += `<${H}>${multi ? esc(q.t) : 'What I did'}</${H}>`;
    o += `<p><b>${esc(q.role[0])}.</b> ${esc(q.role[1])}</p><ol>${q.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>`;
    o += `<${H2}>Results</${H2}><p>${q.res}</p>${(q.viz || []).map(vizText).join('')}`;
    if (q.meas) o += `<p><b>How it was measured.</b> ${esc(q.meas)}</p>`;
  });
  return o;
}

const personLD = {
  '@context': 'https://schema.org', '@type': 'Person', '@id': BASE + '/#person',
  name: 'Bryan Thomas', url: BASE + '/', jobTitle: 'Head of Performance Marketing & AI',
  worksFor: { '@type': 'Organization', name: 'FRASER' },
  address: { '@type': 'PostalAddress', addressLocality: 'Berlin', addressCountry: 'DE' },
  sameAs: [LINKEDIN],
  alumniOf: [
    { '@type': 'CollegeOrUniversity', name: 'Harbour.Space University' },
    { '@type': 'CollegeOrUniversity', name: "St. Joseph's College of Commerce" }],
  knowsAbout: ['Performance marketing', 'Paid social', 'Search engine advertising', 'Programmatic advertising',
    'Full-funnel media planning', 'Brand lift measurement', 'Marketing audits', 'AI workflows', 'Claude Code', 'Model Context Protocol (MCP)', 'Team leadership'],
  description: '10+ years of performance marketing across Europe and the Middle East. Head of Performance Marketing & AI at FRASER in Berlin.'
};
const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

function headTags({ title, desc, canon, extraLD }) {
  return `<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${canon}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${canon}">
<meta property="og:image" content="${BASE}/og.png">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
${ld(personLD)}${extraLD ? '\n' + ld(extraLD) : ''}
`;
}

// ---------- index.html ----------
let idx = src;
const ci = idx.indexOf('<meta name="claude:search"'), cj = idx.indexOf('<link rel="stylesheet"');
if (ci < 0 || cj < ci) throw new Error('head markers not found');
idx = idx.slice(0, ci) +
  '<style>body{margin:0;font-size:14px;font-family:system-ui,-apple-system,sans-serif}[hidden]{display:none!important}img{max-width:100%}</style>\n' +
  headTags({
    title: 'Bryan Thomas Portfolio',
    desc: 'Bryan Thomas, Head of Performance Marketing & AI at FRASER in Berlin. 10+ years of paid media: selected brand case studies and the AI tools he builds, with how each result was measured.',
    canon: BASE + '/'
  }) + idx.slice(cj);

// text version of every case and tool, for crawlers that do not run JavaScript; hidden once the interactive page runs
const card = r => `<li><a href="/work/${r.slug}/"><b>${esc(name(r))}</b></a>: ${esc(r.n)} ${esc(r.m)}. ${esc(strip(r.sum))}</li>`;
const textVersion = `<section id="textwork" class="wrap" aria-label="Work, text version"><div class="in">
<h2>Case studies</h2><ul>${PF.map(card).join('')}</ul>
<h2>AI tools I built</h2><ul>${AI.map(card).join('')}</ul>
</div></section>
<script>document.getElementById('textwork').hidden=true</script>
`;
const footAt = idx.indexOf('<footer');
if (footAt < 0) throw new Error('footer not found');
idx = idx.slice(0, footAt) + textVersion + idx.slice(footAt);
idx = idx.replace('<title>Bryan Thomas Portfolio</title>', '<title>Bryan Thomas | Head of Performance Marketing &amp; AI, Berlin</title>');
fs.writeFileSync(path.join(ROOT, 'index.html'), idx);

// ---------- work/<slug>/index.html ----------
const css = `:root{--bg:#04050A;--surface:#0A0E15;--rule:#1B2432;--ink:#EAF2FA;--ink2:#8EA0B4;--accent:#8FD3FF;--warm:#FFD7A8;color-scheme:dark}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.65 Inter,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
a{color:var(--accent)}main,header,footer{max-width:760px;margin:0 auto;padding-left:max(20px,env(safe-area-inset-left,0px));padding-right:max(20px,env(safe-area-inset-right,0px))}
header{padding-block:28px;display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;font:12px/1.4 'JetBrains Mono',ui-monospace,monospace;letter-spacing:.08em;text-transform:uppercase}
header a{text-decoration:none}.k{font:12px/1.4 'JetBrains Mono',ui-monospace,monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--ink2);margin:32px 0 8px}
h1{font:300 clamp(40px,7vw,64px)/1.05 Newsreader,Georgia,serif;letter-spacing:-.02em;margin:0;text-wrap:balance}
h2{font:400 30px/1.2 Newsreader,Georgia,serif;margin:48px 0 12px;text-wrap:balance}h3{font:500 15px/1.4 Inter,system-ui,sans-serif;color:var(--ink2);text-transform:uppercase;letter-spacing:.06em;margin:28px 0 8px}
.lead{font-size:20px;color:var(--ink2)}.big{font:300 clamp(48px,9vw,80px)/1 Newsreader,Georgia,serif;color:var(--warm);margin:28px 0 0}.big+p{margin-top:6px;color:var(--ink2)}
b{color:var(--warm);font-weight:500}.glance{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px 24px;margin:40px 0 0;padding:24px 0;border-block:1px solid var(--rule)}
.glance dt{font:11px/1.4 'JetBrains Mono',ui-monospace,monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--ink2)}.glance dd{margin:4px 0 0}
ol,ul{padding-left:1.3em}li{margin:6px 0}.stats{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px}
.stats li{background:var(--surface);border:1px solid var(--rule);border-radius:12px;padding:14px 16px;margin:0;color:var(--ink2);font-size:14px}.stats b{display:block;font:300 28px/1.1 Newsreader,Georgia,serif}
.vh{color:var(--ink2);margin-bottom:0}.cta{display:inline-block;margin-top:40px;padding:12px 22px;border:1px solid var(--accent);border-radius:99px;text-decoration:none}
nav.more{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin:56px 0 0;padding-top:24px;border-top:1px solid var(--rule)}nav.more a{text-decoration:none;color:var(--ink)}nav.more a:last-child{text-align:right}
nav.more span{display:block;font:11px/1.4 'JetBrains Mono',ui-monospace,monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--ink2)}
footer{padding-block:48px;color:var(--ink2);font-size:14px}`;

function workPage(r, list) {
  const i = list.indexOf(r), pv = list[(i - 1 + list.length) % list.length], nx = list[(i + 1) % list.length];
  const ai = r.g === 'ai', head = ai ? `${r.t}: an AI tool for paid media` : `${name(r)}: ${r.n} ${r.m}`, title = `${head} | Bryan Thomas`;
  const article = {
    '@context': 'https://schema.org', '@type': 'Article', headline: head,
    description: descOf(r), url: url(r), author: { '@id': BASE + '/#person' },
    about: ai ? 'AI tool for paid media' : 'Performance marketing case study', dateModified: today
  };
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
${headTags({ title, desc: descOf(r), canon: url(r), extraLD: article })}<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,300;6..72,400&family=Inter:wght@400;500&family=JetBrains+Mono&display=swap">
<style>${css}</style></head><body>
<header><a href="/">Bryan Thomas</a><a href="/#${r.slug}">Interactive version →</a></header>
<main>
<p class="k">${esc(ai ? r.k : r.sec)} · ${esc(r.y)}</p>
<h1>${esc(name(r))}</h1>
<p class="lead">${esc(strip(r.sum))}</p>
<p class="big">${esc(r.n)}</p><p>${esc(r.m)}</p>
${workBody(r, 2)}
<a class="cta" href="/#${r.slug}">See it on the interactive portfolio</a>
<nav class="more" aria-label="More ${ai ? 'AI tools' : 'case studies'}"><a href="/work/${pv.slug}/"><span>← Previous ${ai ? 'tool' : 'case'}</span>${esc(name(pv))}</a><a href="/work/${nx.slug}/"><span>Next ${ai ? 'tool' : 'case'} →</span>${esc(name(nx))}</a></nav>
</main>
<footer>Bryan Thomas · Head of Performance Marketing &amp; AI at FRASER, Berlin · <a href="${LINKEDIN}">LinkedIn</a> · <a href="/#contact">Contact</a></footer>
</body></html>
`;
}
fs.rmSync(path.join(ROOT, 'work'), { recursive: true, force: true });
for (const [list] of [[PF], [AI]]) for (const r of list) {
  const dir = path.join(ROOT, 'work', r.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), workPage(r, list));
}

// ---------- sitemap.xml and robots.txt ----------
const urls = [BASE + '/', ...PF.map(url), ...AI.map(url)];
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${BASE}/sitemap.xml\n`);

console.log(`built index.html, ${PF.length + AI.length} work pages, sitemap.xml, robots.txt`);
