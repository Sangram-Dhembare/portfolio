# Sangram Dhembare — Enchanted Woodland 3D Portfolio

An interactive 3D medieval fantasy portfolio built with **Vite**, **Three.js** (`EffectComposer` + `UnrealBloomPass`), **Tone.js**, and modular ES6 architecture inspired by Bruno Simon's `folio-2025` and the moonlit snowy woodlands of *The Chronicles of Narnia*.

## Features
- **5-White-Horse Royal Chariot:** Articulated 5-horse team pulling an ornate ivory & gold chariot with heading-locked camera damping, solid spatial collision boundaries, and seamless `.glb` model drop-in support.
- **Guided Causeway + Free Roam Mode:** Starts on a guided cobblestone path (`Hold to Ride Forward`, `Back`, `Prev/Next Stop`), with a one-click toggle to **Free Roam** featuring an analog virtual joystick, `WASD`/`Arrows` + `Space` boost, **12 collectible Starlight Orbs**, **3 jump ramps**, knockable wooden barrels/crates, glowing rune stones, and archery targets.
- **Narnia Animal Messengers & Unfolding Medieval Parchment:** At each milestone (**About Me**, **PPVP**, **Varianchor**, **SlotLine**, **Connect**), a sculpted woodland creature turns and presents a glowing scroll that unfolds as an aged medieval parchment with wooden rollers and a crimson wax seal.
- **Grand Central Plaza Emblem:** Your custom trademark emblem (`public/textures/emblem.png`) inlaid cleanly as a luminous mosaic medallion at the center of the realm.
- **Great Golden Lion Crag:** An Aslan-inspired sculpted Golden Lion perched on a moonlit rocky crag; bumping the crag triggers a roar, camera shake, and golden shockwave.
- **Celestial Finale:** Crossing the Exit Citadel Gate sweeps the camera skyward to reveal the full moon, streaking comet, and connected **Sagittarius constellation**.

## Run Locally in VS Code
```bash
npm install
npm run dev
```

## Deploy to Vercel
1. Push this folder to a GitHub repository.
2. Go to [vercel.com](https://vercel.com) -> **Add New... -> Project** -> import your repo.
3. Vercel automatically detects **Vite** (`npm run build` -> `dist`). Click **Deploy**.
