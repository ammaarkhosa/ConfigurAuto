# Car Configurator — Build Spec & Cursor Prompts

## Verified tech stack

Installed and build-tested together, zero conflicts:

| Layer | Choice | Verified version |
|---|---|---|
| Build tool | Vite | 8.1.1 |
| UI framework | React | 19.2.7 |
| Styling | Tailwind CSS (v4, via `@tailwindcss/vite`) | 4.3.3 |
| 3D rendering | Three.js | 0.185.1 |
| 3D ↔ React bridge | React Three Fiber | 9.6.1 |
| 3D helpers (loaders, controls, env lighting) | @react-three/drei | 10.7.7 |
| App/config state | Zustand | 5.0.14 |
| Animation | Framer Motion | 12.42.2 |
| Routing | React Router | 7.18.1 |

*On Zustand vs. Valtio:* Zustand is the call for this build, full stop. Valtio's proxy-mutation style is a genuinely nicer fit for 3D scene state, and it's what a lot of R3F configurator tutorials use — but you're already learning React Three Fiber, GLTF loading, and material swapping for the first time here. Zustand's explicit `set()` calls are easier to reason about and debug while all of that is new. Worth revisiting Valtio on a later project once R3F itself feels familiar, not on this one.

No backend or database is required to ship v1 — car data lives in local JSON/JS files, and "share my build" works by encoding the selected configuration into the URL. A backend is an **optional Phase 6** (see below), only worth adding if you want accounts, an admin panel, or user-submitted reviews.

If you want a backend later: **FastAPI** is the natural pick — pairs with the Python you already use for coursework, and matches the backend style of your Khosa Protocol project.

---

## How the pieces fit together

```
Garage page (grid of cars, search/filter)
        ↓ pick a car
Configurator page
  ├─ CarViewer (R3F canvas: model, lighting, orbit controls)
  ├─ OptionPanel (paint / engine / transmission / wheels / interior)
  ├─ PriceSidebar (base + selected items + running total)
  ├─ SpecSheet (HP, torque, 0-60, drivetrain, year — live per selection)
  └─ EngineSoundButton
        ↓
Compare page (2–3 cars, side-by-side specs)
        ↓
Reviews (per car, curated)
```

Everything reads from **one Zustand store** holding: selected car, selected option per category, and derived values (total price, selected-items list). The 3D viewer, sidebar, and spec sheet all subscribe to the same store, so changing a color swatch updates the paint, the price, and the spec sheet in the same frame.

---

## Data model

Every car is one object matching this shape. This is the contract the whole app is built against — get this right first and everything downstream (compatibility rules, pricing, spec sheet) falls out of it automatically.

```ts
interface CarOption {
  id: string;
  name: string;
  priceAdd: number;          // 0 = included in base price
  hex?: string;               // only for paint options
  incompatibleWith?: string[]; // ids of options (from ANY category) this can't pair with
}

interface Car {
  id: string;                 // "mustang-gt-2026"
  make: string;
  model: string;
  year: number;
  bodyStyle: string;
  basePrice: number;
  modelPath: string;          // "/models/mustang-gt.glb"
  paintMaterialName: string;  // exact material name inside the GLB — see Phase 2
  thumbnail: string;
  specs: {
    horsepower: number;
    torque: string;
    zeroToSixty: number;
    topSpeed: string;
    drivetrain: string;
  };
  engineSoundCategory: "v8-muscle" | "i4-sport" | "v6-luxury" | "ev-hum" | "diesel-truck";
  options: {
    paint: CarOption[];
    engine: CarOption[];
    transmission: CarOption[];
    wheels: CarOption[];
    interior: CarOption[];
  };
  reviews: { author: string; rating: number; summary: string }[];
  compareWith: string[];      // other car ids to suggest in Compare mode
}
```

**Compatibility logic in one sentence:** when the user picks an option, check if its `id` appears in any currently-selected option's `incompatibleWith` array (or vice versa) — if so, grey it out and show "Not available with your current [engine/trim]." This single mechanism handles every "if it doesn't fit, show not possible" case you described, across every category.

---

## Design direction (hand this to Cursor in Phase 1, verbatim)

