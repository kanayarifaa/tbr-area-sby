import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";
/** Bust stale Vercel triangle caches — v3 connected-flow mark. */
export const id = "tf-tools-icon-v3";

/** Square-safe T&F mark: connected flow + yellow accent (readable at 16–32px). */
export default function Icon() {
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
            width: 26,
            height: 26,
            borderRadius: 7,
            background: "#007dff",
            position: "relative",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {/* Connected flow — three nodes + curve implied by layout */}
          <div
            style={{
              position: "absolute",
              left: 4,
              top: 15,
              width: 18,
              height: 3,
              borderRadius: 999,
              background: "#ffffff",
              transform: "rotate(-18deg)",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 3,
              top: 16,
              width: 5,
              height: 5,
              borderRadius: 999,
              background: "#ffffff",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 11,
              top: 8,
              width: 4,
              height: 4,
              borderRadius: 999,
              background: "#ffffff",
            }}
          />
          <div
            style={{
              position: "absolute",
              right: 3,
              top: 14,
              width: 5,
              height: 5,
              borderRadius: 999,
              background: "#ffffff",
            }}
          />
        </div>
        <div
          style={{
            position: "absolute",
            right: 3,
            bottom: 3,
            width: 5,
            height: 5,
            borderRadius: 999,
            background: "#ffb81c",
          }}
        />
      </div>
    ),
    { ...size },
  );
}
