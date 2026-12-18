import tagIndex from "@/.generated/tags.json"

export const dynamic = "force-static"

/** Tag names for `#` search, so it does not need the full-text index. */
export async function GET() {
  return Response.json(Object.keys(tagIndex).sort())
}
