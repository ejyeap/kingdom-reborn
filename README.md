# Kingdom Reborn

A gentle, game-like habit app (offline PWA) for rebuilding your life and company: daily quests, focus blocks, boss battles for big projects, Mythic year-long goals, treasure chests, and the Keeper AI companion.

Live: https://kingdom-reborn.vercel.app

## How it's built

Plain HTML/CSS/JS, no build step. Scripts load in this order (later files extend earlier ones):

| File | What it holds |
| --- | --- |
| `app1.js`–`app4.js` | Core app: content, state, XP, quests, focus timer, views, actions |
| `keeper.js` | The Keeper (Claude API, your own key, stored only on the device) |
| `boss1.js`–`boss3.js` | Boss Battles, Lair filter/sort, Archive, Mythic (SS) bosses with minions |
| `juice.js` | Combos, treasure chests, shiny bosses, Bestiary, rested bonus |
| `sync.js` | Optional phone ⇄ computer sync through Supabase, using a private sync code |
| `hero.js` | Coins (1 per 5 XP), pixel-art hero with 100 gear items in 5 slots, Armory, Reward shop, coin-pack placeholder (no payments), Win the day (any 3 things), Simple mode |
| `realm.js` | Treasury, Home and Army grow 20 levels each from Money/Personal finance, Systems and People quests; pixel map of Malaysia with swim school branches |
| `love.js` | Relationship track: 💞 quests and Couple Quest moments grow a princess over 20 levels (leaf maiden → radiant princess, more hearts, she walks closer until she hugs your hero). Also: purchase quests give ¼ XP and no coins unless they're for her or a boss step |
| `edit.js` | ✏️ Edit a quest after it's set: rename it (built-in quests keep a restorable original), change its tiny first step, or delete your own quests. Also rename bosses and their steps |
| `undo.js` | 10-second Undo bar after every completion (restores everything, victories included); unticking later reverses that completion's XP, coins, fitness, chest and won day |
| `audio.js` | Synthesized sound (no files, works offline): a different sound per quest tag, louder layers for big quests, a combo announcer that climbs with the streak (fanfare at 5+), plus boss hits, victories, chests, level-ups, won days, realm growth and undo. Three looping music tracks (Kingdom March, Quiet Hearth, Dragon Road, or Shuffle) with on/off and volume in Me |
| `voice.js` | Floating mic: spoken instructions become quest changes (offline rules, or Claude via the Keeper key when online), plus quest tags and tag filters |
| `sw.js` | Offline cache. Bump `VERSION` whenever files change |
| `supabase/sync.sql` | Database setup for sync |
| `supabase/couple.sql` | Read-only link to Couple Quest (same Supabase project): `kr_couple_feed`, plus `cq_link_kingdom` to link from Couple Quest |

## Sync setup

1. Run `supabase/sync.sql` in a Supabase project.
2. Put the project URL and publishable key in `CFG` at the top of `sync.js`.
3. Deploy. In the app: Me → Sync devices → Start syncing, then open the link on the other device.

Data is stored under a SHA-256 hash of the sync code; the table is only reachable through the two functions. The Claude API key never syncs.

## Deploy

Static files on Vercel (project `kingdom-reborn`), connected to this repo: every push to `main` deploys to production automatically. Remember to bump `VERSION` in `sw.js` when app files change.
