# Idleon Compass

A local-first field guide and progress tracker for Legends of Idleon. The app runs entirely in the browser. No account or server is required.

## Share on GitHub Pages

The included GitHub Actions workflow builds and publishes the site whenever you push to `main`. Create a GitHub repository and push this project’s source files, including `.github/workflows/pages.yml` and `package-lock.json`. In the repository’s **Settings → Pages**, select **GitHub Actions** as the source. Run the workflow from **Actions** if it has not started already. GitHub displays the shareable URL in the deployment and Pages settings, usually `https://YOUR-NAME.github.io/REPOSITORY/`.

The site is static. Each visitor has their own progress in their browser. Toolbox import accepts JSON on both the shared site and local app. Export a backup before switching browsers or devices.

Cookie preferences are available in the sidebar. If enabled, a first-party cookie remembers the last page for up to one year. Declining removes that cookie. Progress stays in IndexedDB or its localStorage fallback. The app does not use analytics cookies. The cookie choice is saved in local browser storage.

## Run locally

### Transfer between Windows computers

Run `npm run package:portable` to create `release/Idleon-Compass-Windows.zip`. Extract the entire ZIP on either computer and double-click **Start Idleon Compass.cmd**. The portable copy uses Windows PowerShell and opens the app in your browser without requiring Node.js.

Use **Export backup** in the app on the computer with your latest progress. Transfer the resulting JSON file alongside the ZIP and use **Import backup** on the other computer. Repeat the export and import when switching devices. The ZIP contains the app only, and browser progress does not sync automatically. Imports replace the receiving browser's progress after confirmation.

Install Node.js 22 or newer, then run

```sh
npm install
npm run dev
```

Open the URL printed by Vite. The overview includes three editable sample characters. Remove or rename them in Characters to start your own roster.

## Build and host

```sh
npm run build
npm run preview
```

The static output is in `dist/`. Serve that directory with any static web server. Use localhost or HTTPS to enable the service worker and installation features. Open the production app once while connected to cache its assets for offline use. The development server does not register the service worker.

Progress is stored in IndexedDB with localStorage as a fallback. Use Export backup and Import backup in the sidebar to move or restore your data. Characters also offers CSV export. Imports replace the current local state after confirmation. Browser data can be cleared by the browser or operating system, so keep a JSON backup.

## Using the guide

Search from anywhere with `/`, Ctrl+K or Cmd+K. Select a result to see source hints, usage notes and its wiki page. The item index filters by type and world. Stamps and Statues track levels and support missing and collected filters. Cards shows effects, tier requirements and drop chances, with a local tier tracker.

Character cards support inline level editing and a detail drawer for class, map, skills, preset, notes, recorded stats and card loadouts. The class field offers the known classes and accepts custom names. Account milestones and notes are on the Characters page. JSON and CSV exports include the additional character data.

Select **View profile** on a character to open Overview, Skills, Stats, Equipment, Talents and Cards tabs. Switch between characters from the profile header. Values and presets save locally as you edit. Toolbox imports populate available equipment, primary stats, talent levels and card loadouts. Other stats can be recorded manually.

Equipment sprites and talent names are bundled for offline use. Refresh them with `npm run ingest:profile-art` and `npm run ingest:talents` after updating the Toolbox catalog. Imported stat values cover the available primary stats; other displayed game totals can be entered manually.

Number fields support typing and the browser’s increment arrows. Collection cards show a source and its world when a location is known. Open an entry to see the other known sources. World filters include entries obtainable in the selected world, even when an earlier source exists elsewhere. Unverified locations remain marked as such.

The **Cards** page uses locally bundled Idleon Wiki sprites, grouped by card set. Select a card to mark it missing, base rank, or a star rank. Missing cards are greyed out. The picker supports up to six stars. Rank 0 in the picker means the owned base card. Backups retain the existing internal rank values.

The wiki does not provide a Burned Tunnel card image. Its tile uses the wiki’s tunnel artwork as a substitute.

### Alchemy, Construction and the 3D Printer

The printer board shows five standard held samples, two active prints and up to five extra held-sample columns per character. Use **Unlock columns** or select a dark column to match the game's unlocked columns. Select a sample to edit its rate or assign it to either active print. Older printer entries migrate when the board is edited.

