"use client";
// Runs a server action without clearing what the person typed if it fails.
import { useState, useTransition } from "react";
import type { ActionResult } from "@/app/admin/actions/shared";

export function ActionForm({
  action, children, className = "", reset = false, confirm,
}: {
  action: (f: FormData) => Promise<ActionResult | void>;
  children: React.ReactNode;
  className?: string;
  reset?: boolean;
  confirm?: string;
}) {
  const [result, setResult] = useState<ActionResult>({});
  const [pending, start] = useTransition();

  return (
    <form
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        if (pending || (confirm && !window.confirm(confirm))) return;
        const data = new FormData(form, (e.nativeEvent as SubmitEvent).submitter);
        setResult({});
        start(async () => {
          const r = (await action(data)) ?? {};
          setResult(r);
          if (r.ok && reset) form.reset();
        });
      }}
    >
      <fieldset disabled={pending} className="contents">{children}</fieldset>
      <p role="status" aria-live="polite" className={`empty:hidden col-span-full mt-2 font-semibold ${result.error ? "text-[#b3261e]" : "text-[#2f5a27]"}`}>
        {pending ? "Saving…" : result.error || result.ok}
      </p>
    </form>
  );
}
