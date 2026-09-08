import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#003d79",
          position: "relative",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            width: 128,
            height: 128,
            borderRadius: 32,
            background: "#007dff",
            color: "#ffffff",
          }}
        >
          <div
            style={{
              fontSize: 42,
              fontWeight: 700,
              letterSpacing: "-0.03em",
              lineHeight: 1,
            }}
          >
            142
          </div>
          <div
            style={{
              marginTop: 8,
              fontSize: 14,
              fontWeight: 600,
              letterSpacing: "0.12em",
              opacity: 0.9,
            }}
          >
            T&amp;F
          </div>
        </div>
        <div
          style={{
            position: "absolute",
            right: 28,
            bottom: 28,
            width: 18,
            height: 18,
            borderRadius: 999,
            background: "#ffb81c",
          }}
        />
      </div>
    ),
    { ...size },
  );
}
