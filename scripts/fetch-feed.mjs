// Builds content-dist/feed.json from public news RSS feeds. Runs on a schedule in GitHub Actions.
// Stores headline, link, date and source only; the app links out to the publisher for the article.
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(root, 'content-dist/feed.json');
const SOURCES = [
  { name: 'PIB (Government of India press releases)', scope: 'N', url: 'https://www.pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3' },
  { name: 'The Hindu: Andhra Pradesh', scope: 'A', url: 'https://www.thehindu.com/news/national/andhra-pradesh/feeder/default.rss' },
  { name: 'The Hindu: National', scope: 'N', url: 'https://www.thehindu.com/news/national/feeder/default.rss' },
  { name: 'The Hindu: International', scope: 'I', url: 'https://www.thehindu.com/news/international/feeder/default.rss' },
  { name: 'The Hindu: Science and technology', scope: 'N', url: 'https://www.thehindu.com/sci-tech/feeder/default.rss' },
  { name: 'The Hindu: Business and economy', scope: 'N', url: 'https://www.thehindu.com/business/Economy/feeder/default.rss' },
  { name: 'Indian Express: Explained', scope: 'N', url: 'https://indianexpress.com/section/explained/feed/' },
  { name: 'Indian Express: India', scope: 'N', url: 'https://indianexpress.com/section/india/feed/' },
  { name: 'Times of India: Vijayawada', scope: 'A', url: 'https://timesofindia.indiatimes.com/rssfeeds/-2128816762.cms' },
  { name: 'Times of India: Visakhapatnam', scope: 'A', url: 'https://timesofindia.indiatimes.com/rssfeeds/4118235.cms' },
];
const EXAM = /\b(cabinet|scheme|yojana|mission|policy|bill|act\b|amendment|ordinance|supreme court|high court|constitution|parliament|lok sabha|rajya sabha|assembly|governor|election commission|budget|gdp|gsdp|inflation|rbi|repo|gst|finance commission|niti|index|rank|report|survey|census|isro|drdo|launch|satellite|missile|nuclear|award|prize|padma|bharat ratna|nobel|summit|g20|brics|quad|treaty|agreement|mou|unesco|heritage|ramsar|tiger|wildlife|biosphere|cyclone|monsoon|climate|cop\d+|renewable|solar|port|corridor|polavaram|amaravati|appsc|upsc|appointed|appoints|sworn|chief justice|chief minister|president|prime minister|olympic|world cup|championship|medal|gi tag|inaugurat|foundation stone|commission|tribunal|reservation|welfare|pension)\b/i;
const AP = /andhra|amaravati|visakhapatnam|vizag|vijayawada|tirupati|tirumala|guntur|nellore|kurnool|kadapa|anantapur|godavari|polavaram|srikakulam|kakinada|rajahmundry|ongole|chittoor|\bAP\b|naidu|pawan kalyan|rayalaseema/i;
const decode = (s) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/\s+/g, ' ').trim();
const tag = (block, name) => { const m = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, 'i')); return m ? decode(m[1]) : ''; };
function parse(xml, src) {
  const items = [];
  for (const m of xml.matchAll(/<item[\s>][\s\S]*?<\/item>/gi)) {
    const title = tag(m[0], 'title'); let url = tag(m[0], 'link') || tag(m[0], 'guid'); const d = new Date(tag(m[0], 'pubDate') || tag(m[0], 'dc:date'));
    if (!title || title.length < 12 || !/^https?:\/\//.test(url)) continue;
    const date = isNaN(d) ? new Date().toISOString() : d.toISOString();
    items.push({ id: url.replace(/[?#].*$/, ''), date, title: title.slice(0, 220), url, source: src.name, scope: src.scope === 'N' && AP.test(title) ? 'A' : src.scope, exam: EXAM.test(title) });
  }
  return items;
}
let prev = { items: [], sources: [] };
try { prev = JSON.parse(fs.readFileSync(OUT, 'utf8')); } catch { /* first run */ }
const report = []; const fresh = [];
for (const src of SOURCES) {
  try {
    const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 25000);
    const res = await fetch(src.url, { signal: ctl.signal, headers: { 'user-agent': 'Mozilla/5.0 (compatible; appscgroup2-feed/1.0; +https://github.com/Dattaharshithreddy/appscgroup2)', accept: 'application/rss+xml, application/xml, text/xml, */*' } });
    clearTimeout(timer);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const items = parse(await res.text(), src); fresh.push(...items); report.push({ name: src.name, ok: true, count: items.length });
  } catch (e) { report.push({ name: src.name, ok: false, count: 0, error: String(e.message || e).slice(0, 80) }); }
}
console.log(report.map((r) => `${r.ok ? 'ok  ' : 'FAIL'} ${String(r.count).padStart(3)} ${r.name}${r.error ? ' (' + r.error + ')' : ''}`).join('\n'));
if (!fresh.length) { console.log('No source could be read; keeping the existing feed.'); process.exit(0); }
const cutoff = Date.now() - 45 * 86400000; const seen = new Set(); const seenTitle = new Set(); const merged = [];
for (const it of [...fresh, ...(prev.items || [])].sort((a, b) => b.date.localeCompare(a.date))) {
  const tk = it.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  if (seen.has(it.id) || seenTitle.has(tk) || new Date(it.date).getTime() < cutoff) continue;
  seen.add(it.id); seenTitle.add(tk); merged.push(it);
}
const out = { fetchedAt: new Date().toISOString(), note: 'Automatic headlines from public RSS feeds. Not reviewed, summarised or verified by anyone.', sources: report, items: merged.slice(0, 700) };
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(out));
console.log(`feed: ${out.items.length} items (${fresh.length} read this run)`);
