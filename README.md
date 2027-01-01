# FindCraft

A Minecraft knowledge agent + Minecraft-style website. No n8n: the agent runs inside this repo and works with
**any** AI provider, including a fully free self-hosted one.

## What it can look up
- **Any Minecraft wiki** - minecraft.wiki, Fandom, wiki.gg, Miraheze (e.g. Lifesteal)
- **Modrinth** - mods, resource packs, shaders, modpacks, datapacks
- **Mojang version data** - latest release/snapshot, release dates
- **Live server status** - is mc.hypixel.net online, players, version
- **Live web search** (Claude only) - SMP lore, creators, news
- **Whatever you teach it** - put `.md` files in [`knowledge/`](knowledge/README.md)

## 1. Pick an AI (one is enough)
Tested with FindCraft's real tools (crafting, versions, server status, mods):

| Option | Signup | Result in testing |
|---|---|---|
| **Pollinations** - built in, last-resort backup; nothing to configure | **none** | Works, but since Jan 2027 the free tier allows only **30 replies a day per network**, and it is slow and sloppy. Treat it as an emergency backup, not your main AI. |
| **Groq** free tier: just set `GROQ_API_KEY` | 1 min, no card | Tested: **best free option.** 2-3 s per answer. It tries `qwen/qwen3.8-27b` first (the most faithful to the looked-up facts in testing), then `openai/gpt-oss-120b`; each model has its own free limit (observed: 8,000 tokens/min and 100 requests/day per model). Change the list with `GROQ_MODELS=a,b`. |
| **OpenRouter** `:free` models | 1 min, no card | Not tested yet. Free models have daily limits. |
| **Ollama** on a CPU-only machine (qwen2.5 3B / 7B) | none | Runs, but **not usable**: skipped the tools and made up recipes. Needs a GPU and a 14B+ model. |
| **Gemini** free tier (`GEMINI_API_KEY`) | Google account | Tested: works, answers in 1-4 s using `gemini-2.5-flash` and the wiki tools. **Free quota is small**: it ran out after about 5 questions in a minute (each question = 2+ calls), and daily limits apply. Fine for a few friends, too small for a busy public site. |
| **Claude** (`ANTHROPIC_API_KEY`) | paid | Best quality, plus live web search. |

Priority if several are set: Claude > `GROQ_API_KEY` / `LLM_BASE_URL` > Gemini > Pollinations (built-in fallback). `AI_PROVIDER=claude|openai|gemini` forces one.
`FINDCRAFT_STYLE=plain|emoji` = calmer (up to ~6 lines, default for Pollinations/OpenAI-style models) or the original emoji-heavy style.
Free models are also forced to check the wiki before answering (`LLM_FORCE_LOOKUP=off` disables this); if one skips it, the server does the search for it.
`LOG_TOOLS=1` prints each lookup the model makes, so you can see whether it really checks the wiki.

## Art and copyright
All pixel art (items, mobs, trees, icons) is drawn from scratch by `tools/make_items.py` in a Minecraft-like style; no Mojang textures or emoji are used for the game look.

## Keeping it up to date
- Versions are **live**: the `minecraft_versions` tool reads Mojang's official version list (latest release, newest snapshot/pre-release/release candidate, dates) and the Minecraft Wiki's summary of any version, e.g. "what was in 26.4 snapshot 5?". The footer of the site shows the current version from `/api/version`.
- `knowledge/versions.md`, `deep-freeze-26-4.md`, `projectiles.md`, `pvp-tech.md`, `speedrun.md` and `minecraft-general.md` were written from the official minecraft.net notes, Mojang's version list, Wikipedia, the Minecraft Wiki and YouTube guides (community techniques are labelled as such). When a new drop arrives, add a `knowledge/<name>.md` file; the AI does the rest.
- Tests: `npm run test:ui` (browser test of the whole site, needs Playwright), `npm run quiz` (fixed questions per AI) and `node scripts/randomtest.js [seed]` (random questions from topic pools: tridents, snowballs, hidden PvP tech, speedrunning, new in 26.4). Read the answers too: keyword checks cannot catch every invented detail.

