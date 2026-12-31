import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#000000" }}>
        <svg width="136" height="136" viewBox="0 0 64 64" fill="none">
          <path d="M10 12H23L32 22L41 12H54V52H41V30L32 40L23 30V52H10Z" fill="#d8e6f3" />
        </svg>
      </div>
    ),
    size,
  );
}
