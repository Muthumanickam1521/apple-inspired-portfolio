export function UpdateBanner() {
  return (
    <section className="update-banner" aria-label="Website update notice">
      <div className="update-banner-inner shell">
        <div className="update-art-wrap">
          <svg
            className="update-art"
            width="180"
            height="180"
            viewBox="0 0 180 180"
            fill="none"
            role="img"
            aria-label="Artistic looping construction and progress animation"
          >
            {/* Subtle architectural blueprint circles & crosshairs */}
            <circle cx="90" cy="90" r="78" stroke="#eceef2" strokeWidth="1" />
            <circle cx="90" cy="90" r="56" stroke="#f1f3f6" strokeWidth="1" />
            <line x1="90" y1="6" x2="90" y2="20" stroke="#d2d2d7" strokeWidth="1.25" strokeLinecap="round" />
            <line x1="90" y1="160" x2="90" y2="174" stroke="#d2d2d7" strokeWidth="1.25" strokeLinecap="round" />
            <line x1="6" y1="90" x2="20" y2="90" stroke="#d2d2d7" strokeWidth="1.25" strokeLinecap="round" />
            <line x1="160" y1="90" x2="174" y2="90" stroke="#d2d2d7" strokeWidth="1.25" strokeLinecap="round" />

            {/* Outer dashed orbit ring rotating clockwise */}
            <g className="update-orbit-cw">
              <circle
                cx="90"
                cy="90"
                r="70"
                stroke="#111111"
                strokeOpacity="0.16"
                strokeWidth="1.5"
                strokeDasharray="6 10"
                strokeLinecap="round"
              />
              <circle cx="90" cy="20" r="3.5" fill="#111111" />
              <circle cx="150.6" cy="125" r="2.5" fill="#9ca3af" />
            </g>

            {/* Inner precision drafting arc with orbiting blue accent dot rotating counter-clockwise */}
            <g className="update-orbit-ccw">
              <path
                d="M90 36 A54 54 0 0 1 144 90"
                stroke="#0071e3"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <path
                d="M90 144 A54 54 0 0 1 36 90"
                stroke="#0071e3"
                strokeOpacity="0.28"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx="144" cy="90" r="5" fill="#0071e3" />
              <circle cx="144" cy="90" r="9" fill="#0071e3" fillOpacity="0.14" />
            </g>

            {/* Geometric sparkle marks */}
            <g className="update-sparkle-1">
              <path d="M36 42 L38 47 L43 49 L38 51 L36 56 L34 51 L29 49 L34 47 Z" fill="#0071e3" />
            </g>
            <g className="update-sparkle-2">
              <path d="M142 36 L143.3 39.7 L147 41 L143.3 42.3 L142 46 L140.7 42.3 L137 41 L140.7 39.7 Z" fill="#111111" />
            </g>

            {/* Three modular blocks assembling & floating in staggered loop */}
            <g className="update-block-1">
              <rect x="60" y="92" width="38" height="28" rx="7" fill="#111111" />
              <rect x="68" y="102" width="16" height="3" rx="1.5" fill="#ffffff" fillOpacity="0.7" />
              <rect x="68" y="109" width="22" height="3" rx="1.5" fill="#ffffff" fillOpacity="0.32" />
            </g>

            <g className="update-block-2">
              <rect x="82" y="60" width="38" height="28" rx="7" fill="#0071e3" />
              <circle cx="94" cy="74" r="4.5" fill="#ffffff" fillOpacity="0.92" />
              <rect x="103" y="72" width="10" height="4" rx="2" fill="#ffffff" fillOpacity="0.55" />
            </g>

            <g className="update-block-3">
              <rect x="100" y="92" width="24" height="24" rx="7" fill="#e5e7eb" stroke="#d1d5db" strokeWidth="1" />
              <path d="M108 104 L111 107 L116.5 100.5" stroke="#111111" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </svg>
        </div>

        <p className="update-pill">
          <span className="update-pill-dot" aria-hidden="true" />
          Work in progress
        </p>

        <h2 className="update-banner-title">
          I am updating my website.
          <span className="update-banner-sub">Thanks for visiting :)</span>
        </h2>

        <div className="update-progress-track" aria-hidden="true">
          <span className="update-progress-bar" />
        </div>
      </div>
    </section>
  );
}
