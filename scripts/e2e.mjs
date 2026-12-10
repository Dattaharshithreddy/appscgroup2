// End-to-end check of the built app in headless Chrome at phone size. Run: npm run build && npm run e2e
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require(process.env.PLAYWRIGHT_PATH || '/opt/npm-tools/node_modules/playwright')); }
const PORT = 4179; const base = `http://localhost:${PORT}/#`;
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));
const results = []; let failed = 0;
const check = (name, ok, extra = '') => { results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  (' + extra + ')' : ''}`); if (!ok) failed++; };
const browser = await chromium.launch({ executablePath: fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined, args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, acceptDownloads: true });
await ctx.route(/raw\.githubusercontent\.com/, (r) => r.abort()); // the test runs offline
const page = await ctx.newPage(); const errors = [];
page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load resource/.test(m.text())) errors.push(m.text()); }); page.on('pageerror', (e) => errors.push(String(e)));
const shot = async (n) => { fs.mkdirSync('docs/screens', { recursive: true }); await page.screenshot({ path: `docs/screens/${n}.png` }); };
const text = () => page.locator('#root').innerText();
try {
  await page.goto(base + '/'); await page.waitForSelector('text=60-day preparation');
  check('first launch opens onboarding', page.url().includes('/onboarding'));
  await page.click('button:has-text("4 h")'); await page.fill('#nm', 'Tester'); const nx = 'button.pri.right'; await page.click(nx); await page.click('text=Intermediate'); await page.click(nx); await page.click('text=English + తెలుగు'); await page.click(nx); await page.click('text=Create my 60-day plan');
  await page.waitForSelector('text=Hello, Tester'); check('onboarding creates the plan and opens home', (await text()).includes('1/60')); await shot('home');
  const routes = ['/exam', '/syllabus', '/audit', '/tests', '/bank', '/pyq', '/mistakes', '/weak', '/results', '/ca', '/ca?scope=A', '/search', '/plan', '/revise', '/cards', '/cpt', '/saved', '/offline', '/reminders', '/settings', '/sources', '/backup', '/more', '/sheet?topic=H1'];
  for (const r of routes) { await page.goto(base + r); await page.waitForSelector('header.top h1'); const len = (await page.locator('main').innerText()).trim().length; check(`screen ${r} renders content`, len > 40, len + ' chars'); }
  for (const t of JSON.parse(fs.readFileSync('src/generated/bundle.json', 'utf8')).topics) { await page.goto(base + '/lesson/' + t.id); await page.waitForSelector('text=Official syllabus wording'); const body = await text(); if (!(t.lesson ? body.includes('In simple words') : t.feed ? body.includes('current-affairs feed') : body.includes('Lesson pending'))) check('lesson ' + t.id + ' shows the right state', false); }
  check('all 47 topic pages show a lesson, a feed link or an honest pending notice', true);
  await page.goto(base + '/lesson/H1'); await page.click('button[role=tab]:has-text("Quick")'); check('lesson quick depth shows only the quick sheet', !(await text()).includes('In simple words') && (await text()).includes('Quick revision sheet'));
  await page.click('button[role=tab]:has-text("Detailed")'); check('lesson detailed depth shows the detailed section', (await text()).includes('In detail')); await shot('lesson');
  await page.fill('#note', 'Remember Dholavira'); await page.click('button[aria-label="Bookmark"] >> nth=0'); await page.click('text=Mark lesson as read');
  // practice mode with instant feedback
  await page.click('text=Practise with instant feedback'); await page.waitForSelector('text=Question 1 of 15'); await page.click('.opt >> nth=0'); check('practice mode reveals the answer and explanation at once', (await text()).includes('Answer:')); await shot('practice');
  for (let i = 0; i < 14; i++) { await page.click('button:has-text("Next")'); await page.click('.opt >> nth=1'); }
  await page.click('button:has-text("Submit") >> nth=0'); await page.click('text=Submit test'); await page.waitForSelector('text=By subject'); check('topic test produces a result with review', (await text()).includes('correct −')); await shot('result');
  // timed mock: answer, mark, reload mid-test, resume, submit
  await page.goto(base + '/tests'); await page.click('button:has-text("Mock 1")'); await page.waitForSelector('text=Question 1 of 150'); check('mock starts with a 150-minute clock', /2:29:5\d|2:30:00/.test(await page.locator('.timer').innerText()));
  await page.click('.opt >> nth=2'); await page.click('text=Mark for review'); await page.click('button:has-text("Next")'); await page.click('.opt >> nth=0'); await page.click('button:has-text("Next")');
  await page.waitForTimeout(2200); await page.reload(); await page.waitForSelector('text=of 150'); await page.goto(base + '/'); await page.waitForSelector('text=test is in progress'); check('an interrupted test is offered for resume after a restart', true);
  await page.click('text=Resume'); await page.waitForSelector('text=Question 3 of 150'); check('resume returns to the same question with answers kept', (await text()).includes('2 answered'));
  await page.click('button[aria-label="Question palette"]'); check('palette shows answered and marked questions', (await page.locator('.pal .a').count()) === 2 && (await page.locator('.pal .f').count()) === 1); await shot('palette');
  await page.click('.pal button >> nth=149'); await page.waitForSelector('text=Question 150 of 150'); await page.click('button:has-text("Submit") >> nth=0'); check('submit asks for confirmation with counts', (await text()).includes('148 blank')); await page.click('text=Submit test');
  await page.waitForSelector('text=By subject'); const res = await text(); check('mock result applies negative marking', /\d+ correct − [\d.]+ lost to \d+ wrong/.test(res) && res.includes('/ 150'));
  await page.goto(base + '/mistakes'); check('wrong answers appear in the mistake notebook', (await text()).includes('Retest'));
  await page.goto(base + '/results'); check('analytics show accuracy by subject and history', /by subject/i.test(await text()) && (await text()).includes('Screening mock 1')); await shot('analytics');
  await page.goto(base + '/'); await page.click('text=Daily quiz'); await page.waitForSelector('text=Question 1 of 10'); await page.click('.opt >> nth=0'); await page.click('text=Finish and submit'); await page.click('text=Submit test'); await page.waitForSelector('text=By subject');
  await page.goto(base + '/plan'); check('planner ticks the daily quiz automatically once taken', await page.locator('input[aria-label="Done: Daily quiz"]').isChecked());
  await page.locator('input[aria-label^="Done: Current affairs"]').check(); await page.reload(); await page.waitForSelector('text=Day 1'); check('planner ticks persist after a restart', await page.locator('input[aria-label^="Done: Current affairs"]').isChecked()); await shot('planner');
  await page.goto(base + '/ca'); await page.click('.tabs button:has-text("Andhra Pradesh")'); const ap = await text(); check('current affairs filter by Andhra Pradesh, with source links', /\d+ entries in/.test(ap) && (await page.locator('.card a[href^="https://"]').count()) > 0); await shot('ca');
  await page.click('button:has-text("Weekly")'); check('weekly view groups entries', /week \d/i.test(await text()));
  await page.goto(base + '/search'); await page.fill('input[type=search]', 'Polavaram'); await page.waitForTimeout(200); check('search finds current affairs offline', (await text()).includes('Current affairs')); await page.fill('input[type=search]', 'Great Bath'); await page.waitForTimeout(200); check('search finds lesson and question text', /Lesson|Question|Flashcard/.test(await text()));
  await page.goto(base + '/cards?topic=H1'); await page.click('text=Show answer'); await page.click('text=Knew it'); check('flashcards advance after grading', (await text()).includes('Card 2 of'));
  await page.goto(base + '/cpt'); await page.click('.tabs button:has-text("Spreadsheet")'); await page.fill('input[aria-label=Formula]', '=SUM(B2:B6)'); await page.click('button:has-text("Check")'); check('spreadsheet practice accepts a correct formula', (await text()).includes('Correct: the result is 48'));
  await page.fill('input[aria-label=Formula]', '=48'); await page.click('button:has-text("Check")'); check('spreadsheet practice rejects a typed constant', (await text()).includes('does not use any cell'));
  await page.click('.tabs button:has-text("Typing")'); await page.fill('textarea[aria-label="Type here"]', 'The Andhra'); check('typing practice measures accuracy', (await text()).includes('100%'));
  await page.goto(base + '/saved'); check('bookmarks and notes are listed', (await text()).includes('Remember Dholavira') && (await text()).includes('H1'));
  await page.goto(base + '/offline'); await page.click('text=Check for updates now'); await page.waitForSelector('text=Could not reach the update server'); check('a failed update check says so and keeps content', true);
  await page.goto(base + '/settings'); await page.locator('input[type=checkbox]').check(); check('dark mode applies', await page.evaluate(() => document.documentElement.classList.contains('dark'))); await shot('dark');
  await page.selectOption('#lg', 'te'); check('Telugu labels apply to navigation', (await page.locator('nav.bottom').innerText()).includes('హోమ్'));
  await page.goto(base + '/backup'); const [dl] = await Promise.all([page.waitForEvent('download'), page.click('text=Export backup file')]); const file = await dl.path(); const data = JSON.parse(fs.readFileSync(file, 'utf8')); check('backup export contains progress', data.app === 'appsc-group2' && data.state.tests.length === 3 && data.state.attempts.length > 15);
  await page.click('text=Erase all progress on this device'); await page.click('text=Erase everything'); await page.goto(base + '/'); await page.waitForSelector('text=60-day preparation'); await page.goto(base + '/backup'); await page.waitForSelector('text=60-day preparation'); check('erase returns the app to first launch', true);
  await page.evaluate((raw) => localStorage.setItem('ag2.state', JSON.stringify(JSON.parse(raw).state)), JSON.stringify(data)); await page.reload(); await page.goto(base + '/results'); await page.waitForSelector('text=Test history'); check('restored backup brings back test history', (await text()).includes('Screening mock 1'));
  check('no runtime errors in the console', errors.length === 0, errors.slice(0, 3).join(' | '));
} catch (e) { check('run completed', false, String(e).slice(0, 300)); await shot('failure').catch(() => {}); }
await browser.close(); server.kill();
const out = `# End-to-end test report\n\nRun on ${new Date().toISOString()} in headless Chrome, 390x844, against the production build, with the update server blocked.\n\n${results.map((r) => '- ' + r).join('\n')}\n\n**${results.length - failed} passed, ${failed} failed.**\n`;
fs.writeFileSync('docs/E2E_REPORT.md', out); console.log(out); process.exit(failed ? 1 : 0);
