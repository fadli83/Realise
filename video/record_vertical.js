// Vertical 9:16 cut (1080x1920) for TikTok and Reels. Usage: node record_vertical.js <outdir>
const { chromium } = require("playwright");
const fs = require("fs");
const BASE = "http://localhost:3100";
const OUT = process.argv[2];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIN = JSON.parse(fs.readFileSync(__dirname + "/vertical_min.json", "utf8")); // minimum scene length in seconds

const MOCK = `
class FakeRec { start(){ this.run(); } stop(){ this.stopped = true; this.onend && this.onend(); }
  async run(){ const words = "I made three posters for the safety campaign and presented them to my team".split(" "); let acc = "";
    for (const w of words) { if (this.stopped) return; acc += (acc ? " " : "") + w;
      this.onresult && this.onresult({ resultIndex: 0, results: [{ isFinal: false, 0: { transcript: acc } }] }); await new Promise(r => setTimeout(r, 300)); }
    this.onresult && this.onresult({ resultIndex: 0, results: [{ isFinal: true, 0: { transcript: acc } }] }); } }
window.SpeechRecognition = FakeRec; window.webkitSpeechRecognition = FakeRec;`;
const CAP = `
window.__cap = (t) => { let el = document.getElementById("__cap"); if (!t) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement("div"); el.id = "__cap";
    el.style.cssText = "position:fixed;left:50%;bottom:190px;transform:translateX(-50%);width:84%;z-index:99999;background:rgba(20,22,38,.92);color:#fff;font:700 23px/1.3 Inter,system-ui,sans-serif;padding:14px 18px;border-radius:18px;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.35)";
    document.documentElement.appendChild(el); } el.textContent = t; };`;
const LOGO = "data:image/png;base64," + fs.readFileSync(__dirname + "/../public/logo-mark.png").toString("base64");
const card = (html) => `<!doctype html><meta charset=utf-8><style>
*{box-sizing:border-box}body{margin:0;height:100vh;display:grid;place-items:center;font-family:Inter,"Helvetica Neue",Arial,system-ui,sans-serif;background:linear-gradient(180deg,#f6f6fc,#ece7ff);color:#1b2238}
.w{width:100%;padding:36px 30px;text-align:center}h1{font-size:50px;line-height:1.06;margin:0 0 16px;font-weight:800;letter-spacing:-.02em}
h2{font-size:34px;line-height:1.12;margin:0 0 22px;font-weight:750;letter-spacing:-.02em}p{font-size:21px;line-height:1.45;color:#5f677d;margin:0}
.g{background:linear-gradient(120deg,#b32ad6,#6d38e8 48%,#2a62ea);-webkit-background-clip:text;background-clip:text;color:transparent}
.col{display:flex;flex-direction:column;gap:14px;margin-top:10px}
.b{border:1px solid #e5e7f1;border-radius:20px;padding:18px 20px;text-align:left;background:#fff;box-shadow:0 14px 34px -16px rgba(70,40,160,.35)}
.b b{display:block;font-size:22px;margin-bottom:6px;color:#6d38e8}.b span{font-size:18px;line-height:1.4;color:#3b4258}
.tag{display:inline-block;font-size:14px;letter-spacing:.14em;text-transform:uppercase;color:#6d38e8;margin-bottom:18px;font-weight:700}
.pl{display:inline-block;margin-top:22px;font-size:16px;border:1.5px dashed #6d38e8;color:#5524c4;padding:7px 16px;border-radius:99px;font-weight:600}
.logo{display:flex;align-items:center;justify-content:center;gap:14px;margin-bottom:26px}.logo img{width:84px;height:84px}.logo span{font-size:36px;font-weight:800;letter-spacing:.04em}
</style><div class=w>${html}</div>`;

