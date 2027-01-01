(() => {
  const log = document.getElementById("log");
  const form = document.getElementById("form");
  const input = document.getElementById("input");
  const menu = document.getElementById("menu");
  const tabs = document.getElementById("tabs");
  const qs = document.getElementById("qs");
  const menuBtn = document.getElementById("menuBtn");
  const histBtn = document.getElementById("histBtn");
  const hist = document.getElementById("history");
  const chatEl = document.querySelector(".chat");
  const MENU = {
    "⚔ PvP & Kits": [
      "How do I play spear mace PvP? Explain the kit and a sensible game plan.",
      "How does the mace work, and what do Density, Breach and Wind Burst do?",
      "How does the spear work? Explain jab vs charge attacks and the Lunge enchantment.",
      "What are all the PvP kit types (sword, axe, SMP, crystal, pot, UHC, cart, mace, spear)?",
      "What do PvP terms like w-tap, s-tap, hit-select and stun slam mean?",
      "How do I get a mace, a spear and a trident?",
      "How does crystal PvP work, and why do many SMPs ban it?"
    ],
    "⚒ Crafting": [
      "What are all the ingredients and the exact crafting recipe for an anvil, and how do I repair it?",
      "How do I craft and use a smithing table, and how do netherite upgrades work step by step?",
      "What is the full recipe for an enchanting table and how many bookshelves do I need for level 30?",
      "Which recipes use copper, and how do I stop copper from oxidizing?",
      "What's the fastest way to craft a full set of iron tools and armor with the fewest ingots?"
    ],
    "👹 Mobs": [
      "How do I safely defeat a Creeper, and what is its explosion radius on Java vs Bedrock?",
      "What are the Warden's mechanics, and how do I sneak past or beat it?",
      "How do I breed and tame every pet-type mob (wolf, cat, horse, parrot, axolotl)?",
      "What are the drops, spawn conditions and weaknesses of every hostile mob in the Overworld?",
      "How do Endermen work, and how do I build an enderman farm?"
    ],
    "⚡ Redstone": [
      "How do I build a simple redstone clock, and how do I change its speed?",
      "Explain how repeaters, comparators, observers and pistons work with a build example for each.",
      "Give me a compact 3x3 piston door design and the materials it needs.",
      "What's the difference between Java and Bedrock redstone, including quasi-connectivity?",
      "How do I build an item sorter that handles multiple item types?"
    ],
    "🌍 Biomes & Structures": [
      "Where do I find diamonds, and which Y-level is best in the current version?",
      "How do I locate a stronghold and reach the End portal with eyes of ender?",
      "How do I find and loot an ancient city, trial chamber, and woodland mansion?",
      "Which biomes have the rarest resources and how do I find them (cherry grove, mangrove, deep dark)?",
      "How do I find a village and what trades are best from each villager profession?"
    ],
    "⚔ Combat & Gear": [
      "What are the best enchantments for a sword, a bow and a full armor set?",
      "How does combat damage work, including cooldowns, crits, shields and armor toughness?",
      "Which potions should I bring to fight the Ender Dragon, and how do I brew them?",
      "How do I use a mace, trident and crossbow effectively?",
      "What's the best armor trim and enchant setup for survival PvE?"
    ],
    "🔥 Nether & End": [
      "How do I build a Nether portal and set up fast travel between two locations?",
      "Where are bastions, fortresses and ancient debris, and how do I find netherite quickly?",
      "What is the full strategy to defeat the Ender Dragon, step by step?",
      "How do I find end cities and elytra, and what's inside them?",
      "How do I defeat the Wither and what do I need to prepare?"
    ],
    "🌾 Farming": [
      "What's the most efficient automatic wheat/carrot/potato farm design?",
      "How do I build an iron golem farm, and how many iron ingots per hour does it make?",
      "How do I make an XP farm using a mob spawner or a mob grinder?",
      "What are the best crops for fast hunger recovery and trading with villagers?",
      "How do I set up a sugar cane, bamboo, or kelp auto-farm?"
    ],
    "🏝 SMPs & Servers": [
      "What is an SMP, and how do I join one?",
      "How does Lifesteal SMP work (hearts, bans and revives)?",
      "What is the Dream SMP?",
      "What is the Unstable SMP? There seem to be several - how do I tell them apart?",
      "What are the big Hypixel game modes and which one should a beginner start with?"
    ],
    "📦 Mods & Packs": [
      "What are the best performance mods for Fabric (Sodium and friends) and how do they work together?",
      "What are the best resource packs for PvP, with the lowest fps impact?",
      "Which shaders run well on a mid-range PC, and how do I install them?",
      "What are the best tech and magic modpacks right now, and what does each focus on?",
      "How do I install mods safely: Fabric vs Forge vs NeoForge, and where do I download them?"
    ],
    "⌨ Commands & Versions": [
      "List the most useful cheat commands with examples (/give, /tp, /fill, /gamemode, /gamerule).",
      "What are the key differences between Java and Bedrock editions?",
      "What's new in the latest Minecraft update, and which features changed most?",
      "How do I use command blocks, and what are the types (impulse, chain, repeating)?",
      "What does each gamerule do, and which ones are most useful for servers?"
    ]
  };
  const btn = form.querySelector("button.send");
  const GREETING = "Hey miner! I'm FindCraft ⛏️ Ask anything, or use your hotbar!";
  const CHIPS = [["⚔ Spear Mace PvP", "How do I play spear mace PvP?"], ["🔨 Mace PvP basics", "How do I use a mace in PvP?"], ["❤ How Lifesteal works", "How does Lifesteal SMP work?"],
    ["💎 Find diamonds", "Where is the best place to find diamonds?"], ["🆕 Latest version", "What is the latest Minecraft version?"], ["🖥 Is Hypixel online?", "Is mc.hypixel.net online?"]];

  // ---------- chat history (localStorage) ----------
  const KEY = "mm-chats-v1";
  const uid = () => (crypto.randomUUID && crypto.randomUUID()) || String(Date.now()) + Math.random();
  let store = { chats: [], current: null };
  try { store = JSON.parse(localStorage.getItem(KEY)) || store; } catch {}
  function save() {
    store.chats = store.chats.slice(0, 30);
    try { localStorage.setItem(KEY, JSON.stringify(store)); } catch {}
  }
  function newChat() {
    const c = { id: uid(), title: "New chat", ts: Date.now(), msgs: [] };
    store.chats.unshift(c); store.current = c.id; save();
    return c;
  }
  let chat = store.chats.find((c) => c.id === store.current) || newChat();

  // ---------- scrolling: never fight the reader ----------
  let pinned = true;
  const release = () => { pinned = false; };
  log.addEventListener("wheel", (e) => { if (e.deltaY < 0) release(); }, { passive: true });
  log.addEventListener("pointerdown", release);          // scrollbar drag / touch start
  log.addEventListener("keydown", (e) => { if (["ArrowUp", "PageUp", "Home"].includes(e.key)) release(); });
  log.addEventListener("scroll", () => {
    if (log.scrollHeight - log.scrollTop - log.clientHeight < 8) pinned = true; // back at bottom -> follow again
  });
  const follow = () => { if (pinned) log.scrollTop = log.scrollHeight; };

  const fmtTime = (ts) => new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const fmtStamp = (ts) => new Date(ts).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

  function add(text, cls, ts) {
    const d = document.createElement("div");
    d.className = "msg " + cls;
    if (ts) d.dataset.time = "  ·  " + fmtTime(ts);
    d.textContent = text; // textContent: never render model output as HTML
    log.appendChild(d);
    if (cls === "user") pinned = true;
    follow();
    return d;
  }

  // ---------- safe mini-markdown: **bold**, *italic*, `code`, lists, headings, code blocks (DOM nodes only, never innerHTML) ----------
  function inline(parent, s) {
    const re = /(\*\*[^*\n]+\*\*|`[^`\n]+`|\*[^*\s\n][^*\n]*\*)/g;
    let i = 0, m;
    while ((m = re.exec(s))) {
      if (m.index > i) parent.append(s.slice(i, m.index));
      const t = m[0], el = document.createElement(t.startsWith("**") ? "strong" : t[0] === "`" ? "code" : "em");
      el.textContent = t.startsWith("**") ? t.slice(2, -2) : t.slice(1, -1);
      parent.append(el); i = m.index + t.length;
    }
    if (i < s.length) parent.append(s.slice(i));
  }
  function rich(el, text) {
    el.textContent = "";
    el.classList.add("rich");
    let list = null, para = null, fence = null;
    for (const raw of String(text).replace(/\r/g, "").split("\n")) {
      if (fence) { if (/^\s*```/.test(raw)) fence = null; else fence.textContent += (fence.textContent ? "\n" : "") + raw; continue; }
      if (/^\s*```/.test(raw)) { list = para = null; const pre = document.createElement("pre"), code = document.createElement("code"); pre.append(code); el.append(pre); fence = code; continue; }
      const line = raw.trimEnd();
      if (!line.trim()) { list = para = null; continue; }
      let m;
      if ((m = line.match(/^\s*#{1,4}\s+(.*)$/))) { list = para = null; const h = document.createElement("h4"); inline(h, m[1]); el.append(h); continue; }
      if ((m = line.match(/^\s*([-*•]|\d+[.)])\s+(.*)$/))) {
        const ordered = /\d/.test(m[1]);
        if (!list || list.tagName !== (ordered ? "OL" : "UL")) { para = null; list = document.createElement(ordered ? "ol" : "ul"); el.append(list); }
        const li = document.createElement("li"); inline(li, m[2]); list.append(li); continue;
      }
      list = null;
      if (!para) { para = document.createElement("p"); el.append(para); } else para.append(document.createElement("br"));
      inline(para, line.trim());
    }
  }
  function addCopy(el, text) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "copy-btn"; b.textContent = "COPY"; b.title = "Copy this answer";
    b.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(text); } catch { const t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); } catch {} t.remove(); }
      b.textContent = "COPIED!"; setTimeout(() => (b.textContent = "COPY"), 1300);
    });
    el.appendChild(b);
  }
  // "mining for the answer": swinging pickaxe + rotating status text; returns a function that stops it
  const STATUS = ["Searching the Minecraft wikis", "Reading the wiki pages", "Mining for the answer", "Crafting your reply"];
  function startTyping(bot) {
    bot.classList.add("typing-wrap");
    const w = document.createElement("div"); w.className = "typing";
    const pick = document.createElement("span"); pick.className = "pick-swing"; pick.textContent = "⛏️";
    const label = document.createElement("span"); label.textContent = STATUS[0];
    const dots = document.createElement("span"); dots.className = "dots"; dots.innerHTML = "<span>.</span><span>.</span><span>.</span>";   // static markup, no user text
    const text = document.createElement("span"); text.append(label, dots);   // dots stay glued to the end of the text
    w.append(pick, text); bot.appendChild(w);
    let i = 0; const t = setInterval(() => { i = (i + 1) % STATUS.length; label.textContent = STATUS[i]; }, 2400);
    return () => { clearInterval(t); bot.classList.remove("typing-wrap"); };
  }
  function showChips() {
    const w = document.createElement("div"); w.className = "chips";
    CHIPS.forEach(([label, q]) => {
      const b = document.createElement("button"); b.type = "button"; b.textContent = label;
      b.addEventListener("click", () => { closePanels(); ask(q); });
      w.appendChild(b);
    });
    log.appendChild(w);
  }
  function friendly(raw) {
    if (/every AI is busy|out of free credits|limit/i.test(raw)) return "All the AIs are resting for a moment (free limits). Give it a minute, then hit Retry ⏳";
    if (/429|slow down/i.test(raw)) return "Slow down, miner! Too many questions at once - try again in a few seconds.";
    return "A creeper blew up the connection. Hit Retry!";
  }

  function render() {
    log.textContent = "";
    add(GREETING, "bot");
    if (!chat.msgs.length) showChips();
    chat.msgs.forEach((m) => {
      if (m.r === "user") return add(m.t, "user", m.ts);
      const el = add("", "bot", m.ts); rich(el, m.t); addCopy(el, m.t);
    });
    pinned = true; follow();
    if (!chat.msgs.length) log.scrollTop = 0;   // fresh chat: show the greeting from its first line, with the quick buttons below
  }

  // ---------- talking to the chat API (streamed newline-delimited JSON) ----------
  async function ask(message, retryEl) {
    if (btn.disabled) return;   // one question at a time
    const c = chat; // keep writing to this chat even if the reader switches away mid-answer
    const sent = Date.now();
    log.querySelectorAll(".chips").forEach((n) => n.remove());
    if (retryEl) retryEl.remove();   // retry: the question is already in the chat, only replace the failed answer
    else {
      c.msgs.push({ r: "user", t: message, ts: sent });
      if (c.title === "New chat") c.title = message.slice(0, 40);
      c.ts = sent; save();
      add(message, "user", sent);
    }
    const bot = add("", "bot", sent);
    const stopTyping = startTyping(bot);
    btn.disabled = true; hudBusy(true);
    let text = "", raf = 0;
    const paint = () => { raf = 0; if (text) { stopTyping(); rich(bot, text); follow(); } }; // batch DOM work: smooth scrolling on huge answers
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, history: c.msgs.slice(-21, -1).map((m) => ({ role: m.r === "user" ? "user" : "assistant", text: m.t })) }),
      });
      if (!res.ok) {
        let detail = "";
        try { const raw = await res.text(); try { const j = JSON.parse(raw); detail = j.message || j.error || j.detail || raw; } catch { detail = raw; } } catch {}
        detail = String(detail).replace(/\s+/g, " ").slice(0, 160);
        throw new Error("HTTP " + res.status + (detail ? " [" + detail + "]" : ""));
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      const handle = (line) => {
        if (!line.trim()) return;
        try {
          const j = JSON.parse(line);
          if (j.type === "error") throw new Error("The agent hit a problem: " + String(j.content || j.message || "unknown").slice(0, 160));
          if (j.type === "item" && typeof j.content === "string") text += j.content;
          else if (j.output) text += j.output; // non-streaming fallback
        } catch (err) { if (String(err.message).startsWith("The agent hit")) throw err; text += line; }
        if (!raf) raf = requestAnimationFrame(paint);
      };
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop();
        lines.forEach(handle);
      }
      handle(buf);
      if (raf) cancelAnimationFrame(raf);
      stopTyping();
      if (!text) throw new Error("empty answer");
      const done = Date.now();
      c.msgs.push({ r: "bot", t: text.slice(0, 20000), ts: done });
      c.ts = done; bot.dataset.time = "  ·  " + fmtTime(done);
      rich(bot, text); addCopy(bot, text); hudAnswered();
    } catch (e) {
      if (raf) cancelAnimationFrame(raf);
      stopTyping();
      bot.textContent = friendly(String(e.message || e));
      bot.title = String(e.message || e);   // the technical reason, visible on hover
      bot.classList.remove("rich"); bot.classList.add("err"); hudHurt();
      const rb = document.createElement("button"); rb.type = "button"; rb.className = "retry-btn"; rb.textContent = "↻ RETRY";
      rb.addEventListener("click", () => ask(message, bot));
      bot.appendChild(rb);
    } finally {
      btn.disabled = false; hudBusy(false);
      save(); follow();
    }
  }

  // ---------- panels: menu + history ----------
  function closePanels() {
    menu.hidden = true; hist.hidden = true;
    menuBtn.setAttribute("aria-expanded", "false"); histBtn.setAttribute("aria-expanded", "false");
    chatEl.classList.remove("menu-open");
  }
  function openPanel(panel, button) {
    const wasOpen = !panel.hidden;
    closePanels();
    if (!wasOpen) {
      panel.hidden = false; button.setAttribute("aria-expanded", "true"); chatEl.classList.add("menu-open");
    }
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const m = input.value.trim();
    if (!m) return;
    input.value = "";
    closePanels();
    ask(m);
  });

  function showCategory(name) {
    qs.textContent = "";
    MENU[name].forEach((q) => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = q;
      b.addEventListener("click", () => { closePanels(); ask(q); });
      qs.appendChild(b);
    });
    [...tabs.children].forEach((t) => t.classList.toggle("active", t.dataset.cat === name));
  }
  Object.keys(MENU).forEach((name, i) => {
    const t = document.createElement("button");
    t.type = "button"; t.textContent = name; t.dataset.cat = name; t.setAttribute("role", "tab");
    t.addEventListener("click", () => showCategory(name));
    tabs.appendChild(t);
    if (i === 0) showCategory(name);
  });
  menuBtn.addEventListener("click", () => openPanel(menu, menuBtn));

  function renderHistory() {
    hist.textContent = "";
    const top = document.createElement("button");
    top.type = "button"; top.className = "hist-new"; top.textContent = "＋ New chat";
    top.addEventListener("click", () => { chat = newChat(); render(); closePanels(); });
    hist.appendChild(top);
    store.chats.filter((c) => c.msgs.length).forEach((c) => {
      const row = document.createElement("div");
      row.className = "hist-row" + (c.id === chat.id ? " current" : "");
      const open = document.createElement("button");
      open.type = "button"; open.className = "hist-open";
      open.textContent = "💬 " + c.title + "  ·  " + fmtStamp(c.ts);
      open.addEventListener("click", () => { chat = c; store.current = c.id; save(); render(); closePanels(); });
      const del = document.createElement("button");
      del.type = "button"; del.className = "hist-del"; del.textContent = "✕"; del.title = "Delete chat";
      del.addEventListener("click", () => {
        store.chats = store.chats.filter((x) => x.id !== c.id);
        if (chat.id === c.id) { chat = store.chats[0] || newChat(); store.current = chat.id; render(); }
        save(); renderHistory();
      });
      row.append(open, del);
      hist.appendChild(row);
    });
    if (hist.children.length === 1) {
      const p = document.createElement("p"); p.className = "hist-empty"; p.textContent = "No saved chats yet — ask something! ⛏️";
      hist.appendChild(p);
    }
  }
  histBtn.addEventListener("click", () => { renderHistory(); openPanel(hist, histBtn); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closePanels(); });


  // ---------- lava pools over the ore grid (blocks are 64px; the underground tile repeats every 1536px) ----------
  const stoneEl = document.querySelector(".stone");
  const POOLS = [[4, 4, 2, 1], [12, 3, 1, 2], [19, 4, 3, 1]]; // [col,row,w,h] in blocks, matching tools/make_underground.py
  function buildLava() {
    stoneEl.querySelectorAll(".lava").forEach((n) => n.remove());
    const periods = Math.ceil(window.innerWidth / 1536) + 1;
    for (let p = 0; p < periods; p++) {
      POOLS.forEach(([c, r, w, h]) => {
        const d = document.createElement("div");
        d.className = "lava";
        d.style.cssText = `left:${p * 1536 + c * 64}px;top:${r * 64}px;width:${w * 64}px;height:${h * 64}px`;
        stoneEl.appendChild(d);
      });
    }
  }
  buildLava();
  window.addEventListener("resize", buildLava);

  // ---------- explosions: small + large (pixel particles on a canvas) ----------
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fx = document.getElementById("fx");
  const ctx = fx.getContext("2d");
  const flashEl = document.getElementById("flash");
  let parts = [], running = false;
  const groundEl = document.querySelector(".ground");
  const surfaceY = () => groundEl.getBoundingClientRect().top;   // grass line in viewport coords
  function sizeFx() { fx.width = window.innerWidth; fx.height = window.innerHeight; }
  sizeFx(); window.addEventListener("resize", sizeFx);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const snap = (v, g = 4) => Math.round(v / g) * g;
  const FIRE = ["#fff3b0", "#ffd23f", "#ff9a2b", "#e8501a", "#b3290d"];
  const SMOKE = ["#4a4a4a", "#666", "#808080", "#9a9a9a"];
  const DEBRIS = ["#5a3d27", "#7a5539", "#6b6b6b", "#8b8b8b", "#3a3a3a"];

  function boom(x, y, big) {
    const floor = Math.min(y + 6, surfaceY() + 2);   // debris/fire never sink below the grass
    const n = big ? 130 : 30, sp = big ? 11 : 6;
    for (let i = 0; i < n; i++) {                     // fire burst
      const a = rnd(0, Math.PI * 2), s = rnd(1, sp);
      parts.push({ floor, x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, g: 0.12, life: rnd(20, big ? 46 : 30), max: 46,
        size: snap(rnd(big ? 8 : 4, big ? 20 : 10)), color: pick(FIRE), shrink: true });
    }
    for (let i = 0; i < (big ? 46 : 12); i++) {       // rising smoke
      const a = rnd(0, Math.PI * 2), s = rnd(0.3, sp * 0.45);
      parts.push({ floor, x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - rnd(0.5, 1.6), g: -0.02, life: rnd(40, big ? 90 : 60), max: 90,
        size: snap(rnd(big ? 12 : 8, big ? 32 : 16)), color: pick(SMOKE), fade: true });
    }
    for (let i = 0; i < (big ? 38 : 9); i++) {        // block debris with gravity
      const a = rnd(-Math.PI, 0), s = rnd(3, sp * 1.1);
      parts.push({ floor, bounce: true, x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 0.35, life: rnd(40, 80), max: 80,
        size: snap(rnd(4, big ? 12 : 8)), color: pick(DEBRIS) });
    }
    if (big) {                                         // expanding blocky shockwave ring
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2;
        parts.push({ floor, x, y, vx: Math.cos(a) * 9, vy: Math.sin(a) * 9, g: 0, life: 16, max: 16, size: 12, color: "#ffe9a8", fade: true });
      }
      if (!reduceMotion) {
        flashEl.classList.remove("on"); void flashEl.offsetWidth; flashEl.classList.add("on");
        const shaken = document.querySelectorAll(".chat, .hero");
        shaken.forEach((el) => { el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); });
        setTimeout(() => shaken.forEach((el) => el.classList.remove("shake")), 520);
      }
    }
    if (!running) { running = true; requestAnimationFrame(stepFx); }
  }
  function stepFx() {
    ctx.clearRect(0, 0, fx.width, fx.height);
    parts = parts.filter((p) => p.life > 0);
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy; p.vy += p.g; p.vx *= 0.97; p.life--;
      if (p.floor !== undefined && p.y > p.floor) {      // hit the grass line: settle on it
        p.y = p.floor; p.vy = p.bounce ? -Math.abs(p.vy) * 0.3 : 0; p.vx *= 0.6;
      }
      const t = p.life / p.max;
      const s = p.shrink ? Math.max(4, snap(p.size * Math.min(1, t * 2))) : p.size;
      ctx.globalAlpha = p.fade ? Math.max(0, Math.min(1, t * 1.6)) : 1;
      ctx.fillStyle = p.color;
      if (p.star) { const X = snap(p.x), Y = snap(p.y); ctx.fillRect(X - 4, Y, 12, 4); ctx.fillRect(X, Y - 4, 4, 12); }
      else ctx.fillRect(snap(p.x), snap(p.y), s, s);
    }
    const gh = window.__ghosts ? window.__ghosts() : [];
    for (const g of gh) {                              // fading pixel afterimages
      g.life--;
      if (g.life > 0 && window.__cur) { const c = window.__cur(); ctx.globalAlpha = g.life / 10 * 0.28; ctx.imageSmoothingEnabled = false; ctx.drawImage(window.__ghostImg(), g.x - c.hx, g.y - c.hy, c.size, c.size); }
    }
    if (gh.length) gh.splice(0, gh.length, ...gh.filter((g) => g.life > 0));
    ctx.globalAlpha = 1;
    if (parts.length || gh.length) requestAnimationFrame(stepFx); else running = false;
  }

  // a textured meteor crashes in, then explodes where it lands
  function strike(big) {
    if (document.body.classList.contains("day")) return;       // no falling meteors in the daytime
    const surf = surfaceY();
    if (surf < 120 || surf > window.innerHeight - 20) return;  // grass line not in view -> nothing falls (never underground)
    const x = rnd(window.innerWidth * 0.08, window.innerWidth * 0.92);
    const y = surf - 6;
    const size = big ? 140 : 72, D = y + size + 40;
    // the meteor lives inside a box that ends at the grass line, so it can never be drawn below the surface
    const box = document.createElement("div");
    box.style.cssText = `position:fixed;left:0;top:0;width:100%;height:${Math.round(surf + 4)}px;overflow:hidden;pointer-events:none;z-index:6`;
    const img = document.createElement("img");
    img.src = "meteor.svg"; img.alt = ""; img.className = "strike"; img.style.width = img.style.height = size + "px";
    img.style.position = "absolute";
    img.style.left = x - 0.29 * size + "px"; img.style.top = y - 0.71 * size + "px"; // meteor head sits at ~29%,71% of the sprite
    box.appendChild(img); document.body.appendChild(box);
    const anim = img.animate(
      [{ transform: `translate(${D}px, ${-D}px)` }, { transform: "translate(0,0)" }],
      { duration: big ? 1100 : 750, easing: "ease-in" }
    );
    anim.onfinish = () => { box.remove(); boom(x, y, big); };
  }
  window.__mm = { strike, boom };   // handy for manual testing in the console
  if (!reduceMotion) {
    const later = (fn, lo, hi) => setTimeout(() => { if (!document.hidden && !document.body.classList.contains("day")) fn(); later(fn, lo, hi); }, rnd(lo, hi));
    later(() => strike(false), 6000, 11000);
    later(() => strike(true), 35000, 55000);
  }

  // ---------- custom animated cursors (pickaxe / sword / torch / meteor / arrow) ----------
  const CURSORS = {
    pickaxe: { src: "pickaxe.svg", icon: "⛏️", hx: 39, hy: 24, size: 48, spark: ["#e8ffff", "#5decf5", "#4adbe6"] },
    sword:   { src: "sword.svg",   icon: "⚔️", hx: 45, hy: 5,  size: 48, spark: ["#e8ffff", "#5decf5", "#b5b5b5"] },
    torch:   { src: "torch.svg",   icon: "🔥", hx: 24, hy: 8,  size: 48, spark: ["#fff3b0", "#ffd23f", "#ff9a2b"] },
    meteor:  { src: "meteor.svg",  icon: "☄️", hx: 14, hy: 34, size: 48, spark: ["#fff3b0", "#ff9a2b", "#e8501a"] },
    arrow:   { src: "arrow.svg",   icon: "🖱️", hx: 3,  hy: 3,  size: 48, spark: ["#ffffff", "#c6c6c6", "#8b8b8b"] },
  };
  const ORDER = Object.keys(CURSORS);
  ORDER.forEach((k) => { new Image().src = CURSORS[k].src; });   // preload so switching is instant
  if (window.matchMedia("(pointer: fine)").matches) {
    document.documentElement.classList.add("has-cursor");
    let curName = "pickaxe";
    try { const s = localStorage.getItem("mm-cursor"); if (CURSORS[s]) curName = s; } catch {}
    const pick = document.createElement("img");
    pick.alt = ""; pick.className = "pick";
    document.body.appendChild(pick);
    const cbtn = document.createElement("button");
    cbtn.type = "button"; cbtn.className = "cursor-btn"; cbtn.title = "Change cursor";
    document.body.appendChild(cbtn);

    let mx = -100, my = -100, swing = null, lastTrail = 0, lastX = 0, lastY = 0, ghosts = [], ghostImg = new Image();
    const cur = () => CURSORS[curName];
    function applyCursor() {
      const c = cur();
      pick.src = c.src; ghostImg.src = c.src;
      pick.style.width = pick.style.height = c.size + "px";
      pick.style.transformOrigin = `${c.hx}px ${c.hy}px`;
      cbtn.textContent = c.icon + " Cursor";
      try { localStorage.setItem("mm-cursor", curName); } catch {}
    }
    applyCursor();
    cbtn.addEventListener("click", () => {
      curName = ORDER[(ORDER.indexOf(curName) + 1) % ORDER.length];
      applyCursor(); place();
      for (let i = 0; i < 14; i++) addPart({ x: mx, y: my, vx: rnd(-3, 3), vy: rnd(-3, 1), g: 0.1, life: 24, max: 24, size: snap(rnd(4, 8)), color: pick_(cur().spark), shrink: true });
    });

    const place = (rot = 0) => { const c = cur(); pick.style.transform = `translate(${mx - c.hx}px, ${my - c.hy}px) rotate(${rot}deg)`; };
    const addPart = (o) => { parts.push(o); if (!running) { running = true; requestAnimationFrame(stepFx); } };
    function pick_(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

    document.addEventListener("mousemove", (e) => {
      mx = e.clientX; my = e.clientY;
      pick.classList.add("on");
      const t = e.target;
      pick.classList.toggle("hover", !!t.closest("button, a, .hist-open, .hist-del"));
      pick.classList.toggle("text", !!t.closest("input"));
      if (!swing) place();
      if (reduceMotion) return;
      const now = performance.now();
      const speed = Math.min(1, Math.hypot(mx - lastX, my - lastY) / 40);   // faster mouse = fatter trail
      lastX = mx; lastY = my;
      if (now - lastTrail < 22) return;
      lastTrail = now;
      const c = cur(), k = 1 + Math.round(speed * 3);
      for (let i = 0; i < k; i++) {
        const r = Math.random();
        if (r < 0.45) {                        // sparkles in the cursor's colours
          addPart({ x: mx + rnd(-6, 6), y: my + rnd(-6, 6), vx: rnd(-0.6, 0.6), vy: rnd(0.1, 1), g: 0.04, life: 24, max: 24,
            size: snap(rnd(4, 8)), color: pick_(c.spark), shrink: true });
        } else if (r < 0.7) {                  // rising embers
          addPart({ x: mx + rnd(-4, 4), y: my + rnd(-2, 6), vx: rnd(-0.3, 0.3), vy: rnd(-1.4, -0.4), g: -0.02, life: 30, max: 30,
            size: snap(rnd(4, 8)), color: pick_(["#fff3b0", "#ffd23f", "#ff9a2b", "#e8501a"]), shrink: true });
        } else if (r < 0.88) {                 // twinkling plus-shaped stars
          addPart({ x: mx + rnd(-10, 10), y: my + rnd(-10, 10), vx: 0, vy: 0.15, g: 0, life: 26, max: 26, size: 4, color: pick_(["#ffffff", "#ffe9a8", "#cfe8ff"]), star: true });
        } else {                               // tiny falling block crumbs
          addPart({ x: mx, y: my, vx: rnd(-1, 1), vy: rnd(0, 1), g: 0.25, life: 26, max: 26, size: 4, color: pick_(["#7a5539", "#8b8b8b", "#5f5f5f", "#4adbe6"]) });
        }
      }
      ghosts.push({ x: mx, y: my, life: 10 });                                 // pixel afterimages of the cursor
      if (ghosts.length > 5) ghosts.shift();
      if (!running) { running = true; requestAnimationFrame(stepFx); }
    });
    window.__ghosts = () => ghosts; window.__ghostImg = () => ghostImg; window.__cur = () => cur();

    document.addEventListener("mouseleave", () => pick.classList.remove("on"));
    document.addEventListener("mouseenter", () => pick.classList.add("on"));

    // click = swing + block chips
    document.addEventListener("mousedown", () => {
      if (reduceMotion) return;
      const c = cur();
      for (let i = 0; i < 9; i++) {
        const a = rnd(-Math.PI, 0.2), s = rnd(1.5, 4);
        addPart({ x: mx, y: my, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 0.3, life: rnd(18, 32), max: 32, size: snap(rnd(4, 8)), color: pick_(["#7a5539", "#8b8b8b", "#6b6b6b", "#5f5f5f", ...c.spark]) });
      }
      if (swing) swing.cancel();
      const T = (r) => `translate(${mx - c.hx}px, ${my - c.hy}px) rotate(${r}deg)`;
      swing = pick.animate([{ transform: T(0) }, { transform: T(-55), offset: 0.4 }, { transform: T(8), offset: 0.7 }, { transform: T(0) }], { duration: 240, easing: "ease-out" });
      swing.onfinish = swing.oncancel = () => { swing = null; place(); };
    });
  }


  // clicking the planted sword makes it wobble and throw sparkles
  const sword = document.getElementById("groundSword");
  sword.addEventListener("click", (e) => {
    e.stopPropagation();
    sword.classList.remove("wobble"); void sword.offsetWidth; sword.classList.add("wobble");
    if (reduceMotion) return;
    const r = sword.getBoundingClientRect();
    for (let i = 0; i < 26; i++) {
      parts.push({ x: r.left + r.width / 2 + rnd(-10, 10), y: r.top + rnd(10, r.height * 0.7), vx: rnd(-2.5, 2.5), vy: rnd(-3.5, -0.5), g: 0.12,
        life: rnd(22, 40), max: 40, size: snap(rnd(4, 8)), color: pick(["#e8ffff", "#5decf5", "#4adbe6", "#ffe27a"]), shrink: true });
    }
    if (!running) { running = true; requestAnimationFrame(stepFx); }
  });

  // ---------- Minecraft HUD: hotbar of quick questions, hearts, hunger, XP + levels, advancement toasts ----------
  const ITEMS = [
    ["sword", "Netherite Sword", "Sword PvP & enchants", "What are the best sword enchantments, and how do I win at sword PvP?"],
    ["mace", "Mace", "Smash attacks, Density & Breach", "How do I use a mace in PvP? Explain smash attacks, Density, Breach and Wind Burst."],
    ["spear", "Netherite Spear", "Jab, charge & Lunge", "How does the spear work? Explain jab vs charge attacks and the Lunge enchantment, and how Spear Mace PvP is played."],
    ["trident", "Trident", "Riptide, Loyalty & Channeling", "How do I get a trident, and what do Riptide, Loyalty and Channeling do?"],
    ["wind-charge", "Wind Charge", "Launch yourself for smashes", "How do wind charges work, and how do I use them to launch myself for mace smashes?"],
    ["elytra", "Elytra", "Gliding & fireworks", "How do I get an elytra, and how do I use it in PvP with a mace?"],
    ["totem", "Totem of Undying", "Cheat death", "How does the totem of undying work, and how should I use it in PvP?"],
    ["ender-pearl", "Ender Pearl", "Teleport & escape", "How do ender pearls work, and how do I use them in PvP?"],
    ["golden-apple", "Golden Apple", "Healing & recipe", "How do golden apples work, and how do I craft one?"],
  ];
  const hotbar = document.getElementById("hotbar"), tip = document.getElementById("tip"), toasts = document.getElementById("toasts");
  const heartsEl = document.getElementById("hearts"), foodEl = document.getElementById("food"), hudEl = document.getElementById("hud");
  const xpEl = document.getElementById("xp"), xpFill = document.getElementById("xpFill"), xpLevel = document.getElementById("xpLevel");
  let sel = -1, tipTimer = 0;
  const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

  const slots = ITEMS.map(([icon, name, sub, q], i) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "slot"; b.setAttribute("aria-label", `${name}: ${sub} (press ${i + 1})`);
    const img = document.createElement("img"); img.src = `items/${icon}.svg`; img.alt = ""; img.width = 16; img.height = 16; img.draggable = false;
    const num = document.createElement("span"); num.className = "num"; num.textContent = i + 1;
    b.append(img, num);
    b.addEventListener("mouseenter", () => showTip(i, 0));
    b.addEventListener("mouseleave", () => { if (sel !== i) hideTip(); else showTip(i, 0); });
    b.addEventListener("focus", () => showTip(i, 0));
    b.addEventListener("blur", hideTip);
    b.addEventListener("click", () => { select(i); closePanels(); explored(i); ask(q); });
    hotbar.appendChild(b);
    return b;
  });

  function showTip(i, ms) {
    const [, name, sub] = ITEMS[i];
    tip.textContent = "";
    const n = document.createElement("b"); n.textContent = name;
    const d = document.createElement("i"); d.textContent = sub;
    const h = document.createElement("u"); h.textContent = "Click, or press " + (i + 1) + " then Enter, to ask";
    tip.append(n, d, h); tip.hidden = false;
    const r = slots[i].getBoundingClientRect(), t = tip.getBoundingClientRect();
    tip.style.left = Math.max(6, Math.min(innerWidth - t.width - 6, r.left + r.width / 2 - t.width / 2)) + "px";
    tip.style.top = Math.max(6, r.top - t.height - 10) + "px";
    clearTimeout(tipTimer);
    if (ms) tipTimer = setTimeout(hideTip, ms);
  }
  function hideTip() { tip.hidden = true; clearTimeout(tipTimer); }
  function select(i) {
    sel = i;
    slots.forEach((b, k) => b.classList.toggle("sel", k === i));
  }
  // number keys pick a slot (like in the game), Enter asks about it; the mouse wheel over the hotbar scrolls through slots
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest("input, textarea, select, [contenteditable]")) return;
    if (/^[1-9]$/.test(e.key)) { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); select(+e.key - 1); showTip(+e.key - 1, 2200); }   // blur: so Enter asks the slot instead of re-clicking a focused button
    else if (e.key === "Enter" && sel >= 0 && !e.target.closest("button")) { closePanels(); explored(sel); ask(ITEMS[sel][3]); }
  });
  hotbar.addEventListener("wheel", (e) => { e.preventDefault(); const n = ((sel < 0 ? 0 : sel) + (e.deltaY > 0 ? 1 : -1) + ITEMS.length) % ITEMS.length; select(n); showTip(n, 1800); }, { passive: false });

  // hearts + hunger: ten of each; the hearts bob while FindCraft works, flash when something goes wrong and slowly regenerate
  let health = 10, lastHurt = 0;
  const heart = [], meat = [];
  for (let i = 0; i < 10; i++) {
    const h = document.createElement("i"); h.style.setProperty("--i", i); heartsEl.appendChild(h); heart.push(h);
    const f = document.createElement("i"); foodEl.appendChild(f); meat.push(f);
  }
  const paintHealth = () => { heart.forEach((h, i) => h.classList.toggle("off", i >= health)); heartsEl.setAttribute("aria-label", `Health ${health} of 10`); };
  paintHealth();
  function hudBusy(on) { heartsEl.classList.toggle("regen", on); }
  function hudHurt() {
    lastHurt = Date.now();
    if (health > 2) { health--; paintHealth(); const h = heart[health]; h.classList.remove("hurt"); void h.offsetWidth; h.classList.add("hurt"); }
    hudEl.classList.remove("hurt"); void hudEl.offsetWidth; hudEl.classList.add("hurt");
  }
  setInterval(() => { if (health < 10 && !btn.disabled && Date.now() - lastHurt > 9000) { health++; paintHealth(); } }, 3000);   // regenerates a heart every few seconds, after a short calm

  // XP: every answer is XP; level n needs n+3 answers
  let xp = lsGet("fc-xp", 0);
  const levelOf = (n) => { let l = 0, need = 3; while (n >= need) { n -= need; l++; need = 3 + l; } return [l, n / need]; };
  function paintXp(flash) {
    const [l, frac] = levelOf(xp);
    xpFill.style.width = Math.round(frac * 100) + "%"; xpLevel.textContent = l; xpEl.setAttribute("aria-valuenow", Math.round(frac * 100));
    if (flash) { xpEl.classList.remove("levelup"); void xpEl.offsetWidth; xpEl.classList.add("levelup"); }
    return l;
  }
  paintXp(false);
  const adv = new Set(lsGet("fc-adv", []));
  function toast(title, text, icon) {
    const t = document.createElement("div"); t.className = "toast";
    const ic = document.createElement("div"); ic.className = "ic"; const im = document.createElement("img"); im.src = `items/${icon}.svg`; im.alt = ""; ic.appendChild(im);
    const body = document.createElement("div"); const b = document.createElement("b"); b.textContent = title; const sp = document.createElement("span"); sp.textContent = text; body.append(b, sp);
    t.append(ic, body); toasts.appendChild(t);
    setTimeout(() => t.remove(), 4900);
  }
  function achieve(id, text, icon) { if (adv.has(id)) return; adv.add(id); lsSet("fc-adv", [...adv]); toast("Advancement Made!", text, icon); }
  const seen = new Set();
  function explored(i) { seen.add(i); if (seen.size === ITEMS.length) achieve("hotbar", "Fully Loaded", "elytra"); }
  function hudAnswered() {
    const before = levelOf(xp)[0];
    xp++; lsSet("fc-xp", xp);
    const after = paintXp(true);
    if (after > before) toast("Level Up!", "You reached level " + after, "totem");
    achieve("first", "Hello, Miner!", "sword");
  }

  // the planted mace smashes (wind-burst ring + shake) and the trident calls lightning
  const maceEl = document.getElementById("groundMace"), tridentEl = document.getElementById("groundTrident");
  function shakeScene() {
    const shaken = document.querySelectorAll(".chat, .hero");
    shaken.forEach((el) => { el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); });
    setTimeout(() => shaken.forEach((el) => el.classList.remove("shake")), 520);
  }
  maceEl.addEventListener("click", (e) => {
    e.stopPropagation();
    maceEl.classList.remove("smash"); void maceEl.offsetWidth; maceEl.classList.add("smash");
    if (reduceMotion) return;
    setTimeout(() => {                                          // impact: ring of wind + dust along the grass
      const r = maceEl.getBoundingClientRect(), x = r.left + r.width / 2, y = surfaceY() - 2;
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        parts.push({ x, y, vx: Math.cos(a) * 8, vy: Math.sin(a) * 2.6 - 0.8, g: 0.04, life: 20, max: 20, size: 8, color: pick(["#ffffff", "#dff4ff", "#9fd8f0"]), fade: true });
      }
      for (let i = 0; i < 14; i++) parts.push({ floor: y + 4, bounce: true, x: x + rnd(-14, 14), y, vx: rnd(-3, 3), vy: rnd(-6, -2), g: 0.35, life: rnd(30, 60), max: 60, size: snap(rnd(4, 8)), color: pick(["#5fa83a", "#7a5539", "#8b5a2b"]) });
      shakeScene();
      if (!running) { running = true; requestAnimationFrame(stepFx); }
    }, 380);
  });
  tridentEl.addEventListener("click", (e) => {
    e.stopPropagation();
    tridentEl.classList.remove("zap"); void tridentEl.offsetWidth; tridentEl.classList.add("zap");
    setTimeout(() => tridentEl.classList.remove("zap"), 720);
    if (reduceMotion) return;
    const r = tridentEl.getBoundingClientRect(), x = r.left + r.width / 2, tipY = Math.max(0, r.top);
    let cx = x + rnd(-30, 30);
    for (let y = 0; y < tipY; y += 10) {                        // a jagged bolt from the sky to the tip (Channeling)
      cx += rnd(-12, 12) + (x - cx) * 0.08;
      parts.push({ x: cx, y, vx: 0, vy: 0, g: 0, life: rnd(8, 14), max: 14, size: 8, color: pick(["#ffffff", "#fff3a0", "#bff3ff"]), fade: true });
    }
    for (let i = 0; i < 22; i++) parts.push({ x, y: tipY, vx: rnd(-3, 3), vy: rnd(-4, 0.5), g: 0.15, life: rnd(14, 30), max: 30, size: snap(rnd(4, 8)), color: pick(["#fff3a0", "#bff3ff", "#35c4b0"]), shrink: true });
    flashEl.classList.remove("on"); void flashEl.offsetWidth; flashEl.classList.add("on");
    if (!running) { running = true; requestAnimationFrame(stepFx); }
  });

  // ---------- living world: splash text, live version label, clickable mobs ----------
  const SPLASHES = ["Ask anything!", "Spear mace PvP!", "Also try Terraria!", "Don't dig straight down!", "Punch a tree!", "Sssss... boom!", "Now with a hotbar!", "Lunge III!", "Mace smash!",
    "Deep Freeze is out!", "Snowballs push players now!", "Creeper? Aw man!", "100% pixels!", "The Sift is coming!", "Mending or bust!", "Unofficial and proud!", "Trident: Riptide!", "Wind charge jump!", "Beware the frostbite!"];
  const splashEl = document.getElementById("splash"), verLabel = document.getElementById("verLabel");
  splashEl.textContent = pick(SPLASHES);
  fetch("/api/version").then((r) => (r.ok ? r.json() : null)).then((v) => {
    if (!v || !v.release) return;
    verLabel.textContent = "up to date with Minecraft " + v.release;
    if (Math.random() < 0.5) splashEl.textContent = v.release + " is out!";
  }).catch(() => {});

  document.querySelectorAll(".mob").forEach((m) => {
    m.addEventListener("click", (e) => {
      e.stopPropagation();
      const kind = m.dataset.kind, r = m.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height * 0.4;
      if (kind === "creeper") {                                  // hisss... then BOOM, and it respawns a while later
        if (m.classList.contains("swell") || m.classList.contains("gone")) return;
        m.classList.add("swell");
        setTimeout(() => {
          m.classList.remove("swell"); m.classList.add("gone");
          boom(x, y, false); if (!reduceMotion) shakeScene();
          setTimeout(() => m.classList.remove("gone"), 9000);
        }, reduceMotion ? 0 : 800);
        return;
      }
      m.classList.remove("hop"); void m.offsetWidth; m.classList.add("hop");
      setTimeout(() => m.classList.remove("hop"), 600);
      if (reduceMotion) return;
      for (let i = 0; i < 9; i++) parts.push({ x: x + rnd(-16, 16), y: y - 10, vx: rnd(-0.8, 0.8), vy: rnd(-2.8, -1.2), g: 0.04, life: 36, max: 36, size: 8,
        color: kind === "zombie" ? pick(["#5e9c4a", "#3a5a2a"]) : pick(["#ff4d6d", "#ff8fa3", "#ff2b4d"]), shrink: true });
      if (!running) { running = true; requestAnimationFrame(stepFx); }
    });
  });

  // click empty sky/background = small boom; click the logo = BIG boom
  document.addEventListener("click", (e) => {
    if (e.target.closest("button, input, .log, .menu, .composer, .clock")) return;
    if (e.clientY > surfaceY()) return;                       // no explosions underground
    boom(e.clientX, e.clientY, !!e.target.closest(".logo"));
  });

  // navy night sky -> sky blue day after 60 seconds
  setTimeout(() => document.body.classList.add("day"), 60000);

  // clock: local time, icon follows the sky
  const clockTime = document.getElementById("clockTime");
  const clockIcon = document.getElementById("clockIcon");
  function tick() {
    clockTime.textContent = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    clockIcon.textContent = document.body.classList.contains("day") ? "☀️" : "🌙";
  }
  tick(); setInterval(tick, 1000);

  render();
})();
