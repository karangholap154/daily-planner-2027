import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background: "#1d4ed8",
        }}
      >
        {/* Subtle day-line track */}
        <div
          style={{
            position: "absolute",
            left: 26,
            top: 86,
            width: 128,
            height: 8,
            borderRadius: 4,
            background: "rgba(226, 236, 255, 0.4)",
          }}
        />
        {/* Morning block */}
        <div
          style={{
            position: "absolute",
            left: 30,
            top: 56,
            width: 48,
            height: 24,
            borderRadius: 12,
            background: "#eef4ff",
          }}
        />
        {/* Afternoon block */}
        <div
          style={{
            position: "absolute",
            left: 102,
            top: 100,
            width: 48,
            height: 24,
            borderRadius: 12,
            background: "#eef4ff",
          }}
        />
        {/* Signature buoy-yellow "now" marker */}
        <div
          style={{
            position: "absolute",
            left: 86,
            top: 38,
            width: 8,
            height: 104,
            borderRadius: 4,
            background: "#f2b72e",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 79,
            top: 28,
            width: 22,
            height: 22,
            borderRadius: 11,
            background: "#f2b72e",
          }}
        />
      </div>
    ),
    { ...size },
  );
}
