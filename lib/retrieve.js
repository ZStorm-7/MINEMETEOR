// Look first, then ask the AI ONCE. For a real question the server runs the right lookup(s) itself and hands the results to the AI,
// instead of the AI spending a whole round-trip (and the tool definitions, ~1k tokens) just to ask for them. That is faster, uses about
// half the free-tier tokens (Groq allows only 8,000 per minute), and removes "the AI guessed instead of looking" from the picture.
const { runTool, keywords, normalizeVersion } = require("./wiki");

const SMALL_TALK = /^(hi|hello|hey|yo|sup|thanks|thank you|thx|ok|okay|lol|cool|nice|good (morning|night|evening))\b/i;
const HOST = /\b((?:[a-z0-9-]+\.)+(?:net|com|org|gg|io|xyz|me|co|us|eu|tv|club|fun|pro|world|games|network)(?::\d{2,5})?)\b/i;   // mc.hypixel.net
// a version mentioned in plain words: 26.4, 26.4.1, 1.21.4, "26.4 snapshot 5", "26.4-pre-1", "26.4 release candidate 2", 24w14a
const VERSION_ID = /\b((?:2\d\.\d{1,2}(?:\.\d{1,2})?|1\.\d{1,2}(?:\.\d{1,2})?)(?:[\s_-]*(?:snapshot|pre[\s-]?release|pre|release[\s-]?candidate|rc)[\s_-]*\d+)?|\d{2}w\d{2}[a-z])\b/i;
const VERSION_CUE = /\b(what'?s|what is|what are|new|change[sd]?|changelog|add(s|ed)?|features?|include[sd]?|release[sd]?|come out|came out|when|snapshots?|pre-?releases?|candidates?|update|drop|patch notes?|notes?)\b/i;

// Lookups are in English: swap common Spanish / Portuguese / French / German Minecraft words for English ones so the notes and wiki match
const ALIAS = { maza: "mace", mazo: "mace", "núcleo pesado": "heavy core", "nucleo pesado": "heavy core", "vara de brisa": "breeze rod", "vara de la brisa": "breeze rod", tridente: "trident", élitros: "elytra", elitros: "elytra", élytres: "elytra", espada: "sword", épée: "sword", espadon: "sword", lanza: "spear", lança: "spear", lance: "spear", hacha: "axe", pico: "pickaxe", diamante: "diamond", diamantes: "diamonds", netherita: "netherite", conseguir: "get obtain", obtener: "obtain", consigo: "get", conseguirla: "get", "cómo": "how", como: "how", donde: "where", dónde: "where", "cámaras de pruebas": "trial chambers", "camaras de pruebas": "trial chambers", "cámara de pruebas": "trial chamber", bóveda: "vault", "bóveda ominosa": "ominous vault", encantamiento: "enchantment", encantamientos: "enchantments", "bola de nieve": "snowball", "bolas de nieve": "snowballs", "perla de ender": "ender pearl", "tótem": "totem", "tótem de la inmortalidad": "totem of undying", "manzana dorada": "golden apple", durabilidad: "durability", daño: "damage", "reparar": "repair", reparación: "mending repair", "receta": "recipe", "fabricar": "craft", "crear": "craft", "zumbi": "zombie", "arco": "bow", ballesta: "crossbow", escudo: "shield", "dragón": "dragon", "speedrun": "speedrun", "cuántos": "how many", cuantos: "how many", "qué": "what", "cual": "which", "cuál": "which", "melhor": "best", "espada de diamante": "diamond sword", "épée en diamant": "diamond sword", schwert: "sword", streitkolben: "mace", dreizack: "trident", "wie bekomme ich": "how do I get" };
const ALIAS_RE = new RegExp("(?<![\\p{L}])(" + Object.keys(ALIAS).sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")(?![\\p{L}])", "giu");
exports.toEnglish = (m) => String(m).replace(ALIAS_RE, (w) => ALIAS[w.toLowerCase()] || w);

const EDITION_TAG = /\n\[Player edition:[^\]]*\]\s*$/;   // added by the server from the Java/Bedrock pill; not part of the search
const stripEdition = (m) => String(m || "").replace(EDITION_TAG, "");
exports.isQuestion = (m) => { const t = stripEdition(m).trim(); return t.split(/\s+/).length >= 3 && !SMALL_TALK.test(t); };

// returns "" when there is nothing useful (then the normal tool-calling path is used)
exports.prefetch = async function prefetch(message) {
  const m = stripEdition(message).trim();
  if (!exports.isQuestion(m)) return "";
  const jobs = [];
  const v = m.match(VERSION_ID);
  const asksLatest = /\b(latest|newest|current|upcoming|next|recent|newer)\b.*\b(versions?|releases?|snapshots?|updates?|drops?|game drop|pre-?releases?|builds?)\b|\bwhat version\b|\bnew(est)? snapshots?\b|\bany (new )?snapshots?\b|\bwhat'?s new in minecraft\b/i.test(m);
  if (v && VERSION_CUE.test(m)) jobs.push(["minecraft_versions", { version: normalizeVersion(v[1]) }]);   // a specific version: its date and what it adds
  else if (asksLatest) jobs.push(["minecraft_versions", {}]);                                         // "latest": live from Mojang
  const h = m.match(HOST);
  if (h && !/minecraft\.(wiki|fandom)|fandom\.com|wiki\.gg/i.test(h[1]) && /\b(online|offline|up|down|status|players|ip|running|working)\b/i.test(m)) jobs.push(["server_status", { host: h[1] }]);
  if (/\b(mod|mods|modpack|shader|shaders|resource ?pack|texture ?pack|datapack|modrinth|fabric|forge|neoforge|quilt|sodium|iris)\b/i.test(m)) jobs.push(["search_modrinth", { query: keywords(m) || m }]);
  jobs.push(["search_minecraft", { query: exports.toEnglish(m).slice(0, 200) }]);
  const results = await Promise.all(jobs.map(([n, a]) => runTool(n, a).catch(() => ({ isError: true, text: "" }))));
  const texts = results.filter((r) => !r.isError && r.text).map((r) => r.text);
  // asked about a version that does not exist (e.g. "is there a 26.5 snapshot yet?"): say so, and give the real latest
  const missing = results.filter((r, i) => r.isError && jobs[i][0] === "minecraft_versions" && /^No official version/.test(r.text));
  if (missing.length) {
    texts.unshift(missing[0].text.replace(/ Use the exact id.*$/, "") + " (Mojang's official list has no such version yet.)");
    if (!jobs.some(([n, a]) => n === "minecraft_versions" && !a.version)) { const l = await runTool("minecraft_versions", {}); if (!l.isError) texts.splice(1, 0, l.text); }
  }
  return texts.join("\n\n").slice(0, 5000);
};

exports.augment = (message, found) => `${String(message).slice(0, 2000)}\n\n[LOOKUP RESULTS from the Minecraft wikis, Mojang data and the maintainer's notes. Use ONLY facts that appear in these results, and copy dates, numbers and names EXACTLY as written there. Do not add extra stats, platform or version claims, tips or details from memory (for example do not say what Bedrock does unless the results say so). If something is not in the results, leave it out or say you are not sure.]\n${found}`;

// earlier chat turns are only context: keep the last few, shortened (saves free-tier tokens on every question)
exports.trimHistory = (history = []) => {
  const out = [];
  for (const h of history.slice(-6)) {
    const role = h.role === "assistant" ? "assistant" : "user", text = String(h.text || "").replace(/\s+/g, " ").trim().slice(0, role === "assistant" ? 600 : 400);
    if (text) out.push({ role, text });
  }
  return out;
};
