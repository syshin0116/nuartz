import { describe, it, expect } from "vitest"
import { unified } from "unified"
import remarkParse from "remark-parse"
import remarkRehype from "remark-rehype"
import rehypeStringify from "rehype-stringify"
import { remarkObsidianComment, stripObsidianComments } from "./comment.js"
import { renderMarkdown } from "../markdown.js"

async function process(md: string): Promise<string> {
  const result = await unified()
    .use(remarkParse)
    .use(remarkObsidianComment)
    .use(remarkRehype)
    .use(rehypeStringify)
    .process(md)
  return String(result)
}

describe("remarkObsidianComment", () => {
  it("strips %%comment%% from output", async () => {
    const html = await process("visible %%hidden%% text")
    expect(html).not.toContain("hidden")
    expect(html).toContain("visible")
    expect(html).toContain("text")
  })

  it("strips multiple comments", async () => {
    const html = await process("a %%one%% b %%two%% c")
    expect(html).not.toContain("one")
    expect(html).not.toContain("two")
    expect(html).toContain("a")
    expect(html).toContain("b")
    expect(html).toContain("c")
  })

  it("leaves text without comments unchanged", async () => {
    const html = await process("No comments here")
    expect(html).toContain("No comments here")
  })

  it("handles comment at start of text", async () => {
    const html = await process("%%removed%%visible")
    expect(html).not.toContain("removed")
    expect(html).toContain("visible")
  })

  it("handles comment at end of text", async () => {
    const html = await process("visible%%removed%%")
    expect(html).not.toContain("removed")
    expect(html).toContain("visible")
  })

  it("does not match single %", async () => {
    const html = await process("100% done")
    expect(html).toContain("100% done")
  })
})

describe("stripObsidianComments", () => {
  it("removes comments that span blocks and keeps the blocks around them apart", () => {
    const md = "Public.\n%%\n# Secret heading\n\n- secret item\n%%\nAfter."
    const out = stripObsidianComments(md)
    expect(out).not.toMatch(/[Ss]ecret/)
    expect(out).toMatch(/^Public\.\n[\s]*\nAfter\.$/)
  })

  it("hides the rest of the note after an unclosed %%", () => {
    expect(stripObsidianComments("Shown\n%%\nhidden\n\nstill hidden")).toBe("Shown\n\n\n\n")
  })

  it("keeps %% in code and frontmatter", () => {
    const md = "---\nnote: 50%% done\n---\n`a %% b` %%gone%%\n```\n%% code %%\n```\n"
    expect(stripObsidianComments(md)).toBe("---\nnote: 50%% done\n---\n`a %% b` \n```\n%% code %%\n```\n")
  })

  it("removes comments around inline formatting", () => {
    expect(stripObsidianComments("x %%secret **bold** secret%% y")).toBe("x  y")
  })

  it("keeps block comments out of rendered notes", async () => {
    const { html, excerpt } = await renderMarkdown("Public.\n\n%%\nsecret one\n\nsecret two\n%%\n\nAfter.")
    expect(html).not.toContain("secret")
    expect(excerpt).toBe("Public. After.")
  })

  it("finds code the way Markdown does", () => {
    expect(stripObsidianComments("```example```\n\n%%secret%%\nPublic.")).toBe("```example```\n\n\nPublic.")
    expect(stripObsidianComments("\\` %%secret%% \\`")).toBe("\\`  \\`")
    const quoted = "> ```text\n> 50%% done\n> ```\n\nPublic."
    expect(stripObsidianComments(quoted)).toBe(quoted)
  })

  it("keeps a quote together around a comment", () => {
    expect(stripObsidianComments("> a\n> %%\n> secret\n> %%\n> b")).toBe("> a\n> \n> \n> \n> b")
  })

  it("keeps the rest of a list item after a comment", () => {
    expect(stripObsidianComments("- First\n\n  %%hidden\n  %%Second\n\n- Third")).toBe("- First\n\n  \n  Second\n\n- Third")
  })

  it("ends a comment at the next %% even if it looks like code inside", () => {
    expect(stripObsidianComments("%% `hidden %% public` %%secret%%")).toBe(" public` ")
  })

  it("keeps frontmatter after a byte order mark", () => {
    const md = "\uFEFF---\ntitle: \"50%% complete\"\n---\nBody"
    expect(stripObsidianComments(md)).toBe(md)
  })

  it("does not let a removed comment turn the text around it into code", () => {
    expect(stripObsidianComments("``%%a%%`\n%%secret%%\n```")).toBe("```\n\n```")
    expect(stripObsidianComments("%% `a %% b %%c%% d`")).toBe(" b  d`")
  })

  it("does not pair a fence hidden in a comment with a public one", () => {
    const md = "%%\n```\n%%\n\n```\n50%% done\n```\n\nPublic."
    expect(stripObsidianComments(md)).toBe("\n\n\n\n```\n50%% done\n```\n\nPublic.")
  })

  it("recognizes empty frontmatter", () => {
    expect(stripObsidianComments("---\n---\n\nPublic %%secret%%\n\n---\nAfter.")).toBe("---\n---\n\nPublic \n\n---\nAfter.")
  })

  it("does not let an HTML block hidden in a comment hide public code", () => {
    const md = "%%\n<script>\n%%\n\n```\n50%% done\n```\n\n%%secret%%\n\nPublic."
    expect(stripObsidianComments(md)).toBe("\n\n\n\n```\n50%% done\n```\n\n\n\nPublic.")
  })
})
