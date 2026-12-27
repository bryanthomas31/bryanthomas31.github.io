# Bryan Thomas Portfolio

Live at **[bryanthomas31.github.io](https://bryanthomas31.github.io)**.

A scroll-driven portfolio for a performance marketing lead. A particle orb opens the page, unwinds into a rising returns curve and settles beside six brand case studies and the AI tools I build. Each one opens a full page with the challenge, my role, what I did and how it was measured, while the orb re-forms into a matching shape.

## How it is built

- One HTML file for the interactive page. `tools/build.mjs` adds search tags, structured data and a text version of the work, and writes a plain page per case under `work/`, plus `sitemap.xml` and `robots.txt`
- Three.js (r128, from cdnjs) renders two particle sets of about 13,000 points with a custom shader. Each result shape is a morph target, and each shape has its own animation in the vertex shader
- Every section reserves free space for the orb, so it never sits behind text
- The transition from the hero to the results plays out in full at its own pace, however fast you scroll. A click, a tap or Esc skips it
- Falls back to a static page on small screens, without WebGL, and when reduced motion is on

## Notes

Client names are anonymised except where I worked in-house. Numbers are the ones I can stand behind, with how each was measured shown on the page.