(async () => {
  const browser = await chromium.launch({ args: ["--no-sandbox"] });
  const vp = { width: 540, height: 960 };
  // log in without recording, keep the cookie
  const login = await browser.newContext({ viewport: vp });
  const lp = await login.newPage();
  const asUser = async (page, name) => { await page.goto(BASE + "/who"); await Promise.all([page.waitForURL((u) => !u.pathname.startsWith("/who")), page.locator("button", { hasText: name }).first().click()]); };

  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2, recordVideo: { dir: OUT, size: { width: 1080, height: 1920 } } });
  await ctx.addInitScript(MOCK); await ctx.addInitScript(CAP);
  const page = await ctx.newPage();
  const T0 = Date.now(); const marks = {}; const mark = (i) => { marks[i] = (Date.now() - T0) / 1000; };
  const cap = async (t) => { try { await page.evaluate((x) => window.__cap && window.__cap(x), t); } catch {} };
  const hold = async (i) => { const left = marks[i] + MIN[i] - (Date.now() - T0) / 1000; if (left > 0) await sleep(left * 1000); };
  const show = async (html) => { await page.setContent(card(html)); };
  const go = async (p) => { await page.goto(BASE + p, { waitUntil: "networkidle" }); };
  const smooth = async (to, ms) => { await page.evaluate(async ([t, d]) => { const s = window.scrollY, h = document.documentElement.scrollHeight - innerHeight, e = Math.min(t, h); const t0 = performance.now(); await new Promise(r => { const f = (n) => { const k = Math.min(1, (n - t0) / d); window.scrollTo(0, s + (e - s) * (k < .5 ? 2*k*k : 1 - Math.pow(-2*k+2, 2)/2)); k < 1 ? requestAnimationFrame(f) : r(); }; requestAnimationFrame(f); }); }, [to, ms]); };
  const login2 = async (name) => { await asUser(page, name); };

  // 1 hook
  mark(1);
  await show(`<div class=logo><img src="${LOGO}"><span>REALISE</span></div><h1 class=g>Did the training actually work?</h1><p>Evidence from employees.<br>Confirmation from managers.<br>Results for L&amp;D.</p>`);
  await hold(1);

  // 2 employee, voice
  await login2("Alex Morgan");
  await go("/log/new"); mark(2);
  await cap("Employees log what they applied. Just speak.");
  await sleep(1500);
  const mics = page.locator("button[aria-pressed]"); const speak = mics.nth(0);
  await speak.hover(); await sleep(500); await speak.click(); await sleep(4300); await speak.click({ timeout: 3000 }); await sleep(600);
  await page.fill("#minutesTaken", "90"); await cap("Rough time, quick rating, done in a minute");
  await smooth(380, 1400); await sleep(1500);
  await hold(2);
  await page.locator("button.btn", { hasText: /send/i }).first().click(); await page.waitForLoadState("networkidle"); await sleep(1200);

  // 3 manager
  await cap();
  await login2("Jordan Blake"); await go("/approvals"); mark(3);
  await cap("Managers confirm in one tap");
  await sleep(1800); await smooth(330, 1200);
  const appr = page.locator("button", { hasText: "Approve" }).first(); await appr.scrollIntoViewIfNeeded(); await appr.hover(); await sleep(900);
  await appr.click(); await page.waitForLoadState("networkidle"); await sleep(1200);
  await hold(3);

  // 4 admin dashboard
  await cap();
  await login2("Lena Hart"); await go("/admin"); mark(4);
  await cap("L&D sees verified results, value and return");
  await sleep(3200); await smooth(560, 1800); await sleep(1500); await smooth(1500, 2200);
  await hold(4);

  // 5 day / night
  await smooth(0, 900); mark(5);
  await cap("Day or night mode");
  const tg = page.locator('button[aria-label="Switch to night mode"]'); await tg.hover(); await sleep(500); await tg.click(); await sleep(2300);
  const tg2 = page.locator('button[aria-label="Switch to day mode"]'); await tg2.click(); await sleep(500);
  await hold(5);

  // 6 roadmap
  await cap(); mark(6);
  await show(`<div class=tag>Coming next</div><h2>From activity to proven behaviour</h2>
  <div class=col><div class=b><b>Prescribed behaviours</b><span>3–4 observable behaviours per module, on a 4-level scale managers confirm.</span></div>
  <div class=b><b>Gilbert diagnosis</b><span>Information, resources, incentives, knowledge, capacity or motives?</span></div>
  <div class=b><b>Kirkpatrick-Phillips</b><span>Levels 1–5 with manager-confirmed dollar value and ROI.</span></div></div>
  <div class=pl>Planned. Not in this preview</div>`);
  await hold(6);

  // 7 close
  mark(7);
  await show(`<div class=logo><img src="${LOGO}"><span>REALISE</span></div><h1 class=g>Prove the training worked.</h1>`);
  await hold(7);

  await ctx.close(); await browser.close();
  fs.writeFileSync(OUT + "/marks.json", JSON.stringify(marks));
})().catch((e) => { console.error(e); process.exit(1); });
