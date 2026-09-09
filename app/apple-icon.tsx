import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";
export const id = "tf-tools-apple-icon-v3";

/** Apple touch icon — same connected-flow mark, no horizontal Livin logo. */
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
            width: 132,
            height: 132,
            borderRadius: 34,
            background: "#007dff",
            position: "relative",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              position: "absolute",
              left: 22,
              top: 72,
              width: 90,
              height: 12,
              borderRadius: 999,
              background: "#ffffff",
              transform: "rotate(-18deg)",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 18,
              top: 78,
              width: 22,
              height: 22,
              borderRadius: 999,
              background: "#ffffff",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 56,
              top: 38,
              width: 18,
              height: 18,
              borderRadius: 999,
              background: "#ffffff",
            }}
          />
          <div
            style={{
              position: "absolute",
              right: 18,
              top: 68,
              width: 22,
              height: 22,
              borderRadius: 999,
              background: "#ffffff",
            }}
          />
        </div>
        <div
          style={{
            position: "absolute",
            right: 26,
            bottom: 26,
            width: 22,
            height: 22,
            borderRadius: 999,
            background: "#ffb81c",
          }}
        />
      </div>
    ),
    { ...size },
  );
}