## 2. Use several AIs together (automatic failover)
You do not have to pick one. Add every key you have; FindCraft builds a chain and answers with the first healthy one:

`Claude -> Gemini -> Groq (each key, each model) -> custom server -> Pollinations (free, no key, last resort)`. Gemini is tried first because it answers best; put several Groq keys in `GROQ_API_KEY=key1,key2` as backup.

If an AI is rate-limited, out of credits, down or has a bad key, the next one answers instead - before the visitor sees anything - and the
failed one rests for a while. When you add a fresh key, it simply joins the chain.
- Several keys for one provider: `GROQ_API_KEY=key1,key2` (or `GROQ_API_KEY_2=key2`), same for `GEMINI_API_KEY`.
- `AI_MODE=balance` alternates between healthy AIs to spread their free quotas; `AI_ORDER=gemini,groq,...` changes the order;
  `AI_PROVIDER=groq` forces a single AI; `AI_POLLINATIONS=off` removes the keyless last resort.
- `/api/health` shows the chain; `/api/health?live=1` tests EACH AI and says which one is out of credits (never shows keys).
- `npm run quiz` asks every AI the same Minecraft questions and checks the answers.

## 3. Self-host with Docker (recommended)
```bash
docker compose up -d --build  # http://localhost:3000 - works with no .env at all (uses free Pollinations)
# optional: cp .env.example .env and pick another AI
```
With Ollama included (only worth it with a GPU, see the table):
```bash
docker compose --profile ollama up -d --build
docker compose exec ollama ollama pull qwen2.5:14b
```
Check it: `http://localhost:3000/api/health?live=1` should say `"live":"ok"`.
To put it on the internet, run it on a VPS and put a reverse proxy (Caddy/nginx) with HTTPS in front of port 3000.

## Without Docker
```bash
npm install
cp .env.example .env   # then export the variables, e.g.:  GEMINI_API_KEY=... node server.js
node server.js         # http://localhost:3000  (Node 20+)
```

## Vercel
Add the env vars (Settings -> Environment Variables), redeploy. `vercel.json` already bundles `knowledge/`.

## The UI (all pixel art is original, made by `tools/make_items.py`)
Minecraft-style HUD: a **hotbar** of nine quick questions (sword, mace, spear, trident, wind charge, elytra, totem, ender pearl, golden apple - click, or press 1-9 then Enter, or scroll the wheel over it), hearts that bob while it thinks and lose a heart on errors, a hunger bar, an **XP bar with levels** (every answer is XP) and "Advancement Made!" pop-ups. A mace and a trident are planted in the grass next to the diamond sword: click the mace to smash, the trident to call lightning. Phone layout, formatted answers, copy and retry buttons are covered by browser tests.

## Teaching it more
The agent looks things up instead of guessing. For a real question the server does the lookup FIRST (wikis, Fandom, Mojang versions, server status, Modrinth, your notes) and then asks the AI once, so answers are faster and use about half the free-tier tokens (`LLM_PREFETCH=off` goes back to letting the AI call the tools itself). Tools: `search_minecraft` queries the official wiki + the Fandom Minecraft wiki + your own notes in one
call; `search_wiki`/`get_wiki_page` read any wiki (a verified list of community wikis is in `knowledge/core-wikis.md`); Modrinth, Mojang
version data and live server status have their own tools. Your own lessons go in [`knowledge/`](knowledge/README.md) (it already teaches PvP kits, mace, spear and spear-mace PvP, SMPs like Lifesteal, and a player FAQ - all checked against the Minecraft Wiki) - plain files, shared by
every AI, so a new API key never needs re-teaching. Personality lives in `lib/prompt.js` (documented in `agent/*.md`); new tools go in `lib/wiki.js`.

## Layout
`public/` website | `api/` Vercel functions | `lib/agent.js` AI chain/failover | `lib/{gemini,openai}.js` providers | `lib/wiki.js` tools | `n8n/` the old workflow, kept for reference
