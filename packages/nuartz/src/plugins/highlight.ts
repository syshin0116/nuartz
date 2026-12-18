import { visit } from "unist-util-visit"
import type { Root, PhrasingContent, Parent } from "mdast"
import type { Plugin } from "unified"
import { spansLines } from "./lines.js"

const mark = (children: PhrasingContent[]): PhrasingContent =>
  ({ type: "highlight", data: { hName: "mark" }, children }) as unknown as PhrasingContent

/**
 * `==text==` becomes `<mark>`. The text may contain other formatting
 * (`==**bold** text==`) and is escaped like any other text.
 */
export const remarkHighlight: Plugin<[], Root> = () => tree => {
  visit(tree, (node) => {
    if (!("children" in node) || (node.type as string) === "highlight") return
    const parent = node as Parent
    if (!parent.children.some(child => child.type === "text" && child.value.includes("=="))) return
    parent.children = highlight(parent.children as PhrasingContent[]) as Parent["children"]
  })
}

function highlight(children: PhrasingContent[]): PhrasingContent[] {
  const out: PhrasingContent[] = []
  let open: PhrasingContent[] | undefined
  const push = (node: PhrasingContent) => (open ?? out).push(node)
  for (const child of children) {
    // A highlight ends with its line, also when the line ends inside other formatting.
    if (open && child.type !== "text" && spansLines(child)) { out.push({ type: "text", value: "==" }, ...open); open = undefined }
    if (child.type !== "text") { push(child); continue }
    const parts = child.value.split("==")
    parts.forEach((value, i) => {
      if (i > 0) {
        if (open) {
          if (open.length) out.push(mark(open))
          else out.push({ type: "text", value: "====" })
          open = undefined
        } else open = []
      }
      // A highlight ends with its line; the marker before it stays literal.
      if (open && value.includes("\n")) { out.push({ type: "text", value: "==" }, ...open); open = undefined }
      if (value) push({ type: "text", value })
    })
  }
  // An unclosed marker stays literal text.
  if (open) out.push({ type: "text", value: "==" }, ...open)
  return merge(out)
}

function merge(nodes: PhrasingContent[]): PhrasingContent[] {
  const out: PhrasingContent[] = []
  for (const node of nodes) {
    const last = out.at(-1)
    if (last?.type === "text" && node.type === "text") last.value += node.value
    else out.push(node)
  }
  return out
}
