import { readImageAsset } from "@/lib/server/r2";

export async function GET(
  _request: Request,
  context: { params: Promise<{ key: string[] }> }
) {
  const { key } = await context.params;
  const joinedKey = key.join("/");
  const asset = await readImageAsset(joinedKey);
  if (!asset) {
    return new Response("Not found", { status: 404 });
  }
  return new Response(asset.bytes, {
    status: 200,
    headers: {
      "Content-Type": asset.contentType,
      "Cache-Control": asset.cacheControl,
    },
  });
}
