# Typography

Text sizing is token-driven, not ad hoc. There are two layers: a fixed
pixel scale, and a set of named types built on top of it.

## Layer 1 — the scale (`app/globals.css`)

The `@theme` block in `globals.css` redefines Tailwind's own font-size
scale:

| Utility class | Value |
|---|---|
| `text-xs`  | 11px |
| `text-sm`  | 13px |
| `text-base`| 14px |
| `text-lg`  | 17px |
| `text-xl`  | 24px |
| `text-2xl` | 42px |

Because this overrides Tailwind's built-in scale (not a separate
namespace), **every** `text-sm`/`text-lg`/etc. class anywhere in the
app reads from these six values. There is no other place in the
codebase that hardcodes a font size — arbitrary values like
`text-[13px]` should not reappear; if one does, it's a regression.

To change a size everywhere it's used, edit the value here. For a
responsive tweak (e.g. smaller body text on narrow screens), override
the same custom properties inside a `@media` block in the same file —
no component changes needed.

## Layer 2 — named types (`components/ui/text.tsx`)

A `<Text variant="...">` component (built with `cva`, same pattern as
`Button`) bundles size + weight + case + tracking for each real,
repeated role found in the UI:

| Variant | Size | Role |
|---|---|---|
| `hero` | 42px | The one big number (dashboard month total) |
| `title` | 24px | Page heading (`<h1>` on each page) |
| `heading` | 17px | Dialog titles |
| `overline` | 13px | Small-caps label above a page/section heading |
| `eyebrow` | 11px | Small-caps label inside a card or dropdown |
| `label` | 14px | Emphasized/form-adjacent text |
| `body` | 13px | Default text (default variant) |
| `small` | 11px | De-emphasized meta text |

Usage:

```tsx
<Text as="h1" variant="title">Transactions</Text>
<Text as="p" variant="overline" className="mb-0.5">History</Text>
```

`as` controls the rendered tag (defaults to `span`); `className` is
merged on top via `cn`/`tailwind-merge`, so per-instance color or
spacing overrides (e.g. `className="text-[#555]"`) still work without
touching the variant itself.

`CardTitle`, `SelectLabel`, and `DialogTitle` (in `components/ui/`)
render through `textVariants` internally, so anything using those
already inherits this system without needing `<Text>` directly.

## Making a change

- **One element looks wrong** (e.g. a specific label is too small):
  swap its variant, or adjust that one instance's `className`.
- **A whole category looks wrong everywhere** (e.g. all body text
  feels cramped): change the token value in `globals.css` — every
  variant that references it updates at once.
- **Nothing in the scale fits**: add a new step to the scale and/or a
  new variant, rather than reaching for an arbitrary `text-[Npx]`
  value. The scale is intentionally small (6 steps) but not closed.
