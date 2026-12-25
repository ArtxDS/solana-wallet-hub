import type { CSSProperties } from "react";

type OrbitalTone = "green" | "cyan" | "violet";
type OrbitalDepth = "far" | "mid" | "near";

type OrbitalDot = {
  x: number;
  y: number;
  tone: OrbitalTone;
  radius?: number;
};

type OrbitalParticle = {
  tone: OrbitalTone;
  radius: number;
  duration: number;
  begin: number;
  pulseDuration: number;
  pulseDelay: number;
};

type OrbitalRing = {
  id: string;
  depth: OrbitalDepth;
  rotation: number;
  path: string;
  rx: number;
  ry: number;
  gradient: string;
  mask: string;
  hotDash: string;
  hotOffset: number;
  ghostDash: string;
  dots: OrbitalDot[];
  particles: OrbitalParticle[];
};

const RINGS: OrbitalRing[] = [
  {
    id: "outer",
    depth: "far",
    rotation: -16,
    path: "M 24 160 A 176 98 0 1 0 376 160 A 176 98 0 1 0 24 160",
    rx: 176,
    ry: 98,
    gradient: "url(#orbital-line-outer)",
    mask: "url(#orbital-mask-outer)",
    hotDash: "13 87",
    hotOffset: -11,
    ghostDash: "0.6 4.2",
    dots: [
      { x: 365.3, y: 193.6, tone: "green", radius: 0.68 },
      { x: 82.7, y: 233.1, tone: "violet", radius: 0.64 },
    ],
    particles: [
      {
        tone: "green",
        radius: 0.72,
        duration: 34,
        begin: 4,
        pulseDuration: 6.4,
        pulseDelay: -1.2,
      },
      {
        tone: "cyan",
        radius: 0.62,
        duration: 40,
        begin: 15,
        pulseDuration: 7.2,
        pulseDelay: -3.4,
      },
    ],
  },
  {
    id: "middle",
    depth: "mid",
    rotation: 22,
    path: "M 60 160 A 140 74 0 1 0 340 160 A 140 74 0 1 0 60 160",
    rx: 140,
    ry: 74,
    gradient: "url(#orbital-line-middle)",
    mask: "url(#orbital-mask-middle)",
    hotDash: "11 89",
    hotOffset: -47,
    ghostDash: "0.65 4.6",
    dots: [
      { x: 287, y: 218, tone: "cyan", radius: 0.7 },
      { x: 80, y: 198.2, tone: "green", radius: 0.65 },
    ],
    particles: [
      {
        tone: "violet",
        radius: 0.68,
        duration: 27,
        begin: 8,
        pulseDuration: 6.8,
        pulseDelay: -2.1,
      },
      {
        tone: "green",
        radius: 0.6,
        duration: 31,
        begin: 19,
        pulseDuration: 5.6,
        pulseDelay: -0.6,
      },
    ],
  },
  {
    id: "inner",
    depth: "near",
    rotation: -38,
    path: "M 95 160 A 105 52 0 1 0 305 160 A 105 52 0 1 0 95 160",
    rx: 105,
    ry: 52,
    gradient: "url(#orbital-line-inner)",
    mask: "url(#orbital-mask-inner)",
    hotDash: "9 91",
    hotOffset: -68,
    ghostDash: "0.55 3.8",
    dots: [
      { x: 286.7, y: 189.4, tone: "violet", radius: 0.76 },
      { x: 138.2, y: 202, tone: "cyan", radius: 0.7 },
    ],
    particles: [
      {
        tone: "cyan",
        radius: 0.66,
        duration: 21,
        begin: 3,
        pulseDuration: 5.8,
        pulseDelay: -1.8,
      },
      {
        tone: "violet",
        radius: 0.58,
        duration: 24,
        begin: 11,
        pulseDuration: 6.6,
        pulseDelay: -4.2,
      },
    ],
  },
];

function particleStyle(particle: OrbitalParticle): CSSProperties {
  return {
    animationDuration: `${particle.pulseDuration}s`,
    animationDelay: `${particle.pulseDelay}s`,
  };
}

