import React from "react";

/**
 * Rich "Vibrant Maker Studio" dark backdrop with slow-breathing aurora glows,
 * faint tactile dot texture, and ultra-subtle SVG grain (zero heavy 3D/Canvas).
 */
export function StudioBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#060711]"
    >
      {/* Slow-breathing aurora blobs from the Synaptron palette */}
      <div
        className="aurora-blob absolute -top-24 -left-24 h-[460px] w-[460px] rounded-full blur-[120px]"
        style={{ background: "rgba(124, 58, 237, 0.2)" }}
      />
      <div
        className="aurora-blob absolute top-12 -right-20 h-[480px] w-[480px] rounded-full blur-[130px]"
        style={{ background: "rgba(0, 242, 254, 0.16)", animationDelay: "3s" }}
      />
      <div
        className="aurora-blob absolute bottom-[-120px] left-[28%] h-[420px] w-[480px] rounded-full blur-[135px]"
        style={{ background: "rgba(232, 28, 255, 0.14)", animationDelay: "6s" }}
      />
      <div
        className="aurora-blob absolute top-[55%] right-[12%] h-[320px] w-[320px] rounded-full blur-[120px]"
        style={{ background: "rgba(52, 211, 153, 0.08)", animationDelay: "9s" }}
      />

      {/* Super-faint tactile dot grid */}
      <div
        className="absolute inset-0 opacity-[0.22]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255, 255, 255, 0.14) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />

      {/* Ultra-light inline SVG film grain texture */}
      <svg
        className="absolute inset-0 h-full w-full opacity-[0.035] mix-blend-overlay"
        xmlns="http://www.w3.org/2000/svg"
      >
        <filter id="studioNoise">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.85"
            numOctaves="2"
            stitchTiles="stitch"
          />
        </filter>
        <rect width="100%" height="100%" filter="url(#studioNoise)" />
      </svg>
    </div>
  );
}
