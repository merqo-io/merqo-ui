# A quieter look for dashboards and forms

Status: proposal, nothing decided.

Applies to dashboards, admin screens and forms. Public pages keep `docs/public-page-rules.md`. This package ships no colour, font or radius values, so each idea below says whether it belongs here or in a kit's own tokens.

## What makes Apple's interfaces look clean

It is restraint, not glass effects.

- Spacing and alignment group things before boxes do ([Layout](https://developer.apple.com/design/human-interface-guidelines/layout), [Boxes](https://developer.apple.com/design/human-interface-guidelines/boxes)).
- One or two prominent buttons per view ([Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)).
- Regular to Bold text weights, not thin ones ([Typography](https://developer.apple.com/design/human-interface-guidelines/typography)).
- Translucent material only on floating controls, never on content ([Materials](https://developer.apple.com/design/human-interface-guidelines/materials)).

Apple's web app is a better model for us than its marketing pages. iCloud's stylesheet declares 14px control text, 30px and 36px controls, mostly 8px corners and 0.2s to 0.25s motion ([source](https://www.icloud.com/system/icloud.com/2646Build26/en-us/main.css)). Marketing pages use 17px text and pill buttons.

## What not to copy

- **Pale greys and default colours.** Apple's default system blue on white works out at 3.52:1, below the 4.5:1 that small text needs ([colours](https://developer.apple.com/design/human-interface-guidelines/color), [WCAG 2.2](https://www.w3.org/TR/WCAG22/)).
- **Glass over content.** It has been criticised for poor contrast and crowding ([review](https://www.nngroup.com/articles/liquid-glass/)).
- **Fonts, icons and page designs.** Apple's terms do not allow its San Francisco font files on websites ([fonts](https://developer.apple.com/fonts/)), and its guidelines bar imitating its website design ([guidelines](https://www.apple.com/legal/intellectual-property/guidelinesfor3rdparties.html)). We borrow principles only.

## Ideas for this package

| # | Today | Idea | Effect on kits |
|---|---|---|---|
| 1 | `Card` has a border and `shadow-sm`. | Drop the shadow and keep it for things that float, as the public page rules already do. | Every `Card` looks flatter. |
| 2 | A highlighted `DropdownMenu` or `Select` item has only a `bg-accent` fill, for mouse and keyboard alike. | Keep the quiet fill, and add an inset ring on `focus-visible` so keyboard users can see where they are. | Mouse users should see no change. This needs a browser check, because Radix also moves focus on hover. |
| 3 | The focus ring on fields and buttons is `ring-ring/50`. | Use the full `ring` colour, in a thinner 2px ring. | A clearer, neater ring. |
| 4 | `AdminVendorPage` has a label and value grid, but kits cannot use it on its own. | Consider exporting it, or a list version with thin lines between rows, for other detail screens. | New export, optional. |

`DataTable` already uses thin row lines, no stripes and no outer box, so it needs no change.

`Section` keeps `shadow-sm` by an earlier decision, so it is left out of idea 1. If `Card` changes and `Section` does not, the two will look different side by side.

## Ideas for each kit's tokens

- A light neutral page with white surfaces, so cards need less border.
- Two border strengths: faint `--border` for lines that only decorate, and `--input` at 3:1 or more so a field's edge can be seen. This repository's preview theme gives both the same pale grey, so it is not a guide for `--input`.
- One accent colour, for actions and the current item only.
- Secondary text at 4.5:1 or more on every surface it sits on.

## Limits of this research

- Sizes come from public stylesheets, which show what is declared, not every screen.
- No signed-in Apple data table was seen, and Apple publishes no figures for row height or cell padding.
- Apple's guidelines are written for native apps. Applying them to the web is our reading.
- Nothing here has been tried in a kit.

## Questions for reviewers

1. Should `Card` lose its shadow, and should `Section` follow?
2. Is the keyboard ring in menus and selects wanted?
3. Should the focus ring use the full `ring` colour?
4. Would more than one kit use a shared label and value layout?
