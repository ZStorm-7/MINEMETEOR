// Browser test for the whole site: layout on phones/tablet/desktop, chat formatting + safety, hotbar/HUD, planted weapons, living world.
//   npm i -D playwright && npx playwright install chromium   (once)     then:   node tests/ui.test.js [screenshot-folder]
// It starts its own server, fakes the chat/version APIs, and exits non-zero if anything fails.
const { spawn } = require("child_process");
let chromium, devices;
try { ({ chromium, devices } = require("playwright")); } catch { console.error("Install Playwright first:  npm i -D playwright && npx playwright install chromium"); process.exit(2); }

const PORT = 3600 + Math.floor(Math.random() * 300), BASE = `http://localhost:${PORT}`, OUT = process.argv[2] || "";
let sentEdition;
const SAMPLE = "**Anvil recipe** 🛠️\n\n- Top row: 3 **Blocks of Iron**\n- Middle: `Iron Ingot` in the center\n\n## Total\n3 blocks + 4 ingots.\n\n| Item | Count |\n|---|---|\n| Block of Iron | 3 |\n| Iron Ingot | 4 |\n\n```\n[ B ][ B ][ B ]\n```\n<img src=x onerror=window.__xss=1> and *italic*";
const SIZES = [["iPhone 13 (390x664)", devices["iPhone 13"]], ["Android (360x640)", { viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }], ["iPad (768x1024)", { viewport: { width: 768, height: 1024 }, hasTouch: true }], ["desktop (1280x800)", { viewport: { width: 1280, height: 800 } }]];
let fails = 0;
const check = (name, ok, extra = "") => { if (!ok) fails++; console.log(`   ${ok ? "PASS" : "FAIL"}  ${name}${extra ? "  (" + extra + ")" : ""}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const server = spawn("node", ["server.js"], { env: { ...process.env, PORT: String(PORT) }, stdio: "ignore" });
  for (let i = 0; i < 40; i++) { try { if ((await fetch(BASE + "/api/health")).ok) break; } catch {} await sleep(150); }
  const b = await chromium.launch();
  try {
    for (const [label, o] of SIZES) {
      console.log("\n== " + label);
      const ctx = await b.newContext(o), p = await ctx.newPage(), errors = [], asked = [];
      p.on("pageerror", (e) => errors.push(e.message)); p.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|fonts/i.test(m.text())) errors.push(m.text()); });
      let mode = "ok";
      await p.route("**/api/version", (r) => r.fulfill({ status: 200, contentType: "application/json", body: '{"release":"26.4.1","releasedAt":"2026-12-17","newest":{"id":"26.4.1","type":"release","date":"2026-12-17"}}' }));
      await p.route("**/api/chat", async (r) => {
        asked.push(JSON.parse(r.request().postData()).message);
        try { sentEdition = JSON.parse(r.request().postData() || "{}").edition; } catch {}
        if (mode === "fail") return r.fulfill({ status: 500, contentType: "application/json", body: '{"error":"x"}' });
        await sleep(900);
        r.fulfill({ status: 200, contentType: "application/x-ndjson", body: '{"type":"begin"}\n' + SAMPLE.match(/[\s\S]{1,40}/g).map((c) => JSON.stringify({ type: "item", content: c })).join("\n") + '\n{"type":"end"}\n' });
      });
      await p.goto(BASE + "/", { waitUntil: "networkidle" }); await p.evaluate(() => localStorage.clear()); await p.reload({ waitUntil: "networkidle" }); await sleep(1200);

      const m = await p.evaluate(() => { const r = (s) => document.querySelector(s).getBoundingClientRect(); const top = (s) => { const b = r(s), e = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !!e && !!e.closest(s); };
        return { W: innerWidth, H: innerHeight, sw: document.documentElement.scrollWidth, input: Math.round(r("#input").width), slots: document.querySelectorAll(".slot").length, icons: [...document.querySelectorAll(".slot img")].every((i) => i.complete && i.naturalWidth > 0),
          hearts: document.querySelectorAll("#hearts i").length, food: document.querySelectorAll("#food i").length, hotbarBottom: Math.round(r("#hotbar").bottom), slotW: Math.round(r(".slot").width), hotbarOnTop: top("#hotbar"), chips: document.querySelectorAll(".chips button").length,
          h1: document.querySelector("h1").textContent, ver: document.getElementById("verLabel").textContent,
          mobCount: document.querySelectorAll(".mob").length,
          treeCount: document.querySelectorAll(".tree").length, plant: !document.getElementById("groundMace") && !!document.getElementById("groundTrident") }; });
      check("no sideways scroll", m.sw <= m.W, `${m.sw}/${m.W}`);
      check("input is wide", m.input >= Math.min(300, m.W * 0.6), m.input + "px");
      if (o.isMobile) check("hotbar fully visible without scrolling", m.hotbarBottom <= m.H, `${m.hotbarBottom}/${m.H}`);
      check("hotbar: 9 slots with icons, tappable size, not covered by scenery", m.slots === 9 && m.icons && m.slotW >= 30 && m.hotbarOnTop, `${m.slotW}px`);
      check("10 hearts + 10 hunger icons", m.hearts === 10 && m.food === 10);
      check("heading is FindCraft, 7 main topic buttons", m.h1 === "FindCraft" && m.chips === 7);
      check("live version label", /Minecraft 26\.4\.1/.test(m.ver), m.ver);
      check("planted trident drawn, no trees, no planted mace, no mobs", m.plant && m.treeCount === 0 && m.mobCount === 0);
      if (OUT) await p.screenshot({ path: `${OUT}/ui-${label.split(" ")[0]}-1-start.png` });

      // chat: quick button -> typing indicator -> formatted, safe answer
      await p.click(".chips button >> nth=0"); await sleep(200);
      check("a topic opens its sub-topics (with a Back button)", (await p.locator(".chips.sub button").count()) >= 6 && (await p.locator(".chips .back").count()) === 1);
      await p.click(".chips.sub button >> nth=0"); await sleep(300);
      check("typing indicator while waiting; chips disappear", (await p.locator(".typing .pick-swing").count()) === 1 && (await p.locator(".chips").count()) === 0);
      await p.waitForSelector(".msg.bot .copy-btn", { timeout: 15000 });
      const r = await p.evaluate(() => { const e = [...document.querySelectorAll(".msg.bot")].pop(); const q = (s) => e.querySelectorAll(s).length; return { strong: q("strong"), li: q("li"), code: q("code"), pre: q("pre"), h4: q("h4"), em: q("em"), th: q("th"), td: q("td"), rawbar: /\|---/.test(e.textContent), img: q("img"), xss: !!window.__xss, typing: !!e.querySelector(".typing") }; });
      check("table renders as a real table, no raw | --- text", r.th === 2 && r.td === 4 && !r.rawbar, JSON.stringify(r));
      check("answer formatted (bold, list, code, heading, italic)", r.strong >= 2 && r.li === 2 && r.code >= 2 && r.pre === 1 && r.h4 === 1 && r.em === 1, JSON.stringify(r));
      check("HTML inside an answer is NOT rendered", r.img === 0 && !r.xss && !r.typing);
      await ctx.grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {});
      await p.click(".copy-btn >> nth=-1"); await sleep(150);
      check("copy button says COPIED!", (await p.locator(".copy-btn").last().textContent()) === "COPIED!");
      const lvl1 = await p.evaluate(() => ({ fill: document.getElementById("xpFill").style.width, toast: (document.querySelector(".toast") || {}).textContent || "" }));
      check("answer earns XP and an Advancement toast", parseInt(lvl1.fill) > 0 && /Advancement Made/.test(lvl1.toast) && /Hello, Miner/.test(lvl1.toast), lvl1.fill);

      // hotbar: number key + Enter, click, tooltip, level up
      const before = asked.length;
      await p.keyboard.press("3"); await p.waitForSelector(".msg.bot .copy-btn >> nth=1", { timeout: 15000 }); await sleep(250);
      check("number key 3 selects slot 3", (await p.evaluate(() => [...document.querySelectorAll(".slot")].findIndex((s) => s.classList.contains("sel")))) === 2);
      check("number key 3 asks its question straight away (no Enter needed)", asked.length === before + 1 && /spear/i.test(asked[asked.length - 1] || ""), (asked[asked.length - 1] || "").slice(0, 40));
      await p.click(".slot >> nth=3"); await p.waitForSelector(".msg.bot .copy-btn >> nth=2", { timeout: 15000 }); await sleep(250);
      check("clicking a slot asks its question (trident)", /trident/i.test(asked[2] || ""));
      check("level goes up after 3 answers", +(await p.evaluate(() => document.getElementById("xpLevel").textContent)) >= 1);
      if (!o.hasTouch) { await p.hover(".slot >> nth=1"); await sleep(250); check("hover shows a Minecraft tooltip", await p.evaluate(() => !document.getElementById("tip").hidden && /Mace/.test(document.getElementById("tip").textContent))); }

      // errors: friendly message, a heart is lost, retry works
      mode = "fail"; await p.keyboard.press("Escape"); await p.fill("#input", "fail please"); await p.press("#input", "Enter"); await p.waitForSelector(".msg.err .retry-btn", { timeout: 8000 }); await sleep(200);
      const et = await p.locator(".msg.err").last().innerText();
      check("friendly error, RETRY button, no raw HTTP/key names", /creeper|resting|Slow down/i.test(et) && !/HTTP|GEMINI|ANTHROPIC|GROQ/i.test(et), et.replace(/\s+/g, " ").slice(0, 50));
      check("an error costs a heart", (await p.evaluate(() => document.querySelectorAll("#hearts i.off").length)) === 1);
      mode = "ok"; await p.click(".retry-btn"); await sleep(1800);
      check("retry replaces the error with an answer", (await p.locator(".msg.err").count()) === 0);

      // planted weapons, menu, world interactions
      await p.click("#groundTrident", { force: true }); await sleep(120); check("planted trident zaps", await p.evaluate(() => document.getElementById("groundTrident").classList.contains("zap")));
      check("menu has the PvP category", (await p.evaluate(() => { document.getElementById("menuBtn").click(); return [...document.querySelectorAll("#tabs button")].map((t) => t.textContent).join("|"); })).includes("PvP"));
      await p.evaluate(() => document.body.classList.add("day")); await sleep(3300);
      if (OUT) { await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await sleep(300); await p.screenshot({ path: `${OUT}/ui-${label.split(" ")[0]}-2-ground.png` }); }
      // clicking a hotbar item while an answer is loading is not ignored: a "Still answering" note shows and the question is sent next
      await p.fill("#input", "how do I craft a spear"); await p.press("#input", "Enter"); await sleep(120);
      await p.evaluate(() => document.querySelectorAll("#hotbar .slot")[2].click()); await sleep(200);
      check("clicking during an answer shows 'Still answering' (not ignored)", /Still answering/.test(await p.evaluate(() => document.getElementById("toasts").textContent)));
      await sleep(4000);
      // rain: ?rain=1 starts a storm; the overlay shows and lightning strikes the planted trident by itself
      await p.goto(BASE + "/?rain=1", { waitUntil: "networkidle" }); await sleep(600);
      check("rain overlay appears when it rains", await p.evaluate(() => document.body.classList.contains("rain") && getComputedStyle(document.querySelector(".rainfx")).opacity !== "0"));
      await p.waitForFunction(() => document.getElementById("groundTrident").classList.contains("zap"), null, { timeout: 15000 }).then(() => check("lightning strikes the trident while it rains", true)).catch(() => check("lightning strikes the trident while it rains", false));
      // edition pill + history note + accessibility
      check("Java/Bedrock pill toggles and is remembered", await p.evaluate(() => { const b = document.querySelector('#edition button[data-ed="bedrock"]'); b.click(); return b.getAttribute("aria-pressed") === "true" && document.querySelector('#edition button[data-ed="java"]').getAttribute("aria-pressed") === "false" && JSON.parse(localStorage.getItem("fc-edition")) === "bedrock"; }));
      await p.fill("#input", "how do I craft a crafter"); await p.press("#input", "Enter"); await sleep(400);
      check("the chosen edition is sent with the question", /bedrock/i.test(sentEdition || ""), String(sentEdition));
      check("no stray 0: the XP level number is hidden at level 0 (and labelled when shown)", await p.evaluate(() => { const e = document.getElementById("xpLevel"); return e.hidden === (+e.textContent === 0) && !!e.title; }));
      check("every image has an alt attribute; decorative ones are aria-hidden", await p.evaluate(() => [...document.images].every((i) => i.hasAttribute("alt") && (i.alt !== "" || i.getAttribute("aria-hidden") === "true" || i.closest("[aria-hidden=true]")))));
      check("logo has a descriptive alt", await p.evaluate(() => /FindCraft/.test(document.querySelector(".logo").alt)));
      check("menu and clock icons are pixel images, not emoji", await p.evaluate(() => !!document.querySelector("#menuBtn img") && !/☰/.test(document.getElementById("menuBtn").textContent) && document.getElementById("clockIcon").tagName === "IMG"));
      await p.evaluate(() => document.getElementById("histBtn").click()); await sleep(200);
      check("History explains chats are saved locally", /saved only in this browser/i.test(await p.evaluate(() => document.getElementById("history").textContent)));
      check("no JavaScript errors", errors.length === 0, errors.join(" | ").slice(0, 120));
      await ctx.close();
    }
  } finally { await b.close(); server.kill(); }
  console.log(fails ? `\n${fails} CHECK(S) FAILED` : "\nALL UI CHECKS PASSED"); process.exit(fails ? 1 : 0);
})();