Generic AI-generated UI clusters around three looks: cream background with a serif headline and a terracotta accent; near-black with one acid-green accent; or a newspaper-style layout with hairline rules. Avoid all three. Ground the design in the actual subject — car culture, not generic "dark SaaS dashboard":

- **The car's selected paint color IS the UI accent color.** Buttons, the active tab underline, the price total, focus rings — all pull from whatever paint color is currently selected. It changes live as the user picks colors. This is the one signature move; keep everything else quiet around it.
- **Base palette:** graphite background (`#14151A`), off-white text (`#E9E7E2`), muted steel for secondary text/borders (`#6B7280`) — dynamic accent layered on top per above.
- **Typography:** a tabular/monospace face for every number on the page — price, horsepower, torque, RPM-style stats (e.g. IBM Plex Mono or JetBrains Mono), paired with a distinct grotesk for body/UI text (e.g. Space Grotesk or General Sans — skip the default-Google-Font look). Numbers should feel like a trip computer readout, not a spreadsheet.
- **Structural signature:** style the spec sheet like a real window sticker (Monroney label) — grid layout, fine-print footer, dotted separators between line items. It's a real automotive artifact, not a decoration.
- **Motion:** when price or specs change, count up / sweep like a gauge needle settling on a value, not a generic fade-in. Use sparingly — restraint reads as more premium than constant animation.

---

## Starter garage — aim for these 14, but source models first

**Sourcing order matters:** search Sketchfab (filter: Downloadable, license CC0 or CC-BY) for each car *before* locking in your final list. Free model quality and availability varies a lot — don't commit to a list of cars, then discover no usable model exists for half of them. Build the list around what you can actually find.

Suggested spread (sedan/SUV/sports/EV/truck variety, good for meaningful comparisons):

Ford Mustang GT · Tesla Model 3 · Toyota Corolla · Honda Civic Si · Ford F-150 · Jeep Wrangler · BMW 3 Series · Chevrolet Camaro SS · Porsche 911 (or a generic sports-car model if you'd rather sidestep the trademark question below) · Range Rover Sport-style SUV · Tesla Model Y · Mini Cooper · Hyundai Ioniq 5 · Dodge Challenger R/T

---

## Cursor extensions to install first

**Open the Extensions panel** — not "Customize" in the sidebar, which is for a different system (Plugins: connectors to external services like Atlassian, GitHub, or Slack, similar to MCP integrations). The Extensions panel has no icon of its own in Cursor's current sidebar — open it with `Ctrl+Shift+X` (`Cmd+Shift+X` on Mac), or via the top menu bar: **View → Extensions**.

Cursor pulls extensions from **Open VSX**, not Microsoft's official marketplace — not every extension that exists for VS Code is published there, and search matches the exact ID more reliably than the display name. Search these exact IDs:

- **Tailwind CSS IntelliSense** — search `bradlc.vscode-tailwindcss`. Confirmed on Open VSX, fully supports Tailwind v4's CSS-based config.
- **Oxc** — search `oxc.oxc-vscode`. Confirmed on Open VSX. The verified scaffold's default linter is oxlint, not ESLint (that's what `npm create vite` gives you now) — this adds real-time linting plus formatting with fix-on-save. Skip installing Prettier separately unless you specifically want its Tailwind-class-sorting plugin.
- **GLTF/GLB Viewer** — search `OHZIInteractiveStudio.ohzi-vscode-glb-viewer`. Confirmed on Open VSX. Preview a `.glb` file and inspect its materials directly inside Cursor — this is how you find the paint material name for Phase 2 without opening Blender just to look.

If a search still comes up empty: download the `.vsix` file straight from that extension's page on open-vsx.org, then in Cursor's Extensions panel use "..." → "Install from VSIX..." That always works regardless of what the in-app search finds.

Skip GitHub Copilot or any other AI-autocomplete extension — Cursor's own AI already does that job, and running two at once just means they compete over the same suggestion.

---

## Phase 1 — Project scaffold & design system

Paste this into Cursor first:

