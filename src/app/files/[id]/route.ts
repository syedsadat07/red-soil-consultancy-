import { one } from "@/lib/db";
import { verifyFileLink } from "@/lib/private-files";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const url = new URL(req.url);
  const gone = new Response("This link has expired. Go back and open the file again.", { status: 403, headers: { "Cache-Control": "no-store" } });
  if (!Number.isInteger(id) || id < 1 || id > 2_000_000_000) return gone;
  if (!(await verifyFileLink(id, Number(url.searchParams.get("e")), url.searchParams.get("s") ?? ""))) return gone;
  const file = await one<{ name: string; mime: string; data_base64: string }>(
    "SELECT f.name, m.mime, m.data_base64 FROM lead_files f JOIN media m ON m.id=f.media_id WHERE f.id=$1", [id]);
  if (!file) return gone;
  return new Response(Buffer.from(file.data_base64, "base64"), {
    headers: {
      "Content-Type": file.mime,
      "Content-Disposition": `inline; filename="${file.name.replace(/"/g, "")}"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
