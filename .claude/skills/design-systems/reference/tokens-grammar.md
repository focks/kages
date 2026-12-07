# tokens.json grammar (Claude Artifacts list format)

Every family is a **list** of `{name, value, usage}`. Names are 1-64 letters, digits, `.`, `_` or `-`,
starting with a letter or digit, and unique across all families. Each token is kept whole or dropped with
a path and a reason; import lists every drop.

```json
{
  "name": "Acme",
  "version": 1,
  "color": {
    "themes": [{ "id": "light", "name": "Light" }, { "id": "dark", "name": "Dark" }],
    "tokens": [
      { "name": "brand-blue", "value": "#2b59c3", "usage": "Logo and marks only; not a text colour." },
      { "name": "color-bg-secondary", "value": { "light": "#f7f6f3", "dark": "#14161c" }, "usage": "Page canvas behind every dashboard page." },
      { "name": "color-fg-accent", "value": { "light": "{brand-blue}", "dark": "#9db8f4" }, "usage": "Links and inline text actions; the only blue text." }
    ]
  },
  "type": {
    "fonts": [],
    "families": { "sans": "Inter, system-ui, sans-serif", "display": "Lexend, Inter, sans-serif", "mono": "\"JetBrains Mono\", monospace" },
    "groups": [
      { "name": "Titles", "family": "display", "styles": [
        { "name": "title-page", "fontSize": "26px", "lineHeight": "34px", "fontWeight": 600, "letterSpacing": "-0.01em", "sample": "Worksheets", "usage": "The single h1 of every page." }
      ] },
      { "name": "Text", "family": "sans", "styles": [
        { "name": "body", "fontSize": "14px", "lineHeight": "20px", "fontWeight": 400, "usage": "The default: descriptions, table cells." }
      ] }
    ]
  },
  "spacing": { "tokens": [{ "name": "space-4", "value": "16px", "usage": "Gap in card grids; mobile page gutter." }] },
  "radius": { "tokens": [{ "name": "radius-md", "value": "8px", "usage": "Buttons, inputs, nav items." }] },
  "shadow": { "tokens": [{ "name": "shadow-md", "value": { "light": "0 4px 12px rgba(27,34,51,0.08)", "dark": "0 4px 12px rgba(0,0,0,0.5)" }, "usage": "Menus and toasts only; cards have none." }] },
  "size": { "tokens": [{ "name": "page-max", "value": "1152px", "usage": "Width of every dashboard content column." }] },
  "meta": { "source": "acme/app src/styles/globals.css", "kages": { "base": "core", "roles": { "paper": "color-bg-secondary" } } }
}
```

| Part | Accepts | Dropped when |
| --- | --- | --- |
| `color.themes` | up to 8 `{id, name}` | id not unique or not a valid name |
| colour `value` | hex, `rgb()`, `hsl()`, `oklch()` with plain numbers, or `{alias}` of another colour; a string (every theme) or `{themeId: value}` | `var()`, `color-mix()`, named colours, an alias to a missing colour or a cycle; a key that is no theme id is ignored |
| `type.families` | key → comma-separated font names | anything but names in the stack |
| `type.groups` | `{name, family, styles}`, `family` a key of `families` | unknown family |
| type style | `fontSize`, `letterSpacing` lengths; `lineHeight` number or length; `fontWeight` 1-1000; optional `sample`, `usage` | a value that does not parse |
| `spacing`, `radius`, other families | lengths (`px`, `rem`, `em`, `%`) or bare numbers; other families also `ms`, `s`, `vh`, `vw`, `ch`, `fr`, `deg` | anything else |
| `shadow` | `[inset] x y [blur [spread]] colour`, comma-separated, or `none`; per theme allowed | `var()` or extra words |
| `meta` | any JSON up to 8 KB; import reads `meta.kages.base` and `meta.kages.roles` | larger |

Limits: 600 colours, 12 type groups, 80 type styles, 60 tokens per other family, 8 other families,
usage notes 600 characters (longer is cut), samples 200. README and each section up to 64 KB, at most 8 sections.

A DTCG/W3C file (`$value`, `$type`, nested groups) is converted on import: `color`, `dimension`,
`duration`, `fontFamily`, `shadow` and `typography` tokens are placed; any other type is listed in `dropped`.
