import { currentUser } from "@/lib/auth";
import { one } from "@/lib/db";
import { PUBLIC_WHERE } from "@/lib/partners";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const notFound = new Response("Not found", { status: 404 });
  if (!Number.isInteger(id) || id < 1 || id > 2_000_000_000) return notFound;

  // Images of unpublished partners are only for signed-in staff.
  const isPublic = await one(
    `SELECT 1 FROM partners p WHERE ${PUBLIC_WHERE} AND (p.logo_media_id = $1 OR p.cover_media_id = $1
       OR EXISTS (SELECT 1 FROM portfolio pf WHERE pf.partner_id = p.id AND pf.media_id = $1))`,
    [id],
  );
  if (!isPublic) {
    // Staff see unpublished partner images. Customer uploads are never served here.
    const user = await currentUser();
    if (!user || user.role === "designer") return notFound;
    if (await one("SELECT 1 FROM lead_files WHERE media_id = $1", [id])) return notFound;
  }

  const media = await one<{ mime: string; data_base64: string }>("SELECT mime, data_base64 FROM media WHERE id = $1", [id]);
  if (!media) return notFound;
  return new Response(Buffer.from(media.data_base64, "base64"), {
    headers: { "Content-Type": media.mime, "Cache-Control": isPublic ? "public, max-age=3600" : "private, no-store" },
  });
}
