"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { WaterButton } from "@/components/ui/water-ripple-button";

/** Adds files to a project through its private link. */
export function FileUploader({ token }: { token: string }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <form
      className="mt-3"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const body = new FormData(form);
        if (!body.getAll("files").some((f) => f instanceof File && f.size)) return setMessage("Choose a file first.");
        body.set("token", token);
        setBusy(true);
        setMessage("");
        try {
          const r = await (await fetch("/api/project-files", { method: "POST", body })).json();
          setMessage(r.ok ? "Uploaded." : r.message);
          if (r.ok) form.reset();
          router.refresh();
        } catch {
          setMessage("The upload didn't go through. Check your connection and try again.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <label className="label" htmlFor="more-files">Add floor plans, photos or quotations</label>
      <div className="flex flex-wrap gap-3">
        <input id="more-files" name="files" type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf" className="field max-w-md" />
        <WaterButton className="btn btn-secondary btn-sm" disabled={busy}>{busy ? "Uploading…" : "Upload"}</WaterButton>
      </div>
      <p className="mt-1 text-sm text-muted">JPG, PNG, WebP or PDF, up to 5 MB each.</p>
      <p role="status" className="mt-1 font-semibold empty:hidden">{message}</p>
    </form>
  );
}
