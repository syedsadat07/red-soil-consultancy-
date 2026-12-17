// Shown the moment a page link is tapped, while the new page loads, so the site answers at once.
export default function Loading() {
  return (
    <div role="status" aria-live="polite" className="flex min-h-[60vh] items-center justify-center">
      <span className="size-9 animate-spin rounded-full border-[3px] border-line border-t-clay" aria-hidden="true" />
      <span className="sr-only">Loading</span>
    </div>
  );
}
