import { visit } from "unist-util-visit"
import type { Root, Text } from "mdast"
import type { Plugin } from "unified"
import { unified } from "unified"
import remarkParse from "remark-parse"
import remarkGfm from "remark-gfm"
import remarkMath from "remark-math"

// matches %%...%% including across newlines within a paragraph node
const COMMENT_REGEX = /%%[\s\S]*?%%/g

export const remarkObsidianComment: Plugin<[], Root> = () => {
  return (tree) => {
    visit(tree, "text", (node: Text, index, parent) => {
      if (!parent || index === undefined) return
      if (!node.value.includes("%%")) return

      const matches = [...node.value.matchAll(COMMENT_REGEX)]
      if (!matches.length) return

      const nodes: typeof parent.children = []
      let lastIndex = 0

      for (const match of matches) {
        const [full] = match
        const matchIndex = match.index!
        if (matchIndex > lastIndex) {
          nodes.push({ type: "text", value: node.value.slice(lastIndex, matchIndex) })
        }
        // strip the comment - push nothing
        lastIndex = matchIndex + full.length
      }
      if (lastIndex < node.value.length) {
        nodes.push({ type: "text", value: node.value.slice(lastIndex) })
      }
      parent.children.splice(index, 1, ...nodes)
    })
  }
}

/**
 * Removes Obsidian `%%comments%%` from a note, including comments that span
 * paragraphs, lists, or headings, and an unclosed `%%` that hides the rest of
 * the note. A comment starts only outside code, math, and frontmatter, and ends
 * at the next `%%` whatever surrounds it. A removed comment keeps its line
 * breaks and blockquote or list indentation, so the blocks around it stay as
 * they were.
 */
export function stripObsidianComments(markdown: string): string {
  const frontmatter = markdown.match(/^\uFEFF?---\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/)?.[0] ?? ""
  let body = markdown.slice(frontmatter.length)
  let from = 0
  for (let open = commentStart(body, 0); open >= 0; open = commentStart(body, from)) {
    const close = body.indexOf("%%", open + 2)
    const end = close < 0 ? body.length : close + 2
    const kept = body.slice(open, end).split("\n").slice(1).map(line => "\n" + line.match(/^[ \t>]*/)![0]).join("")
    body = body.slice(0, open) + kept + body.slice(end)
    from = open + kept.length
  }
  return frontmatter + body
}

/**
 * First `%%` at or after `from` that is not code or math. The note is parsed
 * again for each comment, since text inside a comment can look like the start
 * of code that runs past it.
 */
function commentStart(body: string, from: number): number {
  const first = body.indexOf("%%", from)
  if (first < 0) return -1
  const literal: [number, number][] = []
  visit(unified().use(remarkParse).use(remarkGfm).use(remarkMath).parse(body), node => {
    if (["code", "inlineCode", "math", "inlineMath"].includes(node.type) && node.position) {
      literal.push([node.position.start.offset!, node.position.end.offset!])
    }
  })
  for (let at = first; at >= 0; at = body.indexOf("%%", at + 1)) {
    const inside = literal.find(([start, end]) => at >= start && at < end)
    if (!inside) return at
    at = inside[1] - 1
  }
  return -1
}
