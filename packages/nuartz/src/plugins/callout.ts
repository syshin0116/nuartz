import { visit } from "unist-util-visit"
import type { Root, Blockquote, Paragraph, PhrasingContent, Text } from "mdast"
import type { Plugin } from "unified"

// [!type], [!type|metadata], then an optional fold marker (+ open, - closed) and title.
// Any type is accepted, as in Obsidian; unknown types use the default "note" style.
const CALLOUT_REGEX = /^\[!([\w-]+)(?:\|([^\]]*))?\]([+-]?)(?:[ \t]+(.*))?$/i

export const remarkCallout: Plugin<[], Root> = () => {
  return (tree) => {
    visit(tree, "blockquote", (node: Blockquote) => {
      const firstChild = node.children[0] as Paragraph | undefined
      if (firstChild?.type !== "paragraph") return

      const firstInline = firstChild.children[0] as Text | undefined
      if (firstInline?.type !== "text") return

      const firstLine = firstInline.value.split("\n")[0]
      const match = firstLine.match(CALLOUT_REGEX)
      if (!match) return

      const [, rawType, metadata, fold, titleText] = match
      const type = rawType.toLowerCase()

      const titleNodes: PhrasingContent[] = titleText?.trim() ? [{ type: "text", value: titleText.trimStart() }] : []
      // Trim [!type] line from the paragraph
      const lineEnds = firstInline.value.includes("\n")
      const remainder = firstInline.value.slice(firstLine.length).trimStart()
      if (remainder) {
        firstInline.value = remainder
      } else {
        firstChild.children.shift()
        // The title goes on through inline formatting (`[!tip] **Bold** title`) to the end of the line.
        while (!lineEnds && firstChild.children.length > 0 && firstChild.children[0].type !== "break") {
          const next = firstChild.children[0]
          // Formatting that runs onto the next line belongs to the body.
          if (next.type !== "text" && spansLines(next)) break
          const newline = next.type === "text" ? next.value.indexOf("\n") : -1
          if (newline >= 0 && next.type === "text") {
            titleNodes.push({ type: "text", value: next.value.slice(0, newline) })
            next.value = next.value.slice(newline + 1)
            if (!next.value) firstChild.children.shift()
            break
          }
          titleNodes.push(firstChild.children.shift()!)
        }
        // remarkBreaks runs before this plugin and converts the line break after
        // [!type] into a break node — remove any leading break nodes
        while (firstChild.children.length > 0 && firstChild.children[0].type === "break") {
          firstChild.children.shift()
        }
      }
      // If the first paragraph is now empty, remove it entirely
      if (firstChild.children.length === 0) {
        node.children.shift()
      }

      const lastTitle = titleNodes.at(-1)
      if (lastTitle?.type === "text") lastTitle.value = lastTitle.value.trimEnd()
      const title = type.charAt(0).toUpperCase() + type.slice(1).replace(/-/g, " ")
      // Foldable callouts are <details>, so they toggle without JavaScript.
      const foldable = fold === "+" || fold === "-"

      const titleParagraph: Paragraph = {
        type: "paragraph",
        data: {
          hName: foldable ? "summary" : "div",
          hProperties: { className: ["callout-title"] },
        },
        children: titleNodes.length ? titleNodes : [{ type: "text", value: title }],
      }

      node.children.unshift(titleParagraph)

      node.data = {
        ...node.data,
        hName: foldable ? "details" : "div",
        hProperties: {
          className: ["callout", `callout-${type}`],
          "data-callout": type,
          "data-callout-fold": fold || null,
          "data-callout-metadata": metadata?.trim() || null,
          open: fold === "+" ? true : undefined,
        },
      }
    })
  }
}

function spansLines(node: PhrasingContent): boolean {
  let found = false
  visit(node, child => {
    if (child.type === "break" || (child.type === "text" && child.value.includes("\n"))) found = true
  })
  return found
}