```
Create a new Vite + React 19 project called "car-configurator".

Setup commands (run these, versions are pre-verified to work together):
  npm create vite@latest car-configurator -- --template react
  cd car-configurator
  npm install
  npm install three @react-three/fiber @react-three/drei zustand framer-motion react-router-dom
  npm install tailwindcss @tailwindcss/vite

Configure Tailwind v4 (NOT v3 — do not create a tailwind.config.js, it's not needed):
  - In vite.config.js, import tailwindcss from '@tailwindcss/vite' and add tailwindcss() to the plugins array alongside react()
  - In src/index.css, replace the contents with: @import "tailwindcss";
  - Add an @theme block below the import defining --color-accent as a CSS custom property we'll update dynamically from JS (this becomes the live paint-color accent)

Folder structure:
  src/components/   (CarViewer, OptionPanel, PriceSidebar, SpecSheet, ComparePanel, ReviewList, EngineSoundButton)
  src/data/         (cars.js — array of car objects, empty stub array for now)
  src/store/        (configStore.js — Zustand store)
  src/pages/        (Garage.jsx, Configurator.jsx, Compare.jsx)
  public/models/    (for .glb files, empty for now)
  public/sounds/    (for engine sound clips, empty for now)

Design direction — apply this to every component from here on, not just the landing page. Generic AI-generated UI clusters around three looks: cream background with a serif headline and a terracotta accent; near-black with one acid-green accent; or a newspaper-style layout with hairline rules. Avoid all three — ground this in car culture instead:
  - The car's currently selected paint color IS the UI accent color everywhere (buttons, active tab underline, price total, focus rings) — it changes live as the user picks colors. This is the one signature move; keep everything else quiet around it.
  - Base palette: graphite background (#14151A), off-white text (#E9E7E2), muted steel for secondary text/borders (#6B7280), dynamic accent layered on top per above.
  - Typography: a tabular/monospace face for every number on the page — price, horsepower, torque (e.g. IBM Plex Mono or JetBrains Mono) — paired with a distinct grotesk for body/UI text (e.g. Space Grotesk or General Sans, not a default Google Font look). Numbers should feel like a trip computer readout.
  - Structural signature: style the future spec sheet like a real window sticker (Monroney label) — grid layout, fine-print footer, dotted separators.
  - Motion: when values change, count up / sweep like a gauge needle settling, not a generic fade-in. Use sparingly.

Build:
  - React Router with routes: "/" (Garage), "/car/:id" (Configurator), "/compare" (Compare)
  - Garage page: responsive grid of car cards (thumbnail, make/model/year, base price), with a search input that filters the grid live as you type against make + model + year — no results should show an empty state, not a blank grid
  - Dark theme applied globally via the design tokens above

Acceptance criteria: npm run dev runs with no errors, npm run build completes clean, Tailwind classes render correctly, the search filter narrows the grid in real time, dark theme is visible by default.
```

---

## Phase 2 — 3D viewer & car data layer

```
Define the Car and CarOption shape (plain JS with JSDoc comments is fine) exactly as follows:

  CarOption: { id: string, name: string, priceAdd: number (0 = included), hex?: string (paint only), incompatibleWith?: string[] (option ids from ANY category this can't pair with) }

  Car: {
    id: string,                 // "mustang-gt-2026"
    make: string, model: string, year: number, bodyStyle: string, basePrice: number,
    modelPath: string,          // "/models/mustang-gt.glb"
    paintMaterialName: string,  // exact material name inside the GLB to recolor
    thumbnail: string,
    specs: { horsepower: number, torque: string, zeroToSixty: number, topSpeed: string, drivetrain: string },
    engineSoundCategory: "v8-muscle" | "i4-sport" | "v6-luxury" | "ev-hum" | "diesel-truck",
    options: { paint: CarOption[], engine: CarOption[], transmission: CarOption[], wheels: CarOption[], interior: CarOption[] },
    reviews: { author: string, rating: number, summary: string }[],
    compareWith: string[]       // other car ids to suggest in Compare mode
  }

Compatibility rule: when the user picks an option, check if its id appears in any currently-selected option's incompatibleWith array (or vice versa) — if so, grey it out and show "Not available with your current [engine/trim]."

Populate src/data/cars.js with 3 fully-filled-out example car objects (I'll add the rest myself) using this schema, so every component downstream has real data to render against.

Build a <CarViewer> component using React Three Fiber:
  - <Canvas> with OrbitControls (drei) — restrict polar angle so the camera can't go below the ground plane
  - Load the selected car's model via useGLTF (drei), wrapped in React Suspense with a loading spinner fallback
  - Add a ground plane with ContactShadows (drei) and an Environment preset (drei — try "studio" or "city") for realistic paint reflections
  - Implement live paint recoloring: traverse the loaded GLTF scene graph, find the mesh whose material name matches the car's paintMaterialName field, and update its .color property reactively whenever the Zustand store's selected paint option changes

Important: not every free model will have a cleanly isolated body-paint material. Add a comment in the code noting that if paintMaterialName doesn't match anything, log a console warning — some downloaded models will need to be opened in Blender (free) first to isolate and rename the correct material slot before color-swapping works.

Wire the Garage page's car cards to navigate to /car/:id, and have Configurator.jsx read the :id param, look up the car in cars.js, and pass it into <CarViewer>.

Acceptance criteria: selecting a car from the garage loads its 3D model; orbit/zoom/pan work smoothly; changing a paint swatch instantly recolors the body in the live 3D view; an unrecognized car id shows a clean "not found" state instead of crashing.
```

