const { chromium } = require("playwright");
const BASE = "http://localhost:3100";
const OUT = process.argv[2];
const T0 = Date.now(); const marks = {}; const mark = (i) => { marks[i] = (Date.now() - T0) / 1000; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const MOCK = `
class FakeRec {
  start(){ this.run(); }
  stop(){ this.stopped = true; this.onend && this.onend(); }
  async run(){
    const words = (window.__SPEECH || "I made three posters for the safety campaign and presented them to my team").split(" ");
    let acc = "";
    for (const w of words) {
      if (this.stopped) return;
      acc += (acc ? " " : "") + w;
      this.onresult && this.onresult({ resultIndex: 0, results: [{ isFinal: false, 0: { transcript: acc } }] });
      await new Promise(r => setTimeout(r, 280));
    }
    this.onresult && this.onresult({ resultIndex: 0, results: [{ isFinal: true, 0: { transcript: acc } }] });
  }
}
window.SpeechRecognition = FakeRec; window.webkitSpeechRecognition = FakeRec;
`;
const CAP = `
window.__cap = (t) => {
  let el = document.getElementById("__cap");
  if (!t) { if (el) el.remove(); return; }
  if (!el) {
    el = document.createElement("div"); el.id = "__cap";
    el.style.cssText = "position:fixed;left:50%;bottom:22px;transform:translateX(-50%);max-width:900px;z-index:99999;background:rgba(20,22,26,.92);color:#fff;font:500 20px/1.35 Inter,system-ui,sans-serif;padding:14px 24px;border-radius:14px;text-align:center;box-shadow:0 8px 30px rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.15)";
    document.documentElement.appendChild(el);
  }
  el.textContent = t;
};`;

const card = (html, dark) => `<!doctype html><meta charset=utf-8><style>
*{box-sizing:border-box}body{margin:0;height:100vh;display:grid;place-items:center;font-family:Inter,system-ui,sans-serif;background:${dark ? "#0d0d0d" : "#fff"};color:${dark ? "#f3e7c3" : "#14161a"}}
.w{max-width:1000px;padding:40px;text-align:center}h1{font:400 64px/1.1 'Libre Caslon Text',Georgia,serif;margin:0 0 18px}
h2{font:400 44px/1.15 Georgia,serif;margin:0 0 28px}p{font-size:24px;line-height:1.45;color:${dark ? "#c9b98a" : "#4b5563"};margin:0}
.row{display:flex;gap:20px;justify-content:center;align-items:stretch;margin-top:18px}
.b{flex:1;border:1.5px solid ${dark ? "#6b5a22" : "#0b5d63"};border-radius:16px;padding:22px;text-align:left;background:${dark ? "#171717" : "#f2f8f8"}}
.b b{display:block;font-size:24px;margin-bottom:8px;color:${dark ? "#d4af37" : "#0b5d63"}}.b span{font-size:19px;line-height:1.4;color:${dark ? "#d9cfae" : "#374151"}}
.ar{align-self:center;font-size:34px;color:${dark ? "#d4af37" : "#0b5d63"}}.tag{display:inline-block;font-size:15px;letter-spacing:.14em;text-transform:uppercase;color:${dark ? "#d4af37" : "#0b5d63"};margin-bottom:22px;font-weight:600}
.pl{display:inline-block;margin-top:26px;font-size:17px;border:1px dashed ${dark ? "#d4af37" : "#0b5d63"};padding:6px 14px;border-radius:99px}
</style><div class=w>${html}</div>`;

(async () => {
  const browser = await chromium.launch({ args: ["--no-sandbox"] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir: OUT, size: { width: 1280, height: 720 } } });
  await ctx.addInitScript(MOCK);
  await ctx.addInitScript(CAP);
  const page = await ctx.newPage();
  const cap = async (t) => { try { await page.evaluate((x) => window.__cap && window.__cap(x), t); } catch {} };
  const show = async (html, ms, dark) => { await page.setContent(card(html, dark)); await sleep(ms); };
  const go = async (path) => { await page.goto(BASE + path, { waitUntil: "networkidle" }); };
  const smooth = async (to, ms) => { await page.evaluate(async ([t, d]) => { const s = window.scrollY, h = document.documentElement.scrollHeight - innerHeight, e = Math.min(t, h); const t0 = performance.now(); await new Promise(r => { const f = (n) => { const k = Math.min(1, (n - t0) / d); window.scrollTo(0, s + (e - s) * (k < .5 ? 2*k*k : 1 - Math.pow(-2*k+2, 2)/2)); k < 1 ? requestAnimationFrame(f) : r(); }; requestAnimationFrame(f); }); }, [to, ms]); };
  const clickName = async (name) => { const b = page.locator("button", { hasText: name }).first(); await b.scrollIntoViewIfNeeded(); await b.hover(); await sleep(700); await Promise.all([page.waitForURL((u) => !u.pathname.startsWith("/who"), { timeout: 15000 }), b.click()]); await page.waitForLoadState("networkidle"); };

  // 1. Title
  mark(1);
  await show(`<div class=tag>Learning impact platform</div><h1>Realise</h1><p>Turn training into behaviour you can see,<br>and results you can measure.</p>`, 4500);
  // 2. Ecosystem
  mark(2);
  await show(`<div class=tag>The ecosystem</div><h2>Three roles, one evidence trail</h2>
  <div class=row><div class=b><b>Employee</b><span>Records what they applied at work. Can speak instead of type. Sees skill progress.</span></div><div class=ar>→</div>
  <div class=b><b>Manager</b><span>Confirms the work was real and good. Approves or sends back with a reason.</span></div><div class=ar>→</div>
  <div class=b><b>L&amp;D</b><span>Sees verified results, time recovered, value and ROI. Sets up people, courses and assumptions.</span></div></div>`, 15500);

  // 3. Who are you
  await go("/who");
  await cap("Step 1 · Everyone starts by choosing who they are. The pilot has no password yet."); mark(3);
  await sleep(3500);
  await smooth(400, 1500); await sleep(1500); await smooth(0, 1000);

  // 4. Employee
  await cap("Employee · Alex opens a clear home screen: progress, skill step and what to do next");
  await clickName("Alex Morgan"); mark(4);
  await sleep(4500);
  await smooth(450, 1800); await cap("The skill ladder shows only manager-approved steps, so progress is credible"); await sleep(3800); await smooth(0, 1000); await sleep(1800);
  await cap("One big button: add what I did");
  const add = page.locator("a", { hasText: "Add what I did" }).first();
  await add.hover(); await sleep(1500); await add.click(); await page.waitForLoadState("networkidle"); mark(5);
  await cap("Employee · Speak instead of typing. Works in English and Bahasa Melayu");
  await sleep(2500);
  await page.evaluate(() => { window.__SPEECH = "I made three posters for the safety campaign and presented them to my team"; });
  const mics = page.locator("button[aria-pressed]"); const speak = mics.nth(0);
  await speak.hover(); await sleep(800); await speak.click();
  await sleep(4200); await speak.click({ timeout: 3000 }); await sleep(900);
  await page.fill("#minutesTaken", "90");
  await cap("Minutes, date and a simple 'how did it turn out' choice. No jargon");
  await smooth(450, 1500); await sleep(3500);
  await page.locator("summary", { hasText: "Add more details" }).click();
  await smooth(900, 1500);
  await page.fill("#evidence", "Safety_Poster_Dec.pdf");
  const mic2 = mics.nth(1);
  await page.evaluate(() => { window.__SPEECH = "Making a plan first saved me time and next time I will ask for feedback earlier"; });
  await cap("A short reflection can be dictated too: what went well, what to change");
  await mic2.hover(); await sleep(600); await mic2.click(); await sleep(4800); await mic2.click({ timeout: 3000 }); await sleep(900);
  await smooth(99999, 1500);
  await cap("Send to manager. Nothing counts until it is approved");
  await sleep(2200);
  await page.locator("button.btn", { hasText: /send/i }).first().click();
  await page.waitForLoadState("networkidle"); await sleep(3500);

  // 5. Manager
  await go("/who"); await cap("Manager · Jordan opens their review list");
  await sleep(1800); await clickName("Jordan Blake");
  await sleep(1500); await go("/approvals"); mark(6);
  await cap("Each item shows what was done, the evidence and the time claimed");
  await sleep(4500); await smooth(500, 1500); await sleep(2500);
  await cap("One tap to approve, or send back with a clear reason");
  const appr = page.locator("button", { hasText: "Approve" }).first();
  await appr.scrollIntoViewIfNeeded(); await appr.hover(); await sleep(2800);
  await appr.click(); await page.waitForLoadState("networkidle"); await sleep(3500);

  // 6. Admin
  await go("/who"); await cap("L&D · Lena opens the monitoring dashboard"); await sleep(1500); await clickName("Lena Hart");
  await go("/admin"); mark(7); await cap("Admin dashboard · verified applications, time recovered, value and return"); await sleep(5000);
  await smooth(500, 2200); await cap("Spot who is progressing and who is stuck"); await sleep(4000);
  await smooth(1100, 2200); await cap("Sortable table of every participant with verified results"); await sleep(4500);
  await smooth(99999, 2500); await sleep(3000);
  await go("/insights"); mark(8); await cap("Reports · what the pilot returned, based on adjustable assumptions"); await sleep(5000);
  await smooth(700, 2000); await sleep(3500);
  await go("/admin/setup"); await cap("Setup · add people, courses and commitments without any technical skill"); await sleep(4000);
  await smooth(700, 2000); await sleep(3500);
  await cap(); 

  // 7. Roadmap
  mark(9);
  await show(`<div class=tag>Next · for new-executive leadership modules</div><h2>From activity to proven behaviour</h2>
  <div class=row><div class=b><b>Prescribed behaviours</b><span>3–4 observable behaviours per module, each with a 4-level scale managers confirm.</span></div>
  <div class=b><b>Gilbert diagnosis</b><span>When a behaviour is not applied: information, resources, incentives, knowledge, capacity or motives?</span></div>
  <div class=b><b>Kirkpatrick-Phillips</b><span>Levels 1–5, with manager-confirmed dollar value, attribution and ROI.</span></div></div>
  <div class=pl>Planned. Not in this preview</div>`, 20500);
  mark(10);
  await show(`<div class=tag>Realise</div><h1>Prove the training worked.</h1><p>Evidence from employees. Confirmation from managers.<br>Results for L&amp;D.</p>`, 4800);

  await ctx.close(); await browser.close(); require("fs").writeFileSync(OUT + "/marks.json", JSON.stringify(marks));
})().catch((e) => { console.error(e); process.exit(1); });
