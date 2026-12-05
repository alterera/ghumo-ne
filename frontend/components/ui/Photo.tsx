import Image from "next/image";

// Art-directed placeholder scenes until real photography is supplied.
// Use `tone:<name>` as the src; any real path/URL renders through next/image.
const tones: Record<string, { sky: [string, string]; far: string; near: string }> = {
  meghalaya: { sky: ["#cfe0d2", "#7fa58c"], far: "#3f6b55", near: "#1f3d2f" },
  bhutan: { sky: ["#f1d9b0", "#c98f4b"], far: "#7a5a3a", near: "#2b2a22" },
  kaziranga: { sky: ["#f6d9a0", "#d98a4a"], far: "#6f7f47", near: "#2f3a22" },
  sikkim: { sky: ["#dfe8ee", "#9fb4c4"], far: "#6a7f92", near: "#2b3a48" },
  arunachal: { sky: ["#e9dfd2", "#b8a58c"], far: "#7b6d5c", near: "#33291f" },
  nagaland: { sky: ["#e3d3b0", "#a9895a"], far: "#586b46", near: "#222d1b" },
};

export function Photo({
  src,
  alt,
  className = "",
  priority = false,
  sizes = "100vw",
}: {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
}) {
  if (!src.startsWith("tone:")) {
    return (
      <div className={`relative overflow-hidden ${className}`}>
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" />
      </div>
    );
  }
  const key = src.slice(5);
  const t = tones[key] ?? tones.meghalaya;
  const id = `g-${key}`;
  return (
    <div className={`relative overflow-hidden ${className}`} role="img" aria-label={alt}>
      <svg
        viewBox="0 0 800 500"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
        aria-hidden
      >
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={t.sky[0]} />
            <stop offset="1" stopColor={t.sky[1]} />
          </linearGradient>
        </defs>
        <rect width="800" height="500" fill={`url(#${id})`} />
        <circle cx="610" cy="140" r="46" fill="#fff" opacity="0.55" />
        <path d="M0 330 L120 230 L220 300 L350 190 L480 300 L600 220 L800 320 L800 500 L0 500Z" fill={t.far} opacity="0.85" />
        <path d="M0 400 L140 330 L260 390 L420 310 L580 395 L720 340 L800 380 L800 500 L0 500Z" fill={t.near} />
      </svg>
    </div>
  );
}