---

## Phase 3 — Configurator logic, compatibility & price sidebar

```
Build the Zustand store (src/store/configStore.js) holding:
  - selectedCarId
  - selectedOptions: { paint, engine, transmission, wheels, interior } (each an option id or null)
  - a computed totalPrice = car.basePrice + sum of priceAdd across all selected options
  - a computed selectedItemsList = array of { category, name, priceAdd } for the sidebar
  - an isCompatible(candidateOptionId) function implementing the compatibility rule: check the candidate's incompatibleWith array against all currently-selected option ids, AND check whether the candidate id appears in any currently-selected option's own incompatibleWith array

Build <OptionPanel>: tabbed or sectioned UI for Paint / Engine / Transmission / Wheels / Interior. Each option renders as a selectable card showing name + price ("+$1,595" or "Included"). If isCompatible() returns false for an option given the current selection, grey it out, disable the click, and show on hover/tap: "Not available with your current [conflicting option name]."

Build <PriceSidebar>: sticky on desktop (right side), a bottom sheet/drawer on mobile. Lists base price, then every selected item with its price, then the running total — pulled directly from the store's selectedItemsList and totalPrice, so it never has to be manually kept in sync.

Implement shareable builds with NO backend: encode selectedOptions as a base64 JSON string in the URL query param (?build=...). On page load, if that param exists, decode it and restore the exact configuration into the store. Add a "Copy share link" button.

Acceptance criteria: picking an engine that conflicts with the current transmission immediately flags the transmission as needing reselection with a clear message; the sidebar total always exactly matches the sum of its own line items; reloading a URL with a ?build= param restores the identical configuration; the whole flow works with zero network requests.
```

---

## Phase 4 — Spec sheet, compare & reviews

```
Build <SpecSheet>, styled per the "window sticker" design direction from Phase 1 (grid layout, dotted separators, fine-print footer). Show horsepower, torque, 0-60, top speed, drivetrain, year, and the currently selected engine + transmission names. Horsepower and 0-60 should visibly update if the user's engine selection changes the effective numbers (use the selected engine option's own hp override if present, otherwise the car's base specs).

Build the Compare page (/compare): let the user pick up to 3 cars (default to the current car's compareWith list, with a manual add/remove option). Render a side-by-side table: make/model/year, price, HP, torque, 0-60, top speed, drivetrain. In each row, visually highlight the best value (highest HP, lowest 0-60, etc.) with the dynamic accent color.

Build <ReviewList>: render each car's reviews array (author, star rating, short text summary) in a clean card list. Add a code comment noting that if real third-party review integration is added later, it must summarize/link out rather than reproduce review text verbatim, for copyright reasons.

Acceptance criteria: spec numbers update live when engine selection changes; Compare renders correctly for 2 or 3 cars with no layout breakage; reviews display star ratings correctly rounded to the nearest half star.
```

---

## Phase 5 — Engine audio & visual polish

