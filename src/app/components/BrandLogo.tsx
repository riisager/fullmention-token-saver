import { useEffect, useState } from "react";

/**
 * FullMention 10-path custom SVG mark + signature `Fu[llM -> LLM]ention` morphing neon glow effect.
 */
export function BrandLogo({
  size = 20,
  showText = true,
  activePulse = false,
  badgeText,
}: {
  size?: number;
  showText?: boolean;
  activePulse?: boolean;
  badgeText?: string;
}) {
  const [hovered, setHovered] = useState(false);
  const [scrollActive, setScrollActive] = useState(false);

  useEffect(() => {
    setScrollActive(true);
    const introTimer = window.setTimeout(() => setScrollActive(false), 1500);

    let scrollTimer: number | undefined;
    const handleScroll = () => {
      setScrollActive(true);
      window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(() => {
        setScrollActive(false);
      }, 1200);
    };

    window.addEventListener("scroll", handleScroll, { passive: true, capture: true });
    return () => {
      window.clearTimeout(introTimer);
      window.clearTimeout(scrollTimer);
      window.removeEventListener("scroll", handleScroll, true);
    };
  }, []);

  const isLlmMorphed = hovered || scrollActive || activePulse;

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="inline-flex items-center gap-2.5 select-none cursor-pointer group"
      title="FullMention · Open-Source Grounded AI Token-Saver PoC"
    >
      <div
        className={`flex items-center justify-center rounded-xl shrink-0 transition-transform duration-300 group-hover:scale-105 ${
          isLlmMorphed ? "animate-logo-squircle" : ""
        }`}
        style={{
          width: size + 12,
          height: size + 12,
          background: "linear-gradient(135deg, #06b6d4 0%, #0284c7 100%)",
          boxShadow: "0 4px 12px rgba(6, 182, 212, 0.25)",
        }}
      >
        <svg
          width={size}
          height={size}
          viewBox="0 0 400 400"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="text-white transition-transform duration-500"
        >
          <path
            d="M97.8357 54.6682C177.199 59.5311 213.038 52.9891 238.043 52.9891C261.298 52.9891 272.24 129.465 262.683 152.048C253.672 173.341 100.331 174.196 93.1919 165.763C84.9363 156.008 89.7095 115.275 89.7095 101.301"
            stroke="currentColor"
            strokeWidth="26"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M98.3318 190.694C-10.6597 291.485 121.25 273.498 148.233 295.083"
            stroke="currentColor"
            strokeWidth="26"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M98.3301 190.694C99.7917 213.702 101.164 265.697 100.263 272.899"
            stroke="currentColor"
            strokeWidth="26"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M208.308 136.239C208.308 131.959 208.308 127.678 208.308 123.399"
            stroke="currentColor"
            strokeWidth="26"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M177.299 137.271C177.035 133.883 177.3 126.121 177.3 123.399"
            stroke="currentColor"
            strokeWidth="26"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M203.398 241.72C352.097 239.921 374.881 226.73 312.524 341.859"
            stroke="currentColor"
            strokeWidth="26"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M285.55 345.448C196.81 341.85 136.851 374.229 178.223 264.509"
            stroke="currentColor"
            strokeWidth="26"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M180.018 345.448C160.77 331.385 139.302 320.213 120.658 304.679"
            stroke="currentColor"
            strokeWidth="26"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M218.395 190.156C219.024 205.562 219.594 220.898 219.594 236.329"
            stroke="currentColor"
            strokeWidth="26"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M218.395 190.156C225.896 202.037 232.97 209.77 241.777 230.329"
            stroke="currentColor"
            strokeWidth="26"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {showText && (
        <div className="flex items-center gap-1.5">
          <span
            className="text-lg font-extrabold tracking-tight"
            style={{ fontFamily: "var(--font-display)" }}
          >
            <span style={{ color: "var(--text-primary)" }}>Fu</span>
            <span
              className={`transition-all duration-300 ${
                isLlmMorphed ? "animate-llm-glow" : ""
              }`}
              style={{
                color: isLlmMorphed ? "var(--accent-hover)" : "var(--text-primary)",
              }}
            >
              {isLlmMorphed ? "LL" : "ll"}
            </span>
            <span
              className={`transition-all duration-300 ${
                isLlmMorphed ? "animate-llm-glow" : ""
              }`}
              style={{
                color: isLlmMorphed ? "var(--accent-hover)" : "var(--accent)",
              }}
            >
              M
            </span>
            <span
              className="transition-all duration-300"
              style={{
                color: isLlmMorphed ? "var(--text-primary)" : "var(--accent)",
              }}
            >
              ention
            </span>
          </span>

          {badgeText && (
            <span
              className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
              style={{
                backgroundColor: "var(--accent-soft)",
                color: "var(--accent)",
              }}
            >
              {badgeText}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
