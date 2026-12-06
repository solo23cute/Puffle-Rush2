# Sprite Hollows Puffles Rush

**Roll. Collect. Unlock.**

A mobile-first 3D endless runner and Puffle collection game, built with Vite and Three.js. Every roll counts: each run earns stars, discovers biomes and feeds a lifetime collection of Puffles, variants, specials, trails and achievements.

## Run it

```bash
npm ci
npm run dev
```

Then open http://localhost:3000.

To produce a production build:

```bash
npm run build
npm run preview
```

`npm run build` writes the static site to `dist/`.

## Mobile only

This game ships for phones and tablets. A desktop browser gets a "mobile only" notice instead of the game, and the Android app is the shipped product.

For desktop testing, append `?desktop=1` to the URL (e.g. `http://localhost:3000/?desktop=1`) to load the game anyway. It is a preview hatch only and is not linked from the notice.

## Controls

- **Left / right buttons or horizontal playfield drag** — steer
- **JUMP** — jump (double jump where unlocked)
- **SLIDE, or drag down on the playfield** — slide and dive
- **BOARD** — deploy the board
- **Double-tap** — Sprinklepuff's *Rainbow Bounce* special

Three control styles are selectable from the **Profile** tab and saved with your progress:

- **Drag** — swipe left and right anywhere on the playfield
- **Arrows** — on-screen left / right buttons
- **Tilt** — tilt the phone to steer (asks for motion permission where the browser requires it)

Jump, slide, dive and the Puffle special stay on the touch buttons (or swipe down) in every style.

## Collection systems

- **Puffles** — Redkin, Smallfin, Pigeon, Barkin, Dreaming, Sugar Skull plus the wider roster, each with colour and rarity variants.
- **Variant Gallery** — special variants (Electrical Pigeon, Plasma Variant, Snow Globe Melton, Glitter Dreaming, Radioactive Chicken, Neon Sugar Skull and more) plus per-Puffle variant progress.
- **Trail Gallery** — 26 unlockable trails, previewed behind your equipped Puffle.
- **Biome Galleries** — every realm with its palette, guardian and clear count; Farland Flora included.
- **Achievement Gallery** — High Score, Puffles Owned, Variants Owned, Special Variants Owned, Coins Collected and Days Played, five tiers each.
- **Player Profile** — highest score, lifetime stars, total runs, total distance, total time played, Puffles, variants, specials, trails, biomes, achievements and collection completion.
- **Milestones** — 10 / 25 / 50 / 75 / 100% completion each pay out a star, crystal and token reward.
- **Plinko** — awards special variants and collection progress.
- **Shop** — buy and equip Puffles, trails and boards with stars or crystals.

Time of day (Day, Sunset, Night) is available from the title bar, along with the daily gift and seasonal reward.

Progress is saved in `localStorage` under `sprite-hollow-run.v2`.

## Project layout

```
index.html        menu, HUD, tabs
src/main.js       boot, asset loading, render loop
src/game.js       run loop, physics, power-ups, bosses, collisions
src/world.js      chunk generation, winding centreline, props, gates
src/hollow.js     universe data: realms, Puffles, elements, power-ups, bosses
src/puffle.js     Puffle model and animation
src/ui.js         menus, collection, variants, profile, realms, codex
src/save.js       persistence, completion and milestones
src/achievements.js achievement definitions and tiers
src/catalog.js    adapter re-exporting hollow.js plus trails/boards/missions
src/particles.js  particle effects
src/audio.js      sound effects
src/style.css     UI styling
public/assets/    models, textures and sounds loaded by the game
```
