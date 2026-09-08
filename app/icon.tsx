import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

/** Compact square brand mark for browser tabs (not the horizontal Livin wordmark). */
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
            alignItems: "center",
            justifyContent: "center",
            width: 22,
            height: 22,
            borderRadius: 6,
            background: "#007dff",
            color: "#ffffff",
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: "-0.02em",
          }}
        >
          142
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
