import { ImageResponse } from "next/og";

export const alt = "Red Soil: Your Space. Our Expertise. The Right Connection.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 90, background: "#1d1d1f", color: "#ffffff" }}>
        <div style={{ display: "flex", fontSize: 44, color: "#e2654b" }}>RED SOIL</div>
        <div style={{ display: "flex", fontSize: 76, lineHeight: 1.15, marginTop: 24 }}>Your Space. Our Expertise. The Right Connection.</div>
        <div style={{ display: "flex", fontSize: 34, marginTop: 36, color: "#a1a1a6" }}>Home Interiors, Renovation and Real Estate</div>
      </div>
    ),
    size,
  );
}