```
Add public/sounds/ with 5 category clips: v8-muscle.mp3, i4-sport.mp3, v6-luxury.mp3, ev-hum.mp3, diesel-truck.mp3 (I'll source these myself from royalty-free libraries).

Build <EngineSoundButton>: plays the clip matching the current car's engineSoundCategory using the Web Audio API (or a controlled <audio> element) with a short fade-in. Pressing again stops it. Guard against overlapping playback if a user clicks rapidly, and stop playback automatically if the user navigates away from the Configurator page.

Visual polish:
  - Auto-rotate the camera slowly when idle; pause auto-rotate on any user drag/interaction and resume after a few seconds of inactivity
  - Animate camera transitions when switching between cars (Framer Motion wrapping the canvas container, or an R3F spring on camera position) rather than an instant cut
  - Add 3-4 preset view buttons (Front, Side, 3/4, Interior-ish angle) that animate the camera to fixed positions
  - Optional: subtle bloom via @react-three/postprocessing on specular highlights — keep it restrained, this should read as premium, not oversaturated

Acceptance criteria: engine sound starts/stops cleanly with no overlapping audio; camera transitions feel smooth with no jank; preset view buttons move the camera to sensible, well-framed positions every time.
```

**Upgrade path, once the above works:** swap the static clips for a real-time procedural engine synthesizer instead (see "Where to actually get your assets" for the specific library) — it generates sound live from an RPM value rather than looping a sample, so it works for any car without sourcing audio at all, and can respond to interaction rather than just play/stop. Bigger lift (AudioWorklet setup), worth doing as a v2 once the core configurator is solid, not before.

---

## Phase 6 — Backend + database (optional, add only if needed)

Only build this if you want: user accounts / saved builds stored server-side, a non-technical way to add cars without redeploying, or user-submitted reviews.

```
Build a FastAPI backend with endpoints:
  GET /cars              — returns all cars (same JSON shape as the current src/data/cars.js, so the frontend swap is low-risk)
  GET /cars/{id}         — single car
  POST /reviews          — add a review (rate-limit this, basic profanity/length validation)
  POST /builds           — save a configuration, return a short shareable id
  GET /builds/{id}       — retrieve a saved configuration

Database: PostgreSQL via Supabase. Tables: cars, options, reviews, saved_builds. Write a seed script that migrates the existing static JSON data into these tables.

On the frontend, replace the direct `import cars from './data/cars.js'` with a fetch wrapper hitting the new API, behind an environment variable for the API base URL — keep the component-level data shape identical so components don't need to change.

Acceptance criteria: API responses match the exact shape the frontend already expects; saved builds return a working shareable short id; review submission has basic spam protection.
```

---

## Phase 7 — Deploy it, for free

