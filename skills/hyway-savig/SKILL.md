---
name: hyway-savig
description: Work effectively and efficiently with my savig GitHub project (hynding/savig) to create animated assets, headlessly through its MCP server or `@savig/core` API, or by running the browser editor. Exports SVG, Lottie, GIF, sprite sheets, MP4 and interactive HTML bundles.
---

# Hyway SaViG

> Status: drafted from the savig README and CLAUDE.md. See `skills/README.md` for the plan.

Savig (https://github.com/hynding/savig) is a browser-based vector animation studio (Flash/Animate style): vector tools, timeline keyframes, tweens, symbols, bones, masks, filters, scenes, audio and interactivity. Everything the editor does is also available to agents headlessly. Live editor: https://hynding.github.io/savig/

## Pick the right surface
| Need | Use |
| --- | --- |
| Create an asset from a description | MCP server (`pnpm mcp`, registered by the repo's `.mcp.json`) |
| Script or batch generation in code | `@savig/core` (builders, DSL) and `@savig/core/node` (renders) |
| Manual visual tweaking | Editor: `pnpm dev` at http://localhost:5173 |
| Change savig itself | Follow the repo's `CLAUDE.md` |

## Setup
- Needs Node 20+ and pnpm. In a clone of the repo: `pnpm install`.
- MCP clients: point at `pnpm mcp` or `node_modules/.bin/tsx packages/mcp/src/main.ts` (stdio).
- Projects save as `.savig` files (local-first; no account needed).

## Efficient workflow
1. **Clarify the asset:** purpose, canvas size, duration, loop or one-shot, palette, and target format. Ask the user if any is unknown.
2. **Start from a template** (`list_templates`, `load_template`) or a motion preset (`list_motion_presets`, `apply_motion_preset`) when one fits.
3. **Prefer the compact JSON DSL** (`new_short` / `load_dsl`, `compileShort`) for the first draft: one structured document is more reliable than dozens of imperative edits. Use `get_dsl` to read a project back and re-edit it. The DSL covers shapes (rect, ellipse, path) with a base transform and keyframe tracks; use imperative tools for the rest (groups, symbols, bones, masks, scenes, audio, behaviors).
4. **Refine with focused tools:** `set_keyframe`, `move_to`, `fade`, `draw_on`, `reveal`, `set_modifier` (wiggle, loop, ping-pong), `add_filter`, `create_mask`, `add_bone` and `pose_ik`, `add_scene` and `set_scene_transition`, `add_audio_clip`, `add_behavior`.
5. **Check often:** `describe` and `validate` after each batch of edits; `render_frame` at key times to see the result (most tools return a thumbnail).
6. **Export** to the format the user needs (below), then report the file path.

## Export targets
| Format | Tool or output | Use for |
| --- | --- | --- |
| Animated SVG | `export_svg` (SMIL or CSS) | Web graphics, small and scalable |
| Lottie JSON | `export_lottie` | lottie-web, iOS, Android |
| GIF | `render_gif` | Previews, chat, docs |
| Sprite sheet | `render_sprite_sheet` | Games |
| PNG frame | `render_frame` | Stills, thumbnails |
| HTML bundle (`.zip`) | Editor export | Interactive pieces with the runtime player |
| MP4 | Editor export (ffmpeg.wasm) | Video |

Some features can't be expressed in Lottie; the exporter warns, so surface those warnings to the user.

## Tips for efficiency
- Name objects meaningfully so later edits and `describe` output are readable.
- Build reusable pieces as symbols; keep scenes short and compose with transitions.
- Keep easing consistent (custom Bézier for polish); prefer presets over hand-keying common motion.
- Loop assets: end on the start pose, or use loop and ping-pong modifiers.
- Render a few frames rather than a full GIF while iterating.
- Keep the asset in a small, flat structure; avoid hidden dependencies on editor-only guides.

## When contributing to savig
- Read its `CLAUDE.md` first. A change is ready when `pnpm typecheck`, `pnpm lint`, `pnpm test` and `pnpm e2e` pass.
- Features ship in the editor and for agents (core builder, `describe`/`validate`, DSL where it fits, MCP tool) and must render in every renderer.
- After changing engine code that the runtime imports, run `pnpm build:runtime`; never hand-edit generated files.

## TODO
- Add worked recipes (logo reveal, loading spinner, character walk cycle, UI micro-interaction)
- Confirm the preferred default output location and naming for generated assets
