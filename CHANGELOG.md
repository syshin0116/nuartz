# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

## [0.5.1] - 2026-12-18

### Security
- `%%comments%%` that span paragraphs, lists, or headings were published. Comments are now removed when notes are read, so they also stay out of search, previews, descriptions, tags, and the Markdown and `llms` output. An unclosed `%%` hides the rest of the note, as in Obsidian.

### Changed
- `#` tag search in the starter loads tag names from `/api/tags` instead of the full-text index at `/api/search`, which holds the text of every note.

### Fixed
- `==highlights==` escape their text and may contain other formatting (`==**bold** text==`). Text such as `==a<b==` used to break the page.
- Callout titles keep inline formatting (`> [!tip] **Bold** title`) instead of losing it to the body.
- `[[#Heading]]` is labelled `Heading`, not ` > Heading`.
- A `published` value other than a boolean, such as a publish date, is kept instead of being replaced with `true`.
- Markdown links and images to attachments keep their query and fragment (`[p.3](paper.pdf#page=3)`), and the file is looked up without them.

## [0.5.0] - 2026-11-03

### Security
- `getAllMarkdownFiles` skips dot-folders such as `.trash` and `.obsidian`, so notes deleted in Obsidian are no longer published.
- `getMarkdownBySlug` returns `null` for slugs that leave the content directory or point at hidden paths.

### Fixed
- The `resolveTag` doc comment now matches `defaultTagHref`, which encodes the whole tag.
- `![[file.png]]` finds attachments anywhere in the vault by file name, as Obsidian does (exact path, then relative to the note, then unique name), instead of assuming the note's own folder.
- Frontmatter `tags` and `aliases` written as a comma-separated string (`tags: a, b`) or with the singular keys `tag` / `alias` are read as lists; leading `#` is stripped. Previously the string was split into characters.
- `draft: "true"` and `published: "false"` written as strings hide notes like their boolean forms.

