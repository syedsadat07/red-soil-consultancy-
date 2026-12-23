import type { Metadata } from "next";
import { WaterButton } from "@/components/ui/water-ripple-button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="wrap section">
      <h1 className="h1">We couldn't find that page</h1>
      <p className="lead mt-4">The address may have changed. Start from the home page or send us your requirement.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <WaterButton href="/" className="btn btn-secondary">Go to home</WaterButton>
        <WaterButton href="/free-consultation" className="btn btn-primary">Start my project</WaterButton>
      </div>
    </main>
  );
}
