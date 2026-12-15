# LAYRBENCH — website

Public landing page for LAYRBENCH, a modular material-qualification and
capacitive-touch calibration bench (in development).

It's a dependency-free static site: semantic HTML, one stylesheet, vanilla
JavaScript, inline SVG and Canvas. There's no build step, framework or external
request. All graphics are drawn in code, with no image files apart from the favicon.

## Run locally

```powershell
powershell -ExecutionPolicy Bypass -File serve.ps1 -Port 4173
```

Then open http://localhost:4173/. Any static file server works as well, and
`index.html` also opens directly from disk.

## Structure

| Path | Purpose |
| --- | --- |
| `index.html` | All ten sections, the dialogs (report preview and privacy notice), and SEO metadata |
| `css/styles.css` | Design tokens, layout, the responsive breakpoints (1100 / 960 / 640 px), print styles for the report, and reduced-motion handling |
| `js/iso.js` | Isometric renderer that draws the instrument from 3D primitives: main unit, dock, cartridges, holder, coupon, stylus and USB, plus the top-down cartridge art. It drives the hero, the labelled exploded view and the workflow stepper |
| `js/main.js` | Navigation, scroll progress, reveal animations, hero assemble/explode sequence, dialogs and the contact form |
| `js/visuals.js` | Material lab canvas (B), sticky 5-step workflow, passive probe scan (D), touch-test cross-section (E), cartridge swap and interface close-up (C), report flow (G) and the closing field canvas |
| `js/dashboard.js` | Interactive demo dashboard (F), stack comparison table (section 8), sample report modal and the CSV/JSON exports |
| `serve.ps1` | Small PowerShell static server for previewing the site |

## Honesty rules built into the content

- Product drawings are labelled conceptual. Features are described as proposed, and the status strip says "research prototype, not commercially available".
- Every dashboard, comparison, report and export value is **synthetic demo data** generated in the browser and labelled as such. Verdicts are relative to the user-editable acceptance criteria.
- The material lab is a qualitative illustration. Its permittivity figures are given as typical literature ranges.
- The metallised overlay is shown as outside the supported range, not as supported.
- The site has no prices, customer logos, testimonials, patent claims or accuracy numbers.

## Before public launch

1. **Contact form backend.** The form validates its input and builds a message the visitor can copy, but it **sends nothing**. Connect it to a form endpoint or CRM, update the notice text in `index.html` (`.form-notice`) and the success message in `js/main.js`, and add spam protection.
2. **Privacy policy.** The privacy dialog only describes this preview, which collects no data. Replace it with a real policy before collecting any data or adding analytics.
3. **Domain metadata.** Add a canonical URL, an `og:url` and an `og:image` once the domain exists.
4. **Fonts (optional).** The CSS asks for Inter and JetBrains Mono and falls back to system fonts. To get those fonts everywhere, self-host them and add `@font-face` rules.
5. **Real data.** Replace the demo datasets in `js/dashboard.js` (`STACKS`) only with measured, validated results, and keep the labelling accurate.
