// FindCraft's lookup tools: any Minecraft wiki (vanilla, Fandom, wiki.gg, Miraheze), Modrinth (mods, packs, shaders), official version data and live server status.
const UA = { "User-Agent": "FindCraft/1.0 (Minecraft Q&A site)" };
const MAX_PAGE_CHARS = 9000;
// Groq's free tier allows only 8,000 tokens/minute, so send it less page text (recipes come first, so they survive). FINDCRAFT_PAGE_CHARS overrides.
const pageChars = () => Number(process.env.FINDCRAFT_PAGE_CHARS) || (process.env.GROQ_API_KEY || /groq\.com/.test(process.env.LLM_BASE_URL || "") ? 4500 : MAX_PAGE_CHARS);   // keep tool results small: cheaper, faster, and plenty for a short answer

// only wikis on these hosts can be queried (the model supplies the host, so it must be allowlisted)
const WIKI_HOST = /^(minecraft\.wiki|[a-z0-9][a-z0-9-]{0,60}\.(fandom\.com|wiki\.gg|miraheze\.org))$/i;
const KINDS = ["mod", "resourcepack", "shader", "modpack", "datapack", "plugin"];

const tool = (name, description, properties, required) => ({
  name, description, eager_input_streaming: true,
  input_schema: { type: "object", properties, required, additionalProperties: false },
});
const wikiProp = { type: "string", description: "Wiki host, default \"minecraft.wiki\" (official vanilla wiki). Others look like \"lifesteal.fandom.com\", \"hypixel-skyblock.fandom.com\" or \"something.wiki.gg\". If you do not know a community's wiki host, use web_search to find it first." };

exports.TOOLS = [
  tool("search_minecraft", "BEST FIRST STEP for almost any Minecraft question (recipes, mobs, blocks, mechanics, commands, versions, lore, SMPs). Searches the official Minecraft Wiki, the Fandom Minecraft wiki AND the maintainer's taught notes at once, and includes exact crafting grids. Then use get_wiki_page for full details if needed.",
    { query: { type: "string", description: "What to look up, e.g. \"anvil recipe\" or \"how does Unbreaking work\"" } }, ["query"]),
  tool("search_wiki", "Search a Minecraft-related wiki by keyword. Returns matching article titles with short summaries. Works for the official wiki (minecraft.wiki, the default) and for community wikis (SMPs, servers, mods, modpacks) on fandom.com, wiki.gg or miraheze.org.",
    { query: { type: "string", description: "What to search for" }, wiki: wikiProp }, ["query"]),
  tool("get_wiki_page", "Fetch the plain-text content of one wiki page by its exact title (use a title returned by search_wiki).",
    { title: { type: "string", description: "Exact page title, e.g. \"Diamond Ore\" or \"Heart\"" }, wiki: wikiProp }, ["title"]),
  tool("search_modrinth", "Search Modrinth for mods, resource packs, shaders, modpacks and datapacks. Returns name, summary, downloads, supported loaders/versions and the slug to use with get_modrinth_project.",
    { query: { type: "string", description: "Mod / pack name or topic" }, kind: { type: "string", enum: KINDS, description: "Optional filter by project type" } }, ["query"]),
  tool("get_modrinth_project", "Get details for one Modrinth project by slug: description, supported Minecraft versions and loaders, downloads, categories and links.",
    { slug: { type: "string", description: "Project slug from search_modrinth, e.g. \"sodium\"" } }, ["slug"]),
  tool("minecraft_versions", "Official, live Mojang version data: the latest release, the newest snapshot / pre-release / release candidate, recent versions with dates, and a Minecraft Wiki summary of what a version adds. Use it for 'what is the latest version / snapshot', \"what's new in 26.4\" and 'when did X come out'. Always use it before saying which version is newest.",
    { version: { type: "string", description: "Optional version id such as \"26.4\", \"26.4.1\", \"26.4-snapshot-5\", \"26.4 pre-release 1\" or \"1.21.4\". Omit for the latest release and newest snapshot." } }, []),
  tool("server_status", "Live status of a public Minecraft server (Java or Bedrock): online/offline, player count, version, MOTD. Use for 'is <server> online' questions (e.g. \"mc.hypixel.net\").",
    { host: { type: "string", description: "Server address, e.g. \"mc.hypixel.net\" or \"play.example.com:25565\"" }, edition: { type: "string", enum: ["java", "bedrock"], description: "Default java" } }, ["host"]),
];

