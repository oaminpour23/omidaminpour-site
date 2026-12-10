# Design direction: B · Systems grid (picked by Omid, 2026-12-10)

Clean, precise, "polished internal tool". Story-first layout: hero → stats → about → experience timeline → work cards → contact.

## Type
- Display and body: **Inter** (400/500/600/700)
- Labels, metadata, dates, chips: **JetBrains Mono** (400/500), uppercase labels with `// ` prefix in accent color, letter-spacing .12em

## Color tokens
| Token | Light | Dark |
|---|---|---|
| `--bg` | `#fafbfc` | `#0b0f17` |
| `--surface` | `#ffffff` | `#111723` |
| `--ink` | `#0f172a` | `#e6ebf3` |
| `--muted` | `#5b6474` | `#8a94a7` |
| `--line` | `#e3e7ee` | `#1f2736` |
| `--accent` | `#0f9d8a` | `#2dd4bf` |
| `--accent-ink` | `#ffffff` | `#0b0f17` |

Theme follows the system, with a header toggle that persists to localStorage.

## Motifs
- Dot-grid background (`radial-gradient(var(--line) 1px, transparent 1px)`, 22px), fading out down the page
- Stats row: 3 cells joined by 1px hairlines, 14px radius
- Timeline: accent status dot with soft halo per entry; chips in mono, accent-tinted for highlighted skills
- Cards: 14px radius, 1px line border, hover lifts 3px and borders in accent; lock line in mono accent
- Max width 1040px, 28px side padding; sections separated by 1px lines, 64px vertical rhythm

Reference mockup: `.superpowers/mockups/homepage-directions.html` (direction B), kept locally, not committed.
