# Sangram Dhembare — Enchanted Woodland 3D Portfolio

An interactive 3D medieval fantasy portfolio built with **Vite**, **Three.js** (`EffectComposer` + `UnrealBloomPass`), **Tone.js**, and modular ES6 architecture inspired by the moonlit woodlands of *The Chronicles of Narnia*.

## Inspiration & Attribution

This project was inspired by Bruno Simon's interactive portfolio, **folio-2025**, shared as a reference: [Bruno Simon — folio-2025](https://github.com/brunosimon/folio-2025). Modified oak and birch tree models, lantern models, and the Draco decoder from that project are included here. Forest instancing and weather ideas were also informed by its implementation. This portfolio is an independent project; the source checkout itself is not included. See [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md) for the applicable MIT and Apache 2.0 notices.

## Features
- **Royal Chariot:** An articulated team of chestnut and dark-bay horses pulls a timber-and-bronze chariot, with heading-locked camera damping, collision boundaries, gallop controls, and free-roam drifting.
- **Guided Causeway + Free Roam Mode:** Starts on a guided cobblestone path (`Hold to Ride Forward`, `Back`, `Prev/Next Stop`), with a one-click toggle to **Free Roam** featuring an analog virtual joystick, `WASD`/`Arrows`, `Space` to gallop, `Shift` to drift, **24 collectible Starlight Orbs**, jump ramps, knockable wooden barrels/crates, and re-activatable runestones.
- **Narnia Animal Messengers & Unfolding Medieval Parchment:** At each milestone (**About Me**, **PPVP**, **Varianchor**, **SlotLine**, **Connect**), a sculpted woodland creature turns and presents a glowing scroll that unfolds as an aged medieval parchment with wooden rollers and a crimson wax seal.
- **Grand Central Plaza Emblem:** Your custom trademark emblem (`public/textures/emblem.png`) inlaid cleanly as a luminous mosaic medallion at the center of the realm.
- **Great Golden Lion Crag:** A sculpted Golden Lion on a moonlit rocky crag; its layered procedural roar triggers a camera shake and golden shockwave, startles the chariot horses, and sends nearby deer fleeing.
- **Celestial Finale:** Crossing the Exit Citadel Gate sweeps the camera skyward to reveal the full moon, streaking comet, and connected **Sagittarius constellation**.
- **Guided Welcome:** A first-visit introduction explains the journey, controls, and areas of focus, with direct entry to guided or free-roam play.
- **SAGI Plaza Emblem:** The supplied SAGI artwork is converted to the browser-friendly `public/textures/emblem.png` format and used on both the welcome card and 3D plaza medallion.
- **Sagittarius Knight & Moonlit Lake:** A chess-knight figure rides the chariot; the woodland lake has animated waves, a broken moonlit reflection, a gleaming sword on its bed, entry ripples, and water drag.
- **Terrain-Aware Ride:** The shared heightfield keeps the road, plaza, woodland props, and chariot aligned, with chassis pitch and roll over slopes.
- **Medieval Woodland Atmosphere:** Broad-canopy trees, stonework, wrought-iron lanterns, warm torchlight, moonlit snow, mist, stars, and fireflies keep the realm firmly in a medieval-fantasy setting.
- **Living Woodland Atmosphere:** Soft ground mist drifts with a slow procedural weather pulse, while instanced tree parts reduce forest draw calls and procedural scenery remains available as a fallback.
- **Folio Woodland Models:** Select oak and birch trees plus glowing lanterns from the supplied reference, fitted to the terrain and instanced where practical; the original procedural scenery remains as a fallback.
- **Repeatable World Interactions:** Discover 24 returning starlight orbs, reactivate rune circles by revisiting them, and knock over props that reset after settling.

## Run Locally in VS Code
```bash
npm install
npm run dev
```

## Deploy to Vercel
1. Push this folder to a GitHub repository.
2. Go to [vercel.com](https://vercel.com) -> **Add New... -> Project** -> import your repo.
3. Vercel automatically detects **Vite** (`npm run build` -> `dist`). Click **Deploy**.

## Third-Party Notices
The Bruno Simon folio-2025 attribution and included asset summary are in [Inspiration & Attribution](#inspiration--attribution). Full license notices are in [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md). No personal likeness, music, analytics, or fonts from folio-2025 are included.
