// Adds files to a homeowner's project, using the private link token.
import { NextResponse } from "next/server";
import { addActivity } from "@/lib/leads";
import { one } from "@/lib/db";
import { accessHash } from "@/lib/private-files";
import { addLeadFile } from "@/lib/private-files";
import { allow, clientIp } from "@/lib/ratelimit";

const fail = (status: number, message: string) => NextResponse.json({ ok: false, message }, { status });

export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (origin && URL.parse(origin)?.host !== req.headers.get("host")) return fail(403, "This request came from another site.");
  if (Number(req.headers.get("content-length") ?? 0) > 42 * 1024 * 1024) return fail(413, "Those files are too large together. Send fewer at a time.");
  if (!allow(`files:${clientIp(req.headers)}`, 20, 10 * 60_000)) return fail(429, "Too many uploads. Wait a few minutes and try again.");

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail(400, "We couldn't read those files. Try again.");
  }
  const token = String(form.get("token") ?? "");
  const lead = token.length > 20 ? await one<{ id: number }>("SELECT id FROM leads WHERE access_hash = $1", [accessHash(token)]) : undefined;
  if (!lead) return fail(404, "This project link isn't valid any more.");

  const kind = form.get("kind") === "document" ? "document" : "photo";
  const problems: string[] = [];
  let saved = 0;
  for (const value of form.getAll("files")) {
    if (!(value instanceof File)) continue;
    const problem = await addLeadFile(lead.id, value, kind);
    if (problem) problems.push(problem);
    else saved++;
  }
  if (saved) await addActivity(null, lead.id, null, "System", `Customer uploaded ${saved} ${kind === "document" ? "document" : "file"}${saved > 1 ? "s" : ""}.`);
  if (problems.length) return NextResponse.json({ ok: false, message: `${saved ? `${saved} uploaded. ` : ""}${problems.join(" ")} You can try again from your project page.` });
  return NextResponse.json({ ok: true, saved });
}
