// node scripts/randomtest.js [seed] [perGroup]   -> asks the real AI RANDOM questions from topic pools and checks the answers against verified facts.
// Same seed = same questions. Prints each answer so a human can judge too. Use it after teaching new knowledge or adding an API key.
try { require("fs").readFileSync(".env", "utf8").split("\n").forEach((l) => { const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/); if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ""); }); } catch {}
const agent = require("../lib/agent");

const POOLS = {
  "tridents": [
    ["how do I get a trident", [/drowned/i], [/craft(ing)? (it|a trident)|crafting table/i]],
    ["what does the riptide enchantment do", [/water|rain/i, /launch/i]],
    ["can I put loyalty and riptide on the same trident", [/(no|not|cannot|can't|incompatible|mutually)/i, /riptide/i]],
    ["what does channeling do on a trident", [/lightning/i, /thunder/i]],
    ["how much damage does a trident do in melee", [/\b9\b/]],
    ["does a thrown trident break icicles", [/icicle/i, /(yes|instant|break)/i]],
    ["how far does riptide 3 launch me in the rain", [/\b21\b/]],
  ],
  "snowballs": [
    ["do snowballs knock back players now", [/knock/i, /(yes|now|26\.4)/i]],
    ["how much damage does a snowball do to a blaze", [/\b3\b/, /blaze/i]],
    ["can you break an end crystal with a snowball", [/(yes|can|destroy|break)/i, /crystal/i]],
    ["how do snowballs distract the warden", [/warden/i, /(twice|2 |two|5 seconds|too (often|frequent)|straight)/i]],
    ["how many snowballs do I get from a snow block with a shovel", [/\b4\b/]],
    ["how far can I throw a snowball", [/\b(90|51|27|45|42|64)\b/]],
  ],
  "hidden pvp tech": [
    ["what is pearl catching in spear mace pvp", [/pearl/i, /wind charge/i]],
    ["what is a stun slam", [/axe/i, /mace/i, /shield/i]],
    ["how do I do a spear dash", [/lunge/i, /(wind charge|pearl|shield|hand|low|cooldown)/i]],
    ["what is a hoe swap in trident pvp", [/hoe/i, /knockback/i]],
    ["what is sponge webbing", [/sponge/i, /web/i], [/bath|clean/i]],
    ["what is a wind charge reset", [/(fall|falling)/i, /wind charge/i]],
    ["how can I practice pvp combos in slow motion", [/tick rate/i]],
    ["what is attribute swapping and is it allowed everywhere", [/swap/i, /(server|patch|rules|ban)/i]],
  ],
  "speedrunning": [
    ["what is cooldown skip in minecraft speedrunning", [/(punch|cooldown)/i, /(consisten|same|mining|time)/i]],
    ["how do I triangulate the stronghold with eyes of ender", [/eye/i, /(17\.5|perpendicular|angle|ninjabrain)/i]],
    ["how does the bartering strategy work in a speedrun", [/piglin/i, /pearl/i], [/nugget/i, /shulker/i, /hopper/i]],
    ["how many beds do I need to kill the ender dragon", [/\b(4|four)\b/i, /bed/i]],
    ["what is the hypermodern strategy in speedrunning", [/(shipwreck|ravine|bastion|ocean)/i]],
    ["what is the attack cooldown percentage needed for a critical hit", [/84\.8/]],
    ["what is a hunger reset in speedrunning", [/(bed|anchor)/i, /(respawn|spawn)/i]],
  ],
  "new in 26.4 and up to date": [
    ["what is new in minecraft 26.4", [/deep freeze/i, /(ice cave|frostbite|ice ball|icicle)/i]],
    ["what does the freezing effect do", [/leather/i, /(damage|slow|freez)/i]],
    ["what is a frostbite", [/zombie/i, /(ice ball|freez)/i]],
    ["what is the latest minecraft release", [/26\.4\.1/]],
    ["is there a 26.5 snapshot yet", [/(no|not|hasn't|none|yet)/i]],
    ["when is the sift coming out", [/2027/]],
    ["what was in the 26.4 snapshots", [/(ice|icicle|packed|brick|frostbite|snapshot)/i]],
  ],
};

const seed0 = Number(process.argv[2]) || Math.floor(Math.random() * 1e6), per = Number(process.argv[3]) || 2;
let a = seed0; const rand = () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296);        // tiny seeded random generator
const pickN = (arr, n) => { const c = arr.slice(), out = []; while (out.length < n && c.length) out.push(c.splice(Math.floor(rand() * c.length), 1)[0]); return out; };
const norm = (t) => t.replace(/[\u00a0\u2009\u202f]/g, " ").replace(/[\u2010-\u2011\u2212]/g, "-");

(async () => {
  const picked = Object.entries(POOLS).flatMap(([g, qs]) => pickN(qs, per).map((q) => [g, ...q]));
  const order = picked.map((x) => [rand(), x]).sort((p, q) => p[0] - q[0]).map((x) => x[1]);   // shuffle groups together
  console.log(`seed ${seed0} | ${order.length} random questions | AI chain: ${agent.chain().map((p) => p.name).join(" > ")}\n`);
  let pass = 0;
  for (const [group, q, checks, bad = []] of order) {
    let out = "", err = null; const t0 = Date.now();
    try { await agent.runAgent({ message: q, emit: (x) => (out += x) }); } catch (e) { err = String(e.message || e).slice(0, 100); }
    out = norm(out); const ok = !err && checks.every((re) => re.test(out)) && !bad.some((re) => re.test(out)); if (ok) pass++;
    console.log(`[${ok ? "PASS" : "FAIL"}] (${group}) ${q}  -  ${((Date.now() - t0) / 1000).toFixed(1)}s\n   ${err ? "ERROR: " + err : out.replace(/\s+/g, " ").slice(0, 900)}\n`);
  }
  console.log(`${pass}/${order.length} passed (seed ${seed0}; rerun with the same seed to get the same questions)`);
  process.exit(pass === order.length ? 0 : 1);
})();
