---
name: Armite
description: A compact app picker for Windows ARM64.
colors:
  ink: "#191c19"
  paper: "#ffffff"
  citron: "#d8f297"
  selected: "#f4fbe6"
  focus: "#3868c4"
typography:
  display:
    fontFamily: "Manrope, sans-serif"
    fontSize: "3.25rem"
    fontWeight: 770
    lineHeight: 1.2
    letterSpacing: "-.05em"
  body:
    fontFamily: "DM Sans, sans-serif"
    fontSize: "0.9375rem"
rounded:
  control: "10px"
  panel: "20px"
spacing:
  row: "14px"
  phone-gutter: "18px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.control}"
    height: "44px"
---

# Armite app picker

The first screen should show real apps, even on a phone. The citron keyboard banner identifies the platform and offers a shortcut to starter packs. Keep its image decorative. App artwork, names and descriptions should carry the catalog itself.

## Reading and selection

Use Manrope for headings and DM Sans for controls and metadata. Dark mode follows the operating system until the user chooses a theme. Use the semantic variables in `docs/styles.css`. Keep high-contrast checks, focus outlines and selected counts alongside changes in color.

Use one list with fine rules, native checkboxes, aligned download actions and one source button per app. The sticky category rail becomes a select below 1024 px. At phone sizes the info dialog carries full package details. Keep special architecture labels and alternate formats visible on the row.

## Feedback

Show the tray only when the selection has items. Keep the count visible, use native dialogs for focused tasks and respect reduced motion. Keep selection state when a filter hides an app. See `design/app-picker.md` for verification steps.
