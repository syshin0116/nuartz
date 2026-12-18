import { visit } from "unist-util-visit"
import type { Nodes } from "mdast"

/** Whether a node holds a line break: a `break` from remark-breaks or a newline in its text. */
export function spansLines(node: Nodes): boolean {
  let found = false
  visit(node, child => {
    if (child.type === "break" || (child.type === "text" && child.value.includes("\n"))) found = true
  })
  return found
}