### Added
- `toStandardMarkdown` converts a note into portable CommonMark (no frontmatter or comments, wikilinks and embeds as absolute links).
- `RenderResult.excerpt`: plain text of the leading paragraphs, used when a note has no `description`.
- `theme.defaultMode` config (`"system"`, `"light"`, `"dark"`).
- Obsidian embeds: image size (`![[img.png|300]]`, `|300x200`, `![alt|300](img.png)`), video, audio and PDF embeds, YouTube and external video URLs, download links for other files, and a visible marker for missing attachments.
- Standard Markdown links to notes (`[x](note.md)`, `[x](note#heading)`) resolve like wikilinks and count as backlinks; relative Markdown images and file links resolve as attachments.
- Foldable callouts (`[!type]-` closed, `[!type]+` open) render as `<details>`/`<summary>`; any callout type is accepted, and `[!type|metadata]` is exposed as `data-callout-metadata`.
- Block references: `^id` on a list item names the item; `![[note#^id]]` finds blocks nested in lists.
- `createAssetResolver` for Obsidian-style attachment lookup.
- `resolveAsset(target, filePath)` render option for attachment URLs (default unchanged: `/api/content/<path>` relative to the note's folder).
- `normalizeFrontmatter` and `isUnpublished`, used by `getAllMarkdownFiles`, `getMarkdownBySlug`, and `renderMarkdown`.
- `isHiddenContentPath` for applying the same visibility rule to assets.
- `site.verification` config for search engine ownership tokens.
- Obsidian Canvas: `parseCanvas`, `canvasBounds`, `canvasEdgeGeometry`, and `normalizeCanvasColor` for JSON Canvas 1.0 files. The starter publishes each `.canvas` file as a page with pan, zoom, fit-to-view, and keyboard controls; canvas text is searchable and canvas links appear in the graph.
- Obsidian Bases: `parseBase`, `evaluateBase`, and `renderBaseViewHtml` evaluate a static subset of `.base` files (filters, formulas, table, cards, and list views with sort, limit, and groupBy) over published notes. Unsupported expressions become notices instead of build errors. The starter publishes `.base` files as pages with view tabs and renders `![[file.base]]` embeds.
- `renderBase` render option and `remarkBaseBlock` for ```` ```base ```` code blocks.
- `getContentFiles` and `assignPageSlugs` for publishing non-markdown files as pages. A `.canvas` or `.base` file whose URL is taken by a note is published at `<name>-canvas` or `<name>-base`.
- `createNoteResolver` accepts an optional `path` per entry, so `[[overview.canvas]]` resolves to that file's page.

## [0.4.1] - 2026-11-02

### Fixed
- Declare `@types/mdast` as a dependency, since the published type declarations import from `mdast`. Strict installers such as pnpm no longer report missing types.
- Emit hast `className` values as arrays to match `@types/hast` 3.0.5. Rendered HTML is unchanged.

### Changed
- Declare `engines.node` `>=20`.

## [0.4.0] - 2026-10-25

### Added
- Selectable 2D, 3D, VR, and marker-based AR graph views with shared note selection and on-demand spatial assets.
- Package-level integration guide with a build-time usage example and required Next.js settings.
- `resolveTag` render option and `defaultTagHref` for custom inline tag URLs, plus `inlineTags` on render results.

### Fixed
- Inline tags follow Obsidian's rules: a tag needs whitespace or a line start before `#`, may start with a letter of any script and continue with marks, digits, `_`, `-`, and `/`, and is never taken from code, link labels, URL fragments, or escaped `\#`.
- Each inline tag renders as one anchor instead of an empty duplicate followed by the real link.
- Default inline tag URLs URL-encode the whole tag, matching tag badges and the `/tags/[tag]` route.

### Changed
- Animate connected 2D nodes during dragging, with reduced-motion support and a 250-node limit.
- Apply `contentDir` and feature switches from `nuartz.config.ts` during rendering, data generation, and starter UI composition.

## [0.3.0] - 2026-09-07

### Added
- All-notes browsing with URL-backed filtering and sorting.
- Two-hop graph exploration with note search, connection details, keyboard controls, and reduced-motion-aware transitions.
- Note, section, and block embeds with cycle protection, plus frontmatter ordering for navigation.

### Fixed
- Share Unicode, relative-path, and alias resolution across wikilinks, backlinks, and graph generation.
- Keep inline tags consistent across search, graph, and note listings.
- Correct mobile navigation overflow and restore diagram, image zoom, and code-copy behavior after navigation.
- Content validation uses the public `nuartz/markdown` export.
- Package builds remove stale output before compiling.

### Changed
- Simplify document navigation, reading layout, and lazy-loaded search.
- Move graph layout into a Web Worker, batch large SVG creation, and avoid repeated layout during selection and dragging.
- Restored CI quality gates for type checking, tests, validation, package inspection, and production builds.
- Added contributor, security, issue, and pull request documentation.

## [0.2.0] - 2026-04-29

### Added
- Build-time Graphviz and D2 diagram rendering.
- `summary` support in the `Frontmatter` type.
- Complete Nuartz documentation site content.

### Changed
- Moved `renderMarkdown` to the `nuartz/markdown` export to keep browser-safe imports separate.

### Fixed
- URI-encoded slugs are decoded before content lookup.
- Improved graph view sizing and interaction behavior.

## [0.1.9] - 2026-03-23

### Fixed
- **Unicode wikilink resolution** — `\w` regex stripped non-ASCII characters (Korean, Japanese, Chinese, etc.) from wikilink targets, causing 404s. Replaced with `\p{L}\p{N}` unicode-aware character classes.

## [0.1.8] - 2026-03-23

### Fixed
- **Relative image paths in wikilinks** — `![[attachments/image.png]]` now resolves relative to the current file's directory, not the content root. Previously, images in subdirectories (e.g. `![[attachments/sub/image.png]]` from `AI/post.md`) would 404 because the path wasn't prefixed with the file's directory.

### Added
- `filePath` option in `RenderOptions` — pass the current file's path to enable relative image resolution

## [0.1.7] - 2026-03-14

### Fixed
- **Inline math support** — enable `$...$` for inline math, `$$...$$` for block math (matching Obsidian behavior)
- **Graph view dark mode** — nodes were invisible because `hsl()` wrapped oklch CSS variables, producing invalid colors
- **Graph view tag styling** — tag nodes now use muted gray instead of accent color

### Changed
- Updated LaTeX docs to reflect single dollar inline math syntax

## [0.1.6] - 2026-03-13

### Fixed
- **Blog pagination** — converted from query string to path-based SSG
- **Backlink regex** — improved accuracy to match original quality
- **Performance** — lazy-load search index, static graph API, optimized backlinks

## [0.1.5] - 2026-03-08

### Added
- **GitHub Pages support** — static export mode with prebuild script that generates `graph.json`, `preview-index.json`, and copies media files. Deploy with the included GitHub Actions workflow.
- **Tooltips on header buttons** — Search, GitHub, Reader Mode, Theme Toggle now show tooltips on hover
- **Dependabot** — automatic dependency update PRs for npm packages and GitHub Actions

### Fixed
- **Full-text search actually works now** — cmdk was overriding FlexSearch results with its own slug-based filter. Disabled cmdk's built-in filter so FlexSearch content/tag search works correctly.
- **Cursor pointer on all buttons** — all buttons now show pointer cursor on hover, not just links

### Changed
- Rewrote README, philosophy, and hosting docs with clearer positioning: who Nuartz is for, how it compares to Quartz, and what works in each deployment mode (static vs server)
- Updated package description to "Publish your Obsidian vault as a Next.js website"

## [0.1.4] - 2026-03-08

### Added
- `sortBy: 'date'` option for `buildFileTree()` — sort by frontmatter date or filename date

## [0.1.3] - 2026-03-08

### Fixed
- Include `dist/` folder in npm package — fixes module resolution errors on install

## [0.1.2] - 2026-03-08

### Added
- `buildFileTree()` now accepts `sortBy` option (`'name'` | `'modified'`) — sort sidebar/nav by modification time
- `MarkdownFile` and `FileTreeNode` expose `mtime` (file modification time)

### Fixed
- Math rendering: disable single `$...$` parsing to prevent Korean/CJK text being misinterpreted as math
- KaTeX `strict: "ignore"` — suppress residual unicode-in-math warnings

## [0.1.1] - 2026-03-06

### Fixed
- `defineConfig` guarantees `baseUrl` is always a string (adds fallback)
- FlexSearch CJK tokenizer — Korean/Japanese/Chinese search now works correctly
- KaTeX CSS injection via `rehype-katex`
- Heading anchor positioning (right-side rendering)

## [0.1.0] - 2026-03-01

Initial release.

### Added
- `renderMarkdown()` — unified pipeline with full Obsidian-Flavored Markdown support
  - wikilink resolution (`[[note]]`, `[[note|alias]]`)
  - callout blocks (`> [!note]`, `> [!warning]`, etc.)
  - highlight (`==text==`), comment (`%%text%%`), arrows (`->`, `-->`)
  - syntax highlighting via `rehype-pretty-code` + Shiki
  - math rendering via `remark-math` + `rehype-katex`
  - heading anchors via `rehype-autolink-headings`
- `getAllMarkdownFiles()` — recursive markdown discovery with draft filtering
- `buildFileTree()` — folder-first sorted tree structure
- `buildSearchIndex()` — FlexSearch-based index with CJK support
- `buildBacklinkIndex()` / `getBacklinks()` — wikilink graph for backlinks
- `nuartz.config.ts` — user configuration (`title`, `baseUrl`, `homePage`, `nav`)
- Dead link detection and reporting
- Full TypeScript types (`Frontmatter`, `TocEntry`, `RenderResult`, `NuartzConfig`)