### Toolbox account import

### Craft planning and account trackers

Craft trees and resource totals use bundled item sprites. Refresh the sprite mapping with `npm run ingest:craft-art` after updating the planning catalog and Toolbox sprite index.

**Craft Planning** selects recipes by Anvil tab, expands intermediate recipes and base Forge ore costs, and totals shared materials. The totals exclude existing inventory and cost reductions. Anvil tabs use the published game tool mapping and [DigitalTQ's anvil reference](https://www.digitaltq.com/wiki/idleon/anvil-tab-1). Unmatched recipes remain under Other recipes. Refresh the reference with `node scripts/ingest-anvil-tabs.mjs --refresh` before regenerating the planning catalog.

**Resource Fund**, **Armour Smithy**, and **Pet Collection** record purchases, handed-in sets, and companion counts. Alchemy includes an **Upgrades** view for cauldron, liquid, vial and player upgrades. Toolbox JSON import reads these fields when present. Companion groups and bundle labels come from the Toolbox catalog. Pets without a known group appear under Other pets.

The bundled planning catalog is derived from [Idleon Toolbox](https://github.com/Morta1/IdleonToolbox). Run `npm run ingest:planning` to regenerate it from the local cache, or `npm run ingest:planning -- --refresh` to fetch the latest catalog.

### Toolbox JSON import

Open **Toolbox import** and paste or select the **Copy for Support** export from [Idleon Toolbox](https://idleontoolbox.com/). This includes character names and companion data. Raw Game JSON can omit both. Review the preview before applying. Matching character levels, stamps, statues, cards, bubbles, vials, buildings and printer samples are imported where their fields are recognized. Existing unrelated characters and notes remain.

The app does not sign in to Toolbox or continuously sync. Printer rates imported from the save are base sample rates and can differ from boosted in-game output. Some special card bonuses and Zenith statue grades require manual review.

The catalog mappings and printer sprites are derived from the published [Idleon Toolbox source](https://github.com/Morta1/IdleonToolbox). Refresh them with `npm run ingest:toolbox-index`. Profile data is processed locally and is excluded from the offline cache.

Alchemy includes separate bubble and vial collections with level editing, material requirements and local artwork. Vial tiles use the associated material sprite. Open a vial to see its unlock material, liquid and the next level's cost from the wiki table. Bubble materials are upgrade materials, and bubbles unlock in cauldron order.

Construction tracks buildings, towers and shrines, with a current project and notes. The 3D Printer page records each character's sample, hourly rate and active status. Enter the rates shown in the game. Suggested samples use your recorded world, skills, alchemy materials and selected construction project where a known gathering source exists. Some construction materials come from the refinery and cannot be suggested as direct prints.

All new progress is included in JSON backups. Refresh the bundled catalog and artwork with `npm run ingest:alchemy-construction`, or use `-- --refresh` to fetch fresh wiki data. Vial quantities are displayed as rounded in the wiki table.

Stats provides searchable primary, combat and skilling references. Calculators are included where a usable formula is available. The wiki’s combat formulas can describe older game versions and omit some modifiers. A few primary-stat scaling estimates use the linked community formula reference. The reference labels these estimates and shows when no exact formula is available.

### Next steps and mini-games

Open **Next steps** for missing stamps and cards with known sources in your highest recorded world and earlier. The planner uses character worlds and checked account unlock milestones. It skips difficult bosses and special activities in automatic collection suggestions. Some quests and skills still have prerequisites within a world. Suggestions update as you mark entries collected or hide them. Edit the sample characters or add your own to personalize the world range.

The collection filters on **Next steps** show all matching missing stamps, cards and basic statues. Choose a world and an activity such as Combat, Woodcutting or Catching. Results use the world of each source, so an entry can appear under multiple worlds or activities. Bosses and special activities can be included or excluded. Open a result to review its sources and record progress.

Personal goals remain available in the planner. Goals for collections outside the recorded world range and future world unlocks stay in the goals list until relevant. Automatic suggestions do not include world pushes or statue Onyx upgrades.

Open **Mini-games** to track Orion, Poppy and Bubba. Enter your current balances, production rates per second, discounts, reset counts and upgrade levels. Adjust unlocks or override a next-upgrade price when the game differs from the estimate. Recommendations use the recorded values and available wiki cost formulas. Production gains and waiting times are estimates, and the ranking is a heuristic. Reset suggestions are off by default. Review reset consequences in the game before resetting the tracker. Progress is entered manually and saved with your local JSON backup.

The upgrade data links to the [Idleon Wiki](https://idleon.wiki/wiki/Minigames). Poppy unlock thresholds also use the [Idleon Toolbox upgrade reference](https://idleontoolbox.com/wiki/kangaroo/upgrades). Bubba’s visible upgrades can be selected manually as they appear.

The Systems directory is defined in `src/data/systems.ts`. Add entries there to extend the directory. Daily and weekly checklists can be reset manually.

## Wiki snapshots

The bundled snapshot contains 1,552 entries, including 1,104 items, 122 stamps, 32 statues and 289 cards. Counts can change as the wiki changes. The snapshot badge shows the oldest fetch time used in the snapshot. The seed is the fallback if the snapshot fails schema validation.

The importer uses the MediaWiki parse API at `https://idleon.wiki/api.php`. It reads the Stamps, Statues and Cards tables plus resource, equipment, food and quest-item tables. It also enriches the curated entries in `src/data/seed.json` with individual source, recipe and usage tables. Wiki markup changes can affect coverage. Entries whose world is not known are marked as unspecified. Stamp worlds refer to the first recognized source.

The stat reference and class suggestions live in `src/data/stats.ts` and `src/data/classes.ts`. Update these files as mechanics and class names change. The importer validates the result using `src/schema.ts`.

```sh
npm run ingest:fixture
npm run ingest -- --fixture --dry-run
npm run ingest -- --dry-run
npm run ingest
npm run ingest -- --refresh
npm run ingest:locations
npm run ingest:collection-sources
npm run ingest:special-locations
npm run ingest:minigames
npm run ingest:card-art
npm run ingest:collection-art
npm run ingest:alchemy-construction
npm run ingest:card-art -- --refresh
npm run ingest:minigames -- --refresh
npm test
```

Fixture mode reads a small local API-shaped example and makes no network requests. Use it with `--dry-run` to preserve the full snapshot. Dry-run prints the validated snapshot without replacing the app snapshot. Live requests are spaced at least 1.5 seconds apart and successful API responses are cached in `.wiki-cache/`. Use `--refresh` to bypass cached responses. Live ingestion needs network access and a reachable wiki API. If the wiki blocks access or changes its API, the existing snapshot is retained. Review changes to source hints manually when expanding the seed.

Location ingestion builds an index from world maps, the bestiary, quests and gathering tables. Collection source ingestion reads individual pages for unresolved entries. Special location ingestion checks remaining card pages for world information. Run these commands when updating the location data. The curated activity mappings live in `src/data/activity-locations.json`. The normal wiki importer reuses the saved indexes. Some event and pack sources have no single world, and some wiki entries lack a recorded source.

### Shared profiles with Cloudflare

Toolbox imports remain local by default. When the first character is Hansen2002, Dlorrah or Windmillery, the import preview offers public sharing. With sharing enabled and a valid publish key, applying the import publishes a normalized Compass snapshot. Notes are removed. The original Toolbox JSON stays local. Shared profile tabs are read-only and never replace local progress.

Cloud sharing uses the deployed Cloudflare Worker and KV namespace. The Worker is in `relay/worker.ts` and its configuration is in `relay/wrangler.toml`. The default endpoint is bundled in the app. To publish, run `powershell -ExecutionPolicy Bypass -File scripts/copy-publish-key.ps1` on the Windows account used to configure Cloudflare, then paste the key into the import preview. Keep the key private. It is stored locally using Windows encryption and is excluded from source control and ZIPs. Other visitors can read published snapshots without the key.

To deploy your own instance:

1. Sign in with `npx wrangler login`.
2. Create a KV namespace with `npx wrangler kv namespace create PROFILES` and put its ID in `relay/wrangler.toml`.
3. Set a strong, random publishing key using `npx wrangler secret put PUBLISH_TOKEN --config relay/wrangler.toml`. Share it privately with trusted publishers. The key is entered in the import preview and is held only in memory.
4. Set `ALLOWED_ORIGINS` to the exact website origin and deploy with `npx wrangler deploy --config relay/wrangler.toml`.
5. Set the GitHub Actions repository variable `VITE_SHARED_PROFILES_URL` to the Worker URL and redeploy Pages. For local development set the same variable in `.env.local` before starting Vite.

Anyone can read the three published snapshots. Only holders of the publish key can replace them. A character name alone does not prove ownership. Review imported data before publishing. Rotate the key if it is disclosed. Cloudflare KV may take time to propagate updates.

## Project layout

### Ore Munchers and workspace

The sidebar groups pages into scrollable sections. **Toolbox import** imports game data, while **Workspace** contains Compass backup and cookie controls.

**Ore Munchers** tracks ranks, EXP and upgrade levels from Toolbox JSON. It estimates next-level costs and totals for a chosen number of additional levels. Enter the Event Shop bonus and external EXP multiplier for your account to refine estimates. Planned totals use current discounts and exclude locked or unimplemented bonuses. The catalog can be refreshed with `npm run ingest:ore-munchers -- --refresh` after fetching the public Toolbox planning data.

### Gear guide

Open **Gear guide** for combat, mining, chopping, fishing and catching loadouts. It uses the selected character’s class and levels and the account’s highest recorded world. Choose a progression stage or edit the preview levels to explore future gear. Preview changes never alter character progress. Recommendations are starting points and may require recipe, boss or task unlocks.

The curated stages live in `src/data/gear-plans.json`. To refresh item requirements and stats from the public Toolbox catalog, run `npm run ingest:planning` and then `npm run ingest:gear-guide`.

The application starts in `src/main.tsx`. `src/App.tsx` connects navigation, local storage and page state. `src/pages/` contains page layouts, and `src/components/` contains reusable views. Each planning tracker has its own file under `src/components/planning/`.

Toolbox imports are organized under `src/import/`. The value reader handles JSON strings, arrays and Firebase objects with numbered keys. Character and collection imports use the bundled indexes in `src/data/`. Use the complete Toolbox export to include character names and companions. Raw game data alone may omit these fields. Imports are previewed before they replace matching progress.

Tracker icons are bundled in `public/tracker-art/` from the public [Toolbox repository](https://github.com/Morta1/IdleonToolbox). To refresh them, run `npm run ingest:planning` followed by `npm run ingest:tracker-art -- --refresh-index`. The art script uses cached catalog files in `.wiki-cache/planning/` and records the source paths in `src/data/tracker-art.json`.

### Stamp and statue collections

Stamps and Statues use locally bundled wiki sprites. Missing entries appear grey, and collected entries appear in colour. Select any entry to view its acquisition sources and edit its level. Statues also retain the Normal, Gold and Onyx tier selector. Changes save locally as you edit.

Use `npm run ingest:collection-art` to reuse cached wiki artwork or `npm run ingest:collection-art -- --refresh` to fetch fresh artwork. Sprite source URLs are recorded in `src/data/collection-art.json`.

- `src/main.tsx` contains the navigation, dashboard, trackers and detail drawers.
- `src/storage.ts` handles local persistence and backups.
- `src/schema.ts` validates snapshots and progress imports.
- `src/data/` contains the seed, active snapshot and systems directory.
- `scripts/ingest-wiki.ts` updates the snapshot. Fixtures live in `scripts/fixtures/`.
- `scripts/wiki-catalog.ts` extracts the collection and item catalogs.
- `src/StatsReference.tsx` and `src/data/stats.ts` provide the stat reference and calculators.
- `src/NextSteps.tsx`, `src/MiniGames.tsx` and `src/planner-engine.ts` provide recommendations and mini-game tracking.
- `scripts/ingest-minigames.ts` refreshes `src/data/minigames.json` from cached wiki pages. Use `--refresh` to fetch fresh pages.
- `public/` contains the manifest, icon and offline worker.

Legends of Idleon and its game content belong to their respective owners. Wiki material is linked to its source for attribution and further reading.
