# ZEUS | Two Worlds, One Brain

Hamza Slimani's portfolio has two entrances. Engineer is the workbench for embedded systems, IoT, software, research and the stories behind the builds. Create is the studio for procedural prints, design, editing, CAD and sailing.

[Portfolio](https://about-me-alpha-cyan.vercel.app/) · [GitHub repository](https://github.com/Hamza140926/About_me)

## Run locally

```sh
python -m http.server 8765 --bind 127.0.0.1
```

Open [Engineer](http://127.0.0.1:8765/#engineer) or [Create](http://127.0.0.1:8765/#create). The site uses plain HTML, CSS and JavaScript with locally hosted Chakra Petch, Inter, JetBrains Mono and Instrument Serif fonts. There is no build step.

In Engineer, open **Command terminal** or press **Ctrl + `**. Type `help` for the local commands, use the arrow keys for command history, and press **Escape** to minimize it. The `debug` command prints simulated diagnostics. The `create` and `engineer` commands use the same world switch as the header.

In Create, try the three procedural studies and use **New variation** to redraw the current one. These visuals were made for the site. **FX** switches between full and calm motion, with the system preference used initially. The active world and motion choice are saved locally. A direct world or section link takes precedence over the saved world.

## Site structure

- `index.html` holds both worlds as semantic HTML. Project inspections and water-system diagram nodes use native disclosure controls.
- `style.css` defines shared controls and motion. `worlds.css` defines the distinct workbench and studio layouts, the project visuals and the world transition.
- `script.js` handles fragment navigation, the console, boot log, world transitions, recurring glitch timing and motion settings. The profile, world navigation and native inspections work without JavaScript.
- `print.js` draws the three procedural studies and pauses rendering when the print is offscreen, the tab is hidden or Calm mode is selected. The studio includes a static SVG fallback.
- `fonts/` contains the self-hosted Latin WOFF2 typefaces and their open font licenses.
- `favicon.svg` and `zeus-social.png` are ZEUS brand graphics. `robots.txt` and `sitemap.xml` use the canonical Vercel address.

## Optional media

- Raspberry Pi 4 bench photos or a headless boot and SSH capture.
- Water quality prototype photos, a rack-and-pinion CAD render or a labeled two-node wiring diagram.
- Atmospheric monitoring enclosure renders and a photo of any printed parts.
- Greenhouse architecture diagram or a ThingsBoard screenshot with private data removed.
- BUS-CoT plots and explainability figures cleared for public sharing.
- ScanToSee, FIRMA and AutoCare screenshots, plus Quantum Sprint controller photos and original creative work for a gallery.

Add a CV download only when an explicitly approved public PDF is available. Review local changes before publishing through Vercel.

See the [animation acceptance checklist](ANIMATION-CHECKLIST.md) for the original effects and local verification coverage.

## Mobile overflow check

At widths 320, 360, 375, 390, 412 and 430 pixels, open both [Engineer](http://127.0.0.1:8765/#engineer) and [Create](http://127.0.0.1:8765/#create) in a responsive browser viewport. After each world loads, run this in DevTools.

```js
const page = document.documentElement;
console.log({ viewport: page.clientWidth, overflow: page.scrollWidth - page.clientWidth });
```

Expected overflow is at most one pixel.