export function OrbitalBackdrop() {
  return (
    <div className="orbital-backdrop" aria-hidden="true">
      <svg
        className="orbital-system"
        viewBox="0 0 400 320"
        fill="none"
        focusable="false"
      >
        <defs>
          <radialGradient id="orbital-haze" cx="50%" cy="50%" r="50%">
            <stop
              offset="0%"
              className="orbital-stop orbital-stop--violet"
              stopOpacity="0.12"
            />
            <stop
              offset="46%"
              className="orbital-stop orbital-stop--cyan"
              stopOpacity="0.03"
            />
            <stop
              offset="100%"
              className="orbital-stop orbital-stop--green"
              stopOpacity="0"
            />
          </radialGradient>

          <radialGradient id="orbital-ambient-violet" cx="50%" cy="50%" r="50%">
            <stop
              offset="0%"
              className="orbital-stop orbital-stop--violet"
              stopOpacity="0.42"
            />
            <stop
              offset="46%"
              className="orbital-stop orbital-stop--violet"
              stopOpacity="0.12"
            />
            <stop
              offset="100%"
              className="orbital-stop orbital-stop--violet"
              stopOpacity="0"
            />
          </radialGradient>
          <radialGradient id="orbital-ambient-cyan" cx="50%" cy="50%" r="50%">
            <stop
              offset="0%"
              className="orbital-stop orbital-stop--cyan"
              stopOpacity="0.3"
            />
            <stop
              offset="48%"
              className="orbital-stop orbital-stop--cyan"
              stopOpacity="0.08"
            />
            <stop
              offset="100%"
              className="orbital-stop orbital-stop--cyan"
              stopOpacity="0"
            />
          </radialGradient>
          <radialGradient id="orbital-ambient-green" cx="50%" cy="50%" r="50%">
            <stop
              offset="0%"
              className="orbital-stop orbital-stop--green"
              stopOpacity="0.24"
            />
            <stop
              offset="46%"
              className="orbital-stop orbital-stop--green"
              stopOpacity="0.06"
            />
            <stop
              offset="100%"
              className="orbital-stop orbital-stop--green"
              stopOpacity="0"
            />
          </radialGradient>

          <radialGradient id="orbital-halo-green" cx="50%" cy="50%" r="50%">
            <stop
              offset="0%"
              className="orbital-stop orbital-stop--green"
              stopOpacity="0.92"
            />
            <stop
              offset="28%"
              className="orbital-stop orbital-stop--green"
              stopOpacity="0.28"
            />
            <stop
              offset="64%"
              className="orbital-stop orbital-stop--green"
              stopOpacity="0.06"
            />
            <stop
              offset="100%"
              className="orbital-stop orbital-stop--green"
              stopOpacity="0"
            />
          </radialGradient>
          <radialGradient id="orbital-halo-cyan" cx="50%" cy="50%" r="50%">
            <stop
              offset="0%"
              className="orbital-stop orbital-stop--cyan"
              stopOpacity="0.88"
            />
            <stop
              offset="28%"
              className="orbital-stop orbital-stop--cyan"
              stopOpacity="0.24"
            />
            <stop
              offset="64%"
              className="orbital-stop orbital-stop--cyan"
              stopOpacity="0.05"
            />
            <stop
              offset="100%"
              className="orbital-stop orbital-stop--cyan"
              stopOpacity="0"
            />
          </radialGradient>
          <radialGradient id="orbital-halo-violet" cx="50%" cy="50%" r="50%">
            <stop
              offset="0%"
              className="orbital-stop orbital-stop--violet"
              stopOpacity="0.9"
            />
            <stop
              offset="28%"
              className="orbital-stop orbital-stop--violet"
              stopOpacity="0.26"
            />
            <stop
              offset="64%"
              className="orbital-stop orbital-stop--violet"
              stopOpacity="0.06"
            />
            <stop
              offset="100%"
              className="orbital-stop orbital-stop--violet"
              stopOpacity="0"
            />
          </radialGradient>

          <linearGradient
            id="orbital-line-outer"
            x1="24"
            y1="92"
            x2="376"
            y2="228"
            gradientUnits="userSpaceOnUse"
          >
            <stop
              offset="0%"
              className="orbital-stop orbital-stop--violet orbital-stop--strong"
            />
            <stop
              offset="31%"
              className="orbital-stop orbital-stop--cyan orbital-stop--mid"
            />
            <stop
              offset="51%"
              className="orbital-stop orbital-stop--violet orbital-stop--soft"
            />
            <stop
              offset="76%"
              className="orbital-stop orbital-stop--green orbital-stop--mid"
            />
            <stop
              offset="100%"
              className="orbital-stop orbital-stop--cyan orbital-stop--strong"
            />
          </linearGradient>
          <linearGradient
            id="orbital-line-middle"
            x1="60"
            y1="226"
            x2="340"
            y2="94"
            gradientUnits="userSpaceOnUse"
          >
            <stop
              offset="0%"
              className="orbital-stop orbital-stop--cyan orbital-stop--mid"
            />
            <stop
              offset="32%"
              className="orbital-stop orbital-stop--green orbital-stop--strong"
            />
            <stop
              offset="54%"
              className="orbital-stop orbital-stop--violet orbital-stop--soft"
            />
            <stop
              offset="78%"
              className="orbital-stop orbital-stop--violet orbital-stop--mid"
            />
            <stop
              offset="100%"
              className="orbital-stop orbital-stop--cyan orbital-stop--strong"
            />
          </linearGradient>
          <linearGradient
            id="orbital-line-inner"
            x1="95"
            y1="132"
            x2="305"
            y2="188"
            gradientUnits="userSpaceOnUse"
          >
            <stop
              offset="0%"
              className="orbital-stop orbital-stop--green orbital-stop--mid"
            />
            <stop
              offset="34%"
              className="orbital-stop orbital-stop--violet orbital-stop--strong"
            />
            <stop
              offset="57%"
              className="orbital-stop orbital-stop--cyan orbital-stop--soft"
            />
            <stop
              offset="80%"
              className="orbital-stop orbital-stop--cyan orbital-stop--mid"
            />
            <stop
              offset="100%"
              className="orbital-stop orbital-stop--green orbital-stop--strong"
            />
          </linearGradient>

          <linearGradient
            id="orbital-mask-fade-outer"
            x1="28"
            y1="42"
            x2="372"
            y2="278"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#fff" stopOpacity="0" />
            <stop offset="14%" stopColor="#fff" stopOpacity="0.16" />
            <stop offset="32%" stopColor="#fff" stopOpacity="0.92" />
            <stop offset="52%" stopColor="#fff" stopOpacity="0.2" />
            <stop offset="70%" stopColor="#fff" stopOpacity="0.7" />
            <stop offset="88%" stopColor="#fff" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <linearGradient
            id="orbital-mask-fade-middle"
            x1="374"
            y1="38"
            x2="26"
            y2="282"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#fff" stopOpacity="0.05" />
            <stop offset="18%" stopColor="#fff" stopOpacity="0.55" />
            <stop offset="38%" stopColor="#fff" stopOpacity="0.18" />
            <stop offset="58%" stopColor="#fff" stopOpacity="0.82" />
            <stop offset="78%" stopColor="#fff" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <linearGradient
            id="orbital-mask-fade-inner"
            x1="44"
            y1="286"
            x2="356"
            y2="54"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#fff" stopOpacity="0" />
            <stop offset="18%" stopColor="#fff" stopOpacity="0.78" />
            <stop offset="42%" stopColor="#fff" stopOpacity="0.2" />
            <stop offset="60%" stopColor="#fff" stopOpacity="0.66" />
            <stop offset="80%" stopColor="#fff" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0" />
          </linearGradient>

          <mask
            id="orbital-mask-outer"
            maskUnits="userSpaceOnUse"
            x="0"
            y="0"
            width="400"
            height="320"
          >
            <rect
              width="400"
              height="320"
              fill="url(#orbital-mask-fade-outer)"
            />
          </mask>
          <mask
            id="orbital-mask-middle"
            maskUnits="userSpaceOnUse"
            x="0"
            y="0"
            width="400"
            height="320"
          >
            <rect
              width="400"
              height="320"
              fill="url(#orbital-mask-fade-middle)"
            />
          </mask>
          <mask
            id="orbital-mask-inner"
            maskUnits="userSpaceOnUse"
            x="0"
            y="0"
            width="400"
            height="320"
          >
            <rect
              width="400"
              height="320"
              fill="url(#orbital-mask-fade-inner)"
            />
          </mask>

          <filter
            id="orbital-ambient-blur"
            x="-80"
            y="-80"
            width="560"
            height="480"
            filterUnits="userSpaceOnUse"
          >
            <feGaussianBlur stdDeviation="14" />
          </filter>
          <filter
            id="orbital-particle-blur"
            x="-120%"
            y="-120%"
            width="340%"
            height="340%"
          >
            <feGaussianBlur stdDeviation="0.3" />
          </filter>
        </defs>

        <ellipse
          cx="200"
          cy="160"
          rx="190"
          ry="125"
          fill="url(#orbital-haze)"
          className="orbital-haze"
        />

        <g className="orbital-ambient" filter="url(#orbital-ambient-blur)">
          <ellipse
            cx="312"
            cy="104"
            rx="76"
            ry="48"
            fill="url(#orbital-ambient-violet)"
          />
          <ellipse
            cx="86"
            cy="218"
            rx="68"
            ry="42"
            fill="url(#orbital-ambient-cyan)"
          />
          <ellipse
            cx="205"
            cy="246"
            rx="58"
            ry="30"
            fill="url(#orbital-ambient-green)"
          />
        </g>

        {RINGS.map((ring) => (
          <g
            key={ring.id}
            transform={`rotate(${ring.rotation} 200 160)`}
            className={`orbital-ring-group orbital-ring-group--${ring.depth}`}
          >
            <g mask={ring.mask}>
              <ellipse
                cx="200"
                cy="160"
                rx={ring.rx}
                ry={ring.ry}
                pathLength="100"
                strokeDasharray={ring.hotDash}
                strokeDashoffset={ring.hotOffset}
                className="orbital-ring orbital-ring--shadow"
              />
              <g className="orbital-glow-group">
                <ellipse
                  cx="200"
                  cy="160"
                  rx={ring.rx}
                  ry={ring.ry}
                  stroke={ring.gradient}
                  className="orbital-ring orbital-ring--glow"
                />
                <ellipse
                  cx="200"
                  cy="160"
                  rx={ring.rx}
                  ry={ring.ry}
                  pathLength="100"
                  stroke={ring.gradient}
                  strokeDasharray={ring.hotDash}
                  strokeDashoffset={ring.hotOffset}
                  className="orbital-ring orbital-ring--glow orbital-ring--glow-hot"
                />
              </g>
              <ellipse
                cx="200"
                cy="160"
                rx={ring.rx}
                ry={ring.ry}
                pathLength="100"
                stroke={ring.gradient}
                strokeDasharray={ring.ghostDash}
                className="orbital-ring orbital-ring--ghost"
              />
              <ellipse
                cx="200"
                cy="160"
                rx={ring.rx}
                ry={ring.ry}
                stroke={ring.gradient}
                className="orbital-ring orbital-ring--line"
              />
              <ellipse
                cx="200"
                cy="160"
                rx={ring.rx}
                ry={ring.ry}
                pathLength="100"
                stroke={ring.gradient}
                strokeDasharray={ring.hotDash}
                strokeDashoffset={ring.hotOffset}
                className="orbital-ring orbital-ring--hot"
              />
            </g>

            {ring.dots.map((dot) => (
              <g
                key={`${ring.id}-dot-${dot.x}-${dot.y}`}
                transform={`translate(${dot.x} ${dot.y})`}
                className={`orbital-point orbital-point--${dot.tone}`}
              >
                <circle
                  r={(dot.radius ?? 0.72) * 3.2 + 0.2}
                  fill={`url(#orbital-halo-${dot.tone})`}
                  filter="url(#orbital-particle-blur)"
                  className="orbital-point-halo"
                />
                <circle r={(dot.radius ?? 0.72) * 1.5} className="orbital-point-core" />
              </g>
            ))}

            {ring.particles.map((particle, index) => (
              <g
                key={`${ring.id}-particle-${index}`}
                className={`orbital-particle orbital-particle--${particle.tone}`}
                style={particleStyle(particle)}
              >
                <circle
                  r={particle.radius * 4.2 + 0.8}
                  fill={`url(#orbital-halo-${particle.tone})`}
                  filter="url(#orbital-particle-blur)"
                  className="orbital-particle-halo"
                />
                <circle r={particle.radius} className="orbital-particle-core" />
                <animateMotion
                  dur={`${particle.duration}s`}
                  begin={`-${particle.begin}s`}
                  repeatCount="indefinite"
                  path={ring.path}
                />
              </g>
            ))}
          </g>
        ))}
      </svg>
    </div>
  );
}
