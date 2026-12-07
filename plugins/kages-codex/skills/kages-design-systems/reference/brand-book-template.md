# README.md brand-book template

Agents read the README before building on the system and follow it by token name. Write rules a reader
can act on, each naming the tokens it is about. Delete any heading the sources say nothing about; never
fill one with generic advice.

```markdown
# <Product> design system

One paragraph: what the product is, who uses it, and the feeling the interface aims for
("a warm paper canvas, ink for the thing to do next").

Where things live: the files in the product these tokens come from (`src/styles/globals.css`, `tailwind.config.ts`).

## Principles

- **<Rule in three words>.** One or two sentences, naming tokens: "The one primary button in a view is
  `color-interactive-primary`; nothing else is a solid fill."

## Colour

- Ground and surfaces: which token is the page, which the card, which the inset.
- Text: `color-fg-primary` for…, `color-fg-secondary` for…, the smallest/quietest for….
- Action and selection: the primary fill and the label on it; links; the selected state.
- Meaning: one line per status colour (success, warning, error, info, any brand-specific meaning) with its
  background pair. Always pair colour with a word or icon.
- Brand colours: where they appear (logo, marks) and that they are not text colours, if so.
- Dark: how the same tokens behave in dark (surfaces step lighter as they rise, and so on).

## Type

- Families and what each is for (`display` for titles only…).
- Which style for which element: `title-page` for the single h1, `title-section`, `body`, `caption` floor.
- Weights in use, case (sentence case), numerals (tabular for figures).

## Layout

- Widths (`page-max`, `reading-max`), gutters and vertical rhythm by `space-*` token.
- Radii: which `radius-*` for which element. Borders versus shadows: what each `shadow-*` is for.

## Components

- The handful the product is built from, one line each: what it is and the tokens it uses.

## Voice

- How the product speaks: person, button wording (verb + noun), empty and error states, dates.

## Do and don't

- Do: …  Don't: … (concrete: "Don't put text on `brand-green`; it is 3.2:1 on white.")
```

Keep it under about 10 KB: it is read at the start of every build. Longer material (a page catalogue, a
component inventory, an adoption log) goes in its own section file, which the design-system Kage shows in
its Brand book tab and agents open when they need it.
