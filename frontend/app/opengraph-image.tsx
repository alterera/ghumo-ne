import { ImageResponse } from "next/og";

export const alt = "Ghumo Northeast: group trips in Northeast India & Bhutan";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
          padding: 72,
          background: "linear-gradient(160deg,#1f3d2f 0%,#14201b 100%)",
          color: "#f5f1e8",
        }}
      >
        <div style={{ fontSize: 28, letterSpacing: 6, color: "#b8863b", textTransform: "uppercase" }}>
          Small-group travel
        </div>
        <div style={{ fontSize: 88, marginTop: 20, lineHeight: 1.05, fontWeight: 700 }}>
          Ghumo Northeast
        </div>
        <div style={{ fontSize: 34, marginTop: 20, color: "#d9d2c0" }}>
          Northeast India & Bhutan, the way locals know it.
        </div>
      </div>
    ),
    size,
  );
}