**Frontend (required):**
1. Push the repo to GitHub.
2. Import it into [Vercel](https://vercel.com) → framework preset "Vite" → Deploy.
3. Live instantly at `yourproject.vercel.app`. Vercel's free Hobby tier gives ~100GB bandwidth and 1M function calls a month with no time limit — plenty for this. One real catch: Hobby is officially for **non-commercial personal use** per Vercel's terms; fine for a portfolio/learning project, but if you ever monetize this, you'd need Pro ($20/mo).

**Backend + DB (only if you built Phase 6):**
1. Deploy FastAPI to [Render](https://render.com)'s free web service tier. Real limits to know: it spins down after 15 minutes of inactivity and takes 30-60 seconds to wake back up on the next request — fine for a demo, noticeable for a "always-on" feel.
2. Create a [Supabase](https://supabase.com) project (free tier: 500MB DB, 1GB file storage, 50k monthly active users, commercial use is explicitly allowed). Free projects pause after 7 days with zero traffic — a free scheduled GitHub Action or UptimeRobot ping every few days keeps it alive.
   - *On Supabase vs. Neon:* Supabase is the call for this build. Neon's database layer is technically cleaner (scales to zero instead of pausing, no keep-alive needed), but Phase 6 as specified here wants review submission and possibly saved accounts — Supabase bundles auth and storage with the database so you're not wiring a second service together for that. Only reach for Neon if you strip Phase 6 down to plain data storage with no accounts at all.
3. Set the backend's `DATABASE_URL` env var to the Supabase connection string. Never expose it to the frontend — only the backend talks to the DB.
4. Set the frontend's API base URL env var to the deployed Render URL, and enable CORS on FastAPI for your Vercel domain.

**Custom domain (optional):** the `*.vercel.app` URL is free forever. A custom domain like `yourname.com` typically costs ~$10–15/year from a registrar (Namecheap, Porkbun, Cloudflare Registrar) — genuinely not free, flagging so it's not a surprise, but entirely optional.

---

## Where to actually get your assets

**3D models — start here:** [Kenney.nl's Car Kit and Toy Car Kit](https://kenney.nl/assets/tag:car) — explicitly CC0 (zero ambiguity, no attribution ever needed), consistent low-poly game-ready style, 45–100 vehicles per pack, built specifically for real-time engines. This is a more reliable first stop than a cold Sketchfab search: guaranteed license, guaranteed web-friendly poly count, consistent quality across the whole garage. Use it for a stylized/generic look.

**3D models — for exact real makes/models:** [Sketchfab](https://sketchfab.com/categories/cars-vehicles) — filter by Downloadable + license (CC0 needs no attribution, CC-BY needs a credit line). Quality varies a lot; check triangle count (aim under ~50k triangles per car for web performance) and whether the body paint is a separate material before committing to a model. Optimize with Blender's glTF export + Draco compression to keep each file in the 2–8MB range rather than raw scan sizes.

**3D models — AI generation, for filling gaps (real but limited):** tools like Meshy, Tripo AI, and 3D AI Studio now generate a textured 3D model from a text prompt in under a minute, and Tripo specifically is tuned for hard-surface objects like vehicles. Free tiers exist (roughly 100–200 credits, enough for a handful of models) but aren't unlimited, and asymmetric objects like cars are still prone to a "melted" or hallucinated look on the side the AI didn't clearly infer — treat this as a way to patch a couple of extra cars, not the primary source for the garage.

**Engine sounds — simple version:** [Pixabay](https://pixabay.com/sound-effects/search/car-engine/) (royalty-free, no attribution required, easiest option) or [Zapsplat](https://www.zapsplat.com/sound-effect-category/cars/) (2,200+ free car sounds, account required, some attribution terms). You only need ~5 category clips, not one per car.

**Engine sounds — more advanced version:** there's a free, open-source engine sound *synthesizer* ([Antonio-R1/engine-sound-generator](https://github.com/Antonio-R1/engine-sound-generator) on GitHub) built on the Web Audio API and based on published physically-informed engine acoustics research. Instead of a looped sample, it generates the sound live from an RPM parameter — meaning it works for any cylinder count/configuration without sourcing a single audio file, and can respond dynamically rather than just looping. More setup work (it uses an AudioWorklet), but genuinely closer to "real" than a static clip. See Phase 5.

**Specs for cross-checking:** two free, no-auth government sources cover this well together. [NHTSA vPIC API](https://vpic.nhtsa.dot.gov/api/) validates real make/model/year/body-class combinations. [FuelEconomy.gov's API](https://www.fueleconomy.gov/feg/ws/) (US Dept. of Energy/EPA, no key required) goes further — it returns real cylinder count, engine displacement, transmission type, and drivetrain for nearly every US-market vehicle back to 1984, which covers most of the `specs` object in the schema above. Neither gives horsepower, torque, or price — those you'll still hand-curate from publicly published manufacturer figures (facts aren't copyrightable, just don't copy marketing copy verbatim). For a bit more automated coverage later, Auto.dev offers 1,000 free API calls/month before it becomes paid.

---

## The IP/trademark reality (not legal advice, just a flag)

A 3D modeler's Creative Commons license covers *their* copyright in the file they made — it doesn't erase the fact that a real car's shape, badges, and name can carry separate trademark/trade-dress protection belonging to the manufacturer. Using real makes and models in a personal, portfolio, or learning project like this is extremely common and low-risk. If this ever became something you charged people for, that's the point to actually look into licensing, or lean toward more generic/"inspired by" designs instead. I'm not a lawyer — just flagging it so it's a deliberate choice, not a surprise later.

---

## Optional stretch: handle cars outside your garage

For a typed car that isn't in your curated list, instead of nothing: have the backend call the Claude API with a prompt like *"give a brief factual spec summary for [car] as JSON: engine, hp, torque, year, body style"* and render it as a text-only card labeled "AI-generated estimate — no 3D preview available." This is genuinely optional polish, not core scope, and needs its own Anthropic API key with its own usage-based cost — worth adding once the core garage experience is solid, not before.