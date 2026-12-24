import type { CSSProperties } from "react";
import "../app/landing.css";

const FLAKE_COUNT = 14;

// Repeatable "random" number in 0–1 for a flake, so its look never changes
// between renders.
const rand = (i: number, salt: number) => {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

const flakes = Array.from({ length: FLAKE_COUNT }, (_, i) => {
  const size = 1.5 + rand(i, 1) * 1.5; // 1.5–3px
  const duration = 3.5 + rand(i, 2) * 3.5; // 3.5–7s from top to bottom
  return {
    left: `${rand(i, 3) * 100}%`,
    width: `${size}px`,
    height: `${size}px`,
    animationDuration: `${duration}s`,
    // Negative delay: snow is already falling when the page opens.
    animationDelay: `-${rand(i, 5) * duration}s`,
    "--xmas-opacity": 0.5 + rand(i, 4) * 0.45,
    "--xmas-drift": `${(rand(i, 6) - 0.5) * 16}px`,
  } as CSSProperties;
});

/**
 * Light snow falling over the navbar or footer logo during the Christmas
 * window. Purely decorative: it ignores clicks and is off for visitors who ask
 * for reduced motion. The navbar and footer decide when to show it.
 */
export default function ChristmasSnow({
  variant = "navbar",
}: {
  variant?: "navbar" | "footer";
}) {
  return (
    <div
      className={`xmas-snow ${variant === "footer" ? "xmas-snow--footer" : ""}`}
      aria-hidden="true"
    >
      {flakes.map((style, i) => (
        <span key={i} className="xmas-flake" style={style} />
      ))}
    </div>
  );
}