// Anthropic-hosted tools: live web search + page reading (SMP lore, servers, YouTubers, news, anything the wikis miss)
exports.serverTools = (model) => {
  const modern = !/haiku/i.test(model);   // dynamic-filtering variants are not offered on Haiku
  return [
    { type: modern ? "web_search_20260209" : "web_search_20250305", name: "web_search", max_uses: 3 },
    { type: modern ? "web_fetch_20260209" : "web_fetch_20250910", name: "web_fetch", max_uses: 2, max_content_tokens: 12000 },
  ];
};

async function getJson(url) {
  const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(9000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  try { return JSON.parse(await res.text()); } catch { throw new Error("the site did not answer with wiki data"); }
}
// MediaWiki API: most wikis serve /api.php, some (wiki.gg, Miraheze) serve /w/api.php
async function mediawiki(host, params) {
  let first;
  for (const base of [`https://${host}/api.php`, `https://${host}/w/api.php`]) {
    const url = new URL(base);
    Object.entries({ action: "query", format: "json", ...params }).forEach(([k, v]) => url.searchParams.set(k, v));
    try { return await getJson(url); } catch (e) { first = first || e; }
  }
  throw new Error(`${host}: ${first.message} (that wiki may not exist - check the host with web_search)`);
}
const str = (v, max) => (typeof v === "string" && v.trim() && v.length <= max ? v.trim() : null);   // tool input is model output: validate it
const strip = (s) => String(s || "").replace(/<[^>]+>/g, "").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const cleanWikitext = (s) => String(s)
  .replace(/<gallery[\s\S]*?<\/gallery>/gi, "").replace(/<!--[\s\S]*?-->/g, "").replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/gi, "")
  .replace(/\[\[(?:File|Image|Category):[^\]]*\]\]/gi, "").replace(/\[\[([^\]|]*)\|([^\]]*)\]\]/g, "$2").replace(/\[\[([^\]]*)\]\]/g, "$1")
  .replace(/'{2,}/g, "").replace(/<[^>]+>/g, "").replace(/\n{3,}/g, "\n\n").trim();
const bad = (text) => ({ isError: true, text });
const pickWiki = (v) => { const h = (v == null || v === "" ? "minecraft.wiki" : String(v)).toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, ""); return WIKI_HOST.test(h) ? h : null; };

