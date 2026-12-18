import { visit } from "unist-util-visit"
import type { Root, Text } from "mdast"
import type { Plugin } from "unified"
import { unified } from "unified"
import remarkParse from "remark-parse"
import remarkGfm from "remark-gfm"
import remarkMath from "remark-math"
import matter from "gray-matter"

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
  if (!markdown.includes("%%")) return markdown
  // Split frontmatter the way the callers' gray-matter does.
  const content = matter(markdown).content
  const body = markdown.endsWith(content) ? content : markdown
  const frontmatter = markdown.slice(0, markdown.length - body.length)
  if (!body.includes("%%")) return markdown
  // What is code comes from the parser, so fences in lists and quotes and escaped backticks count correctly.
  // Removed comments are masked with inert text of the same length, so offsets stay put and nothing inside
  // a comment, such as a fence opener, can pair with code after it.
  let masked = body
  let literal = literalRanges(masked)
  let out = ""
  let from = 0
  for (let at = body.indexOf("%%"); at >= 0; at = body.indexOf("%%", at)) {
    const code = literal.find(([start, end]) => at >= start && at < end)
    if (code) { at = code[1]; continue }
    const close = body.indexOf("%%", at + 2)
    const end = close < 0 ? body.length : close + 2
    const comment = body.slice(at, end)
    out += body.slice(from, at) + comment.split("\n").slice(1).map(line => "\n" + line.match(/^[ \t>]*/)![0]).join("")
    masked = masked.slice(0, at) + comment.replace(/[^\n]/g, "x") + masked.slice(end)
    // Fences, math, and HTML blocks in a comment can change where code is; plain text cannot.
    if (/[`~$<]/.test(comment)) literal = literalRanges(masked)
    from = at = end
  }
  return frontmatter + out + body.slice(from)
}

function literalRanges(markdown: string): [number, number][] {
  const ranges: [number, number][] = []
  visit(unified().use(remarkParse).use(remarkGfm).use(remarkMath).parse(markdown), node => {
    if (["code", "inlineCode", "math", "inlineMath"].includes(node.type) && node.position) {
      ranges.push([node.position.start.offset!, node.position.end.offset!])
    }
  })
  return ranges
}
