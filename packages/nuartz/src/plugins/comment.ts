import { visit } from "unist-util-visit"
import type { Root, Text } from "mdast"
import type { Plugin } from "unified"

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

const FENCE = /^ {0,3}(`{3,}|~{3,})/

/**
 * Removes Obsidian `%%comments%%` from a note, including comments that span
 * paragraphs, lists, or headings, and an unclosed `%%` that hides the rest of
 * the note. `%%` inside code, or in frontmatter, is kept. Line breaks inside a
 * comment are kept so that the blocks around it stay apart.
 */
export function stripObsidianComments(markdown: string): string {
  const frontmatter = markdown.match(/^---\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/)?.[0] ?? ""
  const body = markdown.slice(frontmatter.length)
  if (!body.includes("%%")) return markdown
  let out = ""
  let fence: string | undefined
  let inComment = false
  for (const line of body.split(/(?<=\n)/)) {
    if (inComment) {
      const end = line.indexOf("%%")
      if (end < 0) { out += line.endsWith("\n") ? "\n" : ""; continue }
      inComment = false
      out += stripLine(line.slice(end + 2), state => { inComment = state })
      continue
    }
    const marker = line.match(FENCE)?.[1]
    if (fence !== undefined) {
      if (marker?.[0] === fence[0] && marker.length >= fence.length) fence = undefined
      out += line
      continue
    }
    if (marker) { fence = marker; out += line; continue }
    out += stripLine(line, state => { inComment = state })
  }
  return frontmatter + out
}

/** Strips comments from one line outside inline code; reports a comment left open. */
function stripLine(line: string, setOpen: (open: boolean) => void): string {
  let out = ""
  let i = 0
  while (i < line.length) {
    if (line[i] === "`") {
      const run = line.slice(i).match(/^`+/)![0]
      const close = line.indexOf(run, i + run.length)
      if (close >= 0) { out += line.slice(i, close + run.length); i = close + run.length; continue }
      out += run; i += run.length; continue
    }
    if (line.startsWith("%%", i)) {
      const end = line.indexOf("%%", i + 2)
      if (end < 0) { setOpen(true); return out + (line.endsWith("\n") ? "\n" : "") }
      i = end + 2
      continue
    }
    out += line[i++]
  }
  return out
}