const FILLER = /\b(how|do|does|did|i|you|me|to|a|an|the|for|in|of|on|about|tell|explain|exactly|actually|make|made|craft|crafting|recipe|recipes|get|obtain|minecraft|exact|layout|what|whats|is|are|need|ingredients?|work|works)\b/g;
const keywords = (q) => q.toLowerCase().replace(/crafting table/g, "crafting_table").replace(FILLER, " ").replace(/[^a-z0-9_' -]/g, " ").replace(/\s+/g, " ").trim().replace(/crafting_table/g, "crafting table");
exports.keywords = (q) => keywords(q);
const RECIPE_INTENT = /\b(craft|crafting|recipe|recipes|make|made|smelt|brew|cook|ingredients?|build)\b/i;

async function searchWiki(input, opts = {}) {
  const q = str(input && input.query, 200); if (!q) return bad("invalid input: 'query' must be a short non-empty string");
  const host = pickWiki(input.wiki); if (!host) return bad("that wiki host is not allowed; use minecraft.wiki or a *.fandom.com / *.wiki.gg / *.miraheze.org host");
  let pages = [];
  try {
    const d = await mediawiki(host, { generator: "search", gsrsearch: q, gsrlimit: 5, prop: "extracts", explaintext: 1, exintro: 1 });
    pages = Object.values((d.query && d.query.pages) || {}).sort((a, b) => (a.index || 0) - (b.index || 0)).map((p) => ({ title: p.title, text: (p.extract || "").trim().slice(0, 500) }));
  } catch {}
  if (!pages.length || pages.some((p) => !p.text)) {          // empty/missing intros: fill from the wiki's own search snippets
    const d = await mediawiki(host, { list: "search", srsearch: q, srlimit: 5, srprop: "snippet" });
    const hits = (d.query && d.query.search) || [];
    const snip = new Map(hits.map((h) => [h.title, strip(h.snippet)]));
    if (!pages.length) pages = hits.map((h) => ({ title: h.title, text: strip(h.snippet) }));
    else pages.forEach((p) => { if (!p.text) p.text = snip.get(p.title) || ""; });
  }
  if (!pages.length) return { text: `No results for "${q}" on ${host}.` };
  // weaker models often answer straight from search results, so attach the top hit's recipes (crafting questions are the most common)
  let top = "", best = pages[0];
  if (opts.noRecipes) return { text: pages.slice(0, opts.limit || 5).map((p) => `# ${p.title}\n${p.text}`).join("\n\n") };
  const core = keywords(q);
  const wikitextOf = async (title) => {
    const d = await mediawiki(host, { titles: title, prop: "revisions", rvprop: "content", rvslots: "main", redirects: 1 });
    const pg = Object.values((d.query && d.query.pages) || {})[0];
    const r = pg && pg.revisions && pg.revisions[0];
    return { title: pg && pg.title, text: r && ((r.slots && r.slots.main && (r.slots.main["*"] || r.slots.main.content)) || r["*"]) };
  };
  try {
    const cands = [];   // the item the user named, if a page with exactly that title exists (e.g. "golden apple" -> "Golden Apple")
    if (core && core.split(" ").length <= 4) cands.push(core.replace(/\b\w/g, (c) => c.toUpperCase()), core.charAt(0).toUpperCase() + core.slice(1));
    for (const c of [...new Set(cands)]) { const w = await wikitextOf(c); const r = w.text && recipes(w.text); if (r) { top = r; best = { title: w.title }; break; } }
    if (!top) {   // otherwise the best-matching search hit
      best = pages.find((p) => p.title.toLowerCase() === core) || pages.find((p) => core && p.title.toLowerCase().includes(core) && !/^(Java|Bedrock) Edition /i.test(p.title))
        || (RECIPE_INTENT.test(opts.recipeQuery || q) ? pages.find((p) => !/^(Java|Bedrock) Edition |^Crafting$/i.test(p.title)) : null);   // never attach an unrelated page's recipe
      top = best ? recipes((await wikitextOf(best.title)).text) : "";
      best = best || pages[0];
    }
  } catch {}
  return { text: (top ? `${best.title} - ${top}` : "") + pages.map((p) => `# ${p.title}\n${p.text}`).join("\n\n") };
}

// Recipes live in templates ({{Crafting|A1=..|Output=..}}) that plain-text extracts drop, so models guessed them.
// Turn them into readable grids. Columns A-C, rows 1-3.
const RECIPE = /\{\{\s*(Crafting|Smelting|Stonecutting|Smithing|Brewing)\s*(\|(?:[^{}]|\{[^{}]*\})*?)\}\}/g;   // allows single {Any Planks} braces inside a recipe
const OLD_SECTIONS = /^==\s*(History|Development|Trivia|Gallery|Issues|Data history|References)\b/im;   // old/removed recipes live here
function recipes(wikitext) {
  const out = new Set();
  let src = String(wikitext || ""); const cut = src.search(OLD_SECTIONS); if (cut > 0) src = src.slice(0, cut);
  for (const [, kind, body] of src.matchAll(RECIPE)) {
    const a = {}, loose = [];
    for (const part of body.split("|").slice(1)) {
      const i = part.indexOf("=");
      if (i > 0) a[part.slice(0, i).trim()] = part.slice(i + 1).trim().replace(/[{}]/g, ""); else if (part.trim()) loose.push(part.trim().replace(/[{}]/g, ""));
    }
    if (!a.Output) continue;
    if (kind === "Crafting" && loose.length) { out.add(`Crafting (shapeless, any layout) -> ${a.Output}: ${loose.join(" + ")}`); continue; }
    if (kind === "Crafting") {
      const grid = [1, 2, 3].map((r) => ["A", "B", "C"].map((c) => a[c + r] || ""));
      if (!grid.some((row) => row.some(Boolean))) continue;
      const counts = {};
      grid.flat().filter(Boolean).forEach((x) => (counts[x] = (counts[x] || 0) + 1));
      const total = Object.entries(counts).map(([k, n]) => `${n} ${k}`).join(" + ");
      const lines = a.shapeless ? [] : grid.map((row, i) => `  ${["top", "middle", "bottom"][i]} row: ${row.map((x) => x || "(empty)").join(", ")}`);
      // tiered recipes (e.g. spears): outputs and one slot's materials are parallel lists -> pair them up so nothing has to be guessed
      let pairs = "";
      const outs = a.Output.split(";").map((x) => x.trim()), varSlot = grid.flat().find((x) => x.includes(";") && x.split(";").length === outs.length);
      if (outs.length > 1 && varSlot) pairs = "\n  PER VARIANT (material goes in the marked slot): " + varSlot.split(";").map((m, i) => `${outs[i]} = ${m.trim()}`).join(", ");
      out.add(`Crafting${a.shapeless ? " (shapeless, any layout)" : ""} -> ${a.Output}${pairs}\n  TOTAL INGREDIENTS: ${total}${lines.length ? "\n" + lines.join("\n") : ""}`);
    } else {
      out.add(`${kind} -> ${a.Output}: ` + (loose.length ? loose.join(" + ") + " " : "") + Object.entries(a).filter(([k]) => !/^(Output|type|ignoreusage|name|nocat)$/i.test(k)).map(([k, v]) => `${k}=${v}`).join(", "));
    }
    if (out.size >= 4) break;
  }
  return out.size ? `RECIPES (exact, from the wiki; "a; b" = either item; the total is how many items in all):\n${[...out].join("\n")}\n\n` : "";
}

async function getWikiPage(input) {
  const t = str(input && input.title, 200); if (!t) return bad("invalid input: 'title' must be a short non-empty string");
  const host = pickWiki(input.wiki); if (!host) return bad("that wiki host is not allowed; use minecraft.wiki or a *.fandom.com / *.wiki.gg / *.miraheze.org host");
  const [ex, raw] = await Promise.all([
    mediawiki(host, { titles: t, prop: "extracts", explaintext: 1, redirects: 1 }).catch(() => ({})),
    mediawiki(host, { titles: t, prop: "revisions", rvprop: "content", rvslots: "main", redirects: 1 }).catch(() => ({})),
  ]);
  const rawPage = Object.values((raw.query && raw.query.pages) || {})[0];
  const rev = rawPage && rawPage.revisions && rawPage.revisions[0];
  const wikitext = rev && ((rev.slots && rev.slots.main && (rev.slots.main["*"] || rev.slots.main.content)) || rev["*"]);
  let page = Object.values((ex.query && ex.query.pages) || {})[0];
  let text = page && page.extract;
  if (!text) { page = rawPage; text = wikitext && cleanWikitext(wikitext); }   // no extracts support: use raw wikitext
  if (!page || page.missing !== undefined || !text) return bad(`No page titled "${t}" on ${host}. Try search_wiki first.`);
  text = recipes(wikitext) + text;
  return { text: `# ${page.title} (${host})\n${text.length > pageChars() ? text.slice(0, pageChars()) + "\n[...page truncated]" : text}` };
}

async function searchModrinth(input) {
  const q = str(input && input.query, 120); if (!q) return bad("invalid input: 'query' must be a short non-empty string");
  const url = new URL("https://api.modrinth.com/v2/search");
  url.searchParams.set("query", q); url.searchParams.set("limit", "5");
  if (input.kind && KINDS.includes(input.kind)) url.searchParams.set("facets", JSON.stringify([[`project_type:${input.kind}`]]));
  const d = await getJson(url);
  if (!d.hits || !d.hits.length) return { text: `No Modrinth results for "${q}".` };
  return { text: d.hits.map((h) => `# ${h.title} (slug: ${h.slug}, ${h.project_type})\n${h.description}\nby ${h.author} | ${h.downloads} downloads | loaders: ${(h.categories || []).join(", ")} | latest MC: ${h.latest_version || (h.versions || []).slice(-1)[0] || "?"}`).join("\n\n") };
}

async function getModrinthProject(input) {
  const slug = str(input && input.slug, 80); if (!slug || !/^[A-Za-z0-9_.-]+$/.test(slug)) return bad("invalid input: 'slug' must be a Modrinth slug like \"sodium\"");
  const p = await getJson(`https://api.modrinth.com/v2/project/${encodeURIComponent(slug)}`);
  const body = String(p.body || "").replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/<[^>]+>/g, "").trim();
  return { text: [`# ${p.title} (${p.project_type})`, p.description, `downloads: ${p.downloads} | followers: ${p.followers} | updated: ${String(p.updated).slice(0, 10)}`,
    `loaders: ${(p.loaders || []).join(", ")} | Minecraft versions: ${(p.game_versions || []).slice(-8).join(", ")}`, `categories: ${(p.categories || []).join(", ")}`,
    p.source_url ? `source: ${p.source_url}` : "", `page: https://modrinth.com/${p.project_type}/${p.slug}`, "", body.slice(0, 3500)].filter((x) => x !== "").join("\n") };
}

let manifest = { data: null, at: 0 };
const d10 = (v) => String(v.releaseTime).slice(0, 10);
// "26.4 snapshot 5" / "26.4 pre-release 2" / "26.4 rc 1" -> the real id ("26.4-snapshot-5", "26.4-pre-2", "26.4-rc-2")
function normalizeVersion(v) {
  const t = String(v || "").trim().toLowerCase();
  const m = t.match(/^(\d{2}\.\d+(?:\.\d+)?|1\.\d+(?:\.\d+)?)[\s_-]*(snapshot|pre[\s-]?release|pre|release[\s-]?candidate|rc)[\s_-]*(\d+)$/);
  if (!m) return t;
  const kind = /^snap/.test(m[2]) ? "snapshot" : /^pre/.test(m[2]) ? "pre" : "rc";
  return `${m[1]}-${kind}-${m[3]}`;
}
exports.normalizeVersion = normalizeVersion;
// first chars of a version's wiki page (its summary sentence, then the start of "Additions")
async function versionBlurb(id, chars) {
  try {
    const d = await mediawiki("minecraft.wiki", { titles: `Java Edition ${id}`, prop: "extracts", explaintext: 1, redirects: 1, exchars: chars });
    const pg = Object.values((d.query && d.query.pages) || {})[0];
    return pg && pg.extract ? pg.extract.replace(/\n{3,}/g, "\n\n").trim() : "";
  } catch { return ""; }
}
exports.latestVersion = async () => {   // small JSON for the site's "up to date" label
  if (!manifest.data || Date.now() - manifest.at > 600e3) manifest = { data: await getJson("https://piston-meta.mojang.com/mc/game/version_manifest_v2.json"), at: Date.now() };
  const vs = manifest.data.versions, rel = vs.find((x) => x.type === "release"), top = vs[0];
  return { release: rel.id, releasedAt: d10(rel), newest: { id: top.id, type: top.type, date: d10(top) } };
};
async function minecraftVersions(input) {
  if (!manifest.data || Date.now() - manifest.at > 600e3) manifest = { data: await getJson("https://piston-meta.mojang.com/mc/game/version_manifest_v2.json"), at: Date.now() };
  const m = manifest.data, vs = m.versions;
  const wantRaw = str(input && input.version, 60), want = wantRaw && !/^(latest|newest|current)$/i.test(wantRaw) ? normalizeVersion(wantRaw) : null;
  if (want) {
    const v = vs.find((x) => x.id.toLowerCase() === want);
    if (!v) return bad(`No official version "${wantRaw}". Use the exact id, e.g. 26.4, 26.4.1, 26.4-snapshot-5, 26.4-pre-1 or 26.4-rc-1.`);
    const blurb = await versionBlurb(v.id, 2600);
    return { text: `${v.id}: ${v.type === "release" ? "release" : "snapshot/pre-release/release candidate"}, released ${d10(v)} (Mojang's official list).${blurb ? "\nMinecraft Wiki summary:\n" + blurb : ""}` };
  }
  const latest = vs.find((x) => x.type === "release"), newest = vs[0];
  const rel = vs.filter((x) => x.type === "release").slice(0, 8).map((x) => `${x.id} (${d10(x)})`);
  const tests = vs.filter((x) => x.type !== "release").slice(0, 6).map((x) => `${x.id} (${d10(x)})`);
  const parent = /^\d{2}\.\d+\.\d+$/.test(latest.id) ? latest.id.replace(/\.\d+$/, "") : null;   // hotfix 26.4.1 -> drop 26.4
  const [b1, b2] = await Promise.all([versionBlurb(latest.id, 1500), parent ? versionBlurb(parent, 1700) : ""]);
  const lines = [`LATEST RELEASE: ${latest.id} (released ${d10(latest)})`,
    newest.type === "release" ? `No newer snapshot or pre-release exists yet: the newest build overall is the release ${newest.id}.` : `NEWEST TEST BUILD (after the latest release): ${newest.id} (${d10(newest)})`,
    `Recent releases: ${rel.join(", ")}`, `Recent test builds (snapshots, pre-releases, release candidates): ${tests.join(", ")}`];
  if (b1) lines.push(`\nMinecraft Wiki summary of ${latest.id}:\n${b1}`);
  if (b2) lines.push(`\nThe game drop it belongs to (${parent}):\n${b2}`);
  return { text: lines.join("\n") };
}

const SERVER_HOST = /^[a-z0-9]([a-z0-9.-]{0,250})(:\d{1,5})?$/i;
async function serverStatus(input) {
  const host = str(input && input.host, 255); if (!host || !SERVER_HOST.test(host)) return bad("invalid input: 'host' must look like mc.example.com or mc.example.com:25565");
  const bedrock = input.edition === "bedrock";
  let d = await getJson(`https://api.mcsrvstat.us/${bedrock ? "bedrock/" : ""}3/${encodeURIComponent(host)}`).catch(() => ({}));
  if (!d.online) {                                                   // second opinion from another checker before saying anything negative
    const m = await getJson(`https://api.mcstatus.io/v2/status/${bedrock ? "bedrock" : "java"}/${encodeURIComponent(host)}`).catch(() => null);
    if (m && m.online) d = { online: true, players: m.players, version: m.version && m.version.name_clean, software: m.software, motd: { clean: m.motd && m.motd.clean ? [m.motd.clean] : [] } };
  }
  if (!d.online) return { text: `COULD NOT VERIFY ${host}: two status checkers got no reply. That does NOT prove it is down: big networks (like Hypixel) often block or rate-limit these checks. Do not say it is offline; say you could not verify and suggest the server's own website or status page.` };
  const motd = d.motd && d.motd.clean ? d.motd.clean.join(" ") : "";
  return { text: `${host} is ONLINE | players ${d.players ? d.players.online + "/" + d.players.max : "?"} | version: ${(d.version || "?")} | software: ${d.software || "?"}${motd ? "\nMOTD: " + motd : ""}` };
}

// One call = official wiki + Fandom + taught notes, in parallel (fewer AI round-trips = faster answers, and lessons are never skipped)
const knowledge = require("./knowledge");
async function searchMinecraft(input) {
  const q = str(input && input.query, 200); if (!q) return bad("invalid input: 'query' must be a short non-empty string");
  const kw = keywords(q) || q;   // "what does the Mending enchantment do" -> "mending enchantment"
  const [off, fan] = await Promise.allSettled([
    searchWiki({ query: kw, wiki: "minecraft.wiki" }, { recipeQuery: q }),
    searchWiki({ query: kw, wiki: "minecraft.fandom.com" }, { noRecipes: true, limit: 3 }),
  ]);
  const taught = knowledge.search(q);
  // community topics: also search that community's own wiki (hosts verified in knowledge/core-wikis.md)
  const HINTS = [[/lifesteal/i, "lifesteal.fandom.com"], [/dream ?smp|dsmp/i, "dreamsmp.fandom.com"], [/skyblock/i, "hypixel-skyblock.fandom.com"], [/hypixel/i, "hypixel.fandom.com"], [/bedwars/i, "bedwars.fandom.com"], [/dungeons/i, "minecraftdungeons.fandom.com"], [/legends/i, "minecraft-legends.fandom.com"], [/\bearth\b/i, "minecraft-earth.fandom.com"], [/\bftb\b|feed the beast/i, "ftb.fandom.com"], [/\bcreate\b.*\bmod\b|\bcreate mod\b/i, "create.fandom.com"], [/wynncraft/i, "wynncraft.wiki.gg"]];
  const hosts = [...new Set(HINTS.filter(([re]) => re.test(q)).map(([, h]) => h))].slice(0, 2);
  const community = await Promise.allSettled(hosts.map((h) => searchWiki({ query: kw, wiki: h }, { noRecipes: true, limit: 3 })));
  const parts = [];
  community.forEach((c, i) => { if (c.status === "fulfilled" && !c.value.isError && !/^No results/.test(c.value.text)) parts.push(`== COMMUNITY WIKI (${hosts[i]}) ==\n` + c.value.text.slice(0, 2200)); });
  if (taught.length) parts.push("== TAUGHT NOTES (maintainer-written; trust these first) ==\n" + taught.map((c) => `[${c.head}] ${c.text}`).join("\n---\n"));
  if (off.status === "fulfilled" && !off.value.isError) parts.push("== OFFICIAL WIKI (minecraft.wiki) ==\n" + off.value.text);
  if (fan.status === "fulfilled" && !fan.value.isError && !/^No results/.test(fan.value.text)) parts.push("== FANDOM (minecraft.fandom.com) ==\n" + fan.value.text.slice(0, 1600));
  return parts.length ? { text: parts.join("\n\n") } : bad(`No results for "${q}" on the Minecraft wikis. Say so, and answer from what you know, marked as unverified.`);
}

const IMPL = { search_minecraft: searchMinecraft, search_wiki: searchWiki, get_wiki_page: getWikiPage, search_modrinth: searchModrinth, get_modrinth_project: getModrinthProject, minecraft_versions: minecraftVersions, server_status: serverStatus };
exports.runTool = async function runTool(name, input) {
  const fn = IMPL[name];
  if (!fn) return bad(`unknown tool ${name}`);
  try { return await fn(input || {}); }
  catch (e) { return bad(`The lookup failed (${String((e && e.message) || e)}). Say so, and answer from what you know, marked as unverified.`); }
};
