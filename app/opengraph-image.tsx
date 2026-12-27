import { ImageResponse } from "next/og";

export const alt = "Daymark — Private Personal Life OS";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

const MODULES = [
  "Planning",
  "Finance",
  "Career",
  "Learning",
  "Health",
  "Journal",
];

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#1d4ed8",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top wordmark */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
          }}
        >
          <div
            style={{
              width: 18,
              height: 18,
              borderRadius: 9,
              background: "#f2b72e",
            }}
          />
          <div
            style={{
              fontSize: 36,
              fontWeight: 700,
              letterSpacing: "-0.02em",
            }}
          >
            Daymark
          </div>
        </div>

        {/* Center copy */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 20,
            maxWidth: 920,
          }}
        >
          <div
            style={{
              fontSize: 64,
              fontWeight: 700,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
            }}
          >
            Your calm, private Personal Life OS.
          </div>
          <div
            style={{
              fontSize: 28,
              lineHeight: 1.35,
              color: "#e2ecff",
            }}
          >
            One workspace for today’s plan, long-term goals, money, career,
            learning, health, and private reflection.
          </div>
        </div>

        {/* Signature day-line accent + module pills */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 28,
          }}
        >
          {/* Minimalist day line */}
          <div
            style={{
              position: "relative",
              display: "flex",
              alignItems: "center",
              width: "100%",
              height: 36,
            }}
          >
            <div
              style={{
                width: "100%",
                height: 4,
                borderRadius: 2,
                background: "rgba(226, 236, 255, 0.35)",
              }}
            />
            <div
              style={{
                position: "absolute",
                left: 60,
                width: 180,
                height: 22,
                borderRadius: 11,
                background: "#eef4ff",
              }}
            />
            <div
              style={{
                position: "absolute",
                left: 290,
                width: 140,
                height: 22,
                borderRadius: 11,
                background: "rgba(238, 244, 255, 0.78)",
              }}
            />
            <div
              style={{
                position: "absolute",
                left: 560,
                width: 240,
                height: 22,
                borderRadius: 11,
                background: "#eef4ff",
              }}
            />
            <div
              style={{
                position: "absolute",
                left: 500,
                width: 5,
                height: 36,
                borderRadius: 3,
                background: "#f2b72e",
              }}
            />
          </div>

          <div
            style={{
              display: "flex",
              gap: 14,
            }}
          >
            {MODULES.map((mod) => (
              <div
                key={mod}
                style={{
                  display: "flex",
                  padding: "10px 18px",
                  borderRadius: 10,
                  background: "rgba(255, 255, 255, 0.14)",
                  color: "#ffffff",
                  fontSize: 20,
                  fontWeight: 600,
                }}
              >
                {mod}
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
