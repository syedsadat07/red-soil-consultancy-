export function LegalDraft({ reviewed }: { reviewed: boolean }) {
  return reviewed ? null : (
    <p className="rounded-lg border border-line bg-ivory p-4 font-semibold">Draft for legal review. This text has not yet been approved for launch.</p>
  );
}
