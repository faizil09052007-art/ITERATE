import React from "react";

export type GarmentGuideCategory = "tshirt" | "shirt" | "pant";

interface MeasurementSpec {
  code: string;
  label: string;
  howTo: string;
}

interface GuideDefinition {
  heading: string;
  sublabel: string;
  svgLabel: string;
  specs: MeasurementSpec[];
  steps: string[];
  flatNote: string;
}

function ArrowDefs({ prefix }: { prefix: string }) {
  return (
    <defs>
      <marker
        id={`${prefix}-end`}
        viewBox="0 0 10 10"
        refX="8.5"
        refY="5"
        markerWidth="6"
        markerHeight="6"
        orient="auto"
      >
        <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="#590907" />
      </marker>
      <marker
        id={`${prefix}-start`}
        viewBox="0 0 10 10"
        refX="1.5"
        refY="5"
        markerWidth="6"
        markerHeight="6"
        orient="auto"
      >
        <path d="M 9 1.5 L 1 5 L 9 8.5 z" fill="#590907" />
      </marker>
    </defs>
  );
}

function PillLabel({
  x,
  y,
  text,
  width = 82,
}: {
  x: number;
  y: number;
  text: string;
  width?: number;
}) {
  return (
    <g>
      <rect
        x={x - width / 2}
        y={y - 9}
        width={width}
        height={18}
        rx={9}
        fill="#590907"
      />
      <text
        x={x}
        y={y + 3}
        textAnchor="middle"
        fill="#E8D2B5"
        fontSize="8.5"
        fontWeight="700"
        letterSpacing="0.6"
      >
        {text}
      </text>
    </g>
  );
}

function TshirtTechnicalSvg({ ariaLabel }: { ariaLabel: string }) {
  return (
    <svg
      viewBox="0 0 360 280"
      role="img"
      aria-label={ariaLabel}
      className="w-full max-w-[210px] sm:max-w-[240px] h-auto"
    >
      <ArrowDefs prefix="ts" />

      {/* Front-view T-shirt flat technical sketch */}
      <path
        d="M126 52 C136 66 184 66 194 52 L226 62 L274 106 L248 134 L224 114 L224 252 L96 252 L96 114 L72 134 L46 106 L94 62 Z"
        fill="#FBF7F1"
        stroke="#252321"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Crew neckline rib & back collar drop */}
      <path
        d="M126 52 C136 72 184 72 194 52"
        fill="none"
        stroke="#73695C"
        strokeWidth="1.4"
      />
      <path
        d="M132 54 C142 62 178 62 188 54"
        fill="none"
        stroke="#73695C"
        strokeWidth="1"
        strokeDasharray="2.5 2.5"
      />
      {/* Armhole seams & bottom hem */}
      <path
        d="M94 62 L96 114 M226 62 L224 114"
        fill="none"
        stroke="#73695C"
        strokeWidth="1.2"
        strokeDasharray="3 3"
      />
      <line
        x1="96"
        y1="244"
        x2="224"
        y2="244"
        stroke="#73695C"
        strokeWidth="1"
        strokeDasharray="3 2"
      />

      {/* B · SHOULDER */}
      <line x1="94" y1="22" x2="94" y2="58" stroke="#590907" strokeWidth="1.2" strokeDasharray="2.5 2.5" />
      <line x1="226" y1="22" x2="226" y2="58" stroke="#590907" strokeWidth="1.2" strokeDasharray="2.5 2.5" />
      <line
        x1="98"
        y1="26"
        x2="222"
        y2="26"
        stroke="#590907"
        strokeWidth="2.2"
        markerStart="url(#ts-start)"
        markerEnd="url(#ts-end)"
      />
      <PillLabel x={160} y={26} text="B · SHOULDER" width={88} />

      {/* A · CHEST */}
      <line x1="96" y1="138" x2="96" y2="156" stroke="#590907" strokeWidth="1.4" />
      <line x1="224" y1="138" x2="224" y2="156" stroke="#590907" strokeWidth="1.4" />
      <line
        x1="100"
        y1="147"
        x2="220"
        y2="147"
        stroke="#590907"
        strokeWidth="2.2"
        markerStart="url(#ts-start)"
        markerEnd="url(#ts-end)"
      />
      <PillLabel x={160} y={147} text="A · CHEST" width={72} />

      {/* C · BODY LENGTH (outer right extension) */}
      <line x1="194" y1="52" x2="312" y2="52" stroke="#590907" strokeWidth="1.2" strokeDasharray="2.5 2.5" />
      <line x1="224" y1="252" x2="312" y2="252" stroke="#590907" strokeWidth="1.2" strokeDasharray="2.5 2.5" />
      <line
        x1="302"
        y1="56"
        x2="302"
        y2="248"
        stroke="#590907"
        strokeWidth="2.2"
        markerStart="url(#ts-start)"
        markerEnd="url(#ts-end)"
      />
      <PillLabel x={302} y={196} text="C · BODY LENGTH" width={98} />

      {/* D · SLEEVE LENGTH (along left sleeve edge) */}
      <line
        x1="84"
        y1="52"
        x2="36"
        y2="96"
        stroke="#590907"
        strokeWidth="2.2"
        markerStart="url(#ts-start)"
        markerEnd="url(#ts-end)"
      />
      <PillLabel x={46} y={40} text="D · SLEEVE" width={74} />
    </svg>
  );
}

function ShirtTechnicalSvg({ ariaLabel }: { ariaLabel: string }) {
  return (
    <svg
      viewBox="0 0 368 300"
      role="img"
      aria-label={ariaLabel}
      className="w-full max-w-[210px] sm:max-w-[240px] h-auto"
    >
      <ArrowDefs prefix="sh" />

      {/* Front-view tailored shirt flat technical sketch */}
      <path
        d="M128 48 L158 58 L188 48 L224 62 L286 196 L262 208 L224 126 L224 264 C194 274 122 274 92 264 L92 126 L54 208 L30 196 L92 62 Z"
        fill="#FBF7F1"
        stroke="#252321"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Shirt collar points & center placket */}
      <path
        d="M128 48 L138 78 L158 58 L178 78 L188 48"
        fill="none"
        stroke="#252321"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <line x1="158" y1="58" x2="158" y2="270" stroke="#73695C" strokeWidth="1.3" />
      <line x1="165" y1="62" x2="165" y2="270" stroke="#73695C" strokeWidth="0.9" strokeDasharray="2 2" />
      {[86, 122, 158, 194, 230].map((cy) => (
        <circle key={cy} cx="161.5" cy={cy} r="2.2" fill="#73695C" />
      ))}
      {/* Armholes & cuffs */}
      <path
        d="M92 62 L92 126 M224 62 L224 126"
        fill="none"
        stroke="#73695C"
        strokeWidth="1.2"
        strokeDasharray="3 3"
      />
      <line x1="34" y1="188" x2="58" y2="200" stroke="#73695C" strokeWidth="1.2" />
      <line x1="282" y1="188" x2="258" y2="200" stroke="#73695C" strokeWidth="1.2" />

      {/* B · SHOULDER */}
      <line x1="92" y1="20" x2="92" y2="58" stroke="#590907" strokeWidth="1.2" strokeDasharray="2.5 2.5" />
      <line x1="224" y1="20" x2="224" y2="58" stroke="#590907" strokeWidth="1.2" strokeDasharray="2.5 2.5" />
      <line
        x1="96"
        y1="24"
        x2="220"
        y2="24"
        stroke="#590907"
        strokeWidth="2.2"
        markerStart="url(#sh-start)"
        markerEnd="url(#sh-end)"
      />
      <PillLabel x={158} y={24} text="B · SHOULDER" width={88} />

      {/* A · CHEST */}
      <line x1="92" y1="138" x2="92" y2="156" stroke="#590907" strokeWidth="1.4" />
      <line x1="224" y1="138" x2="224" y2="156" stroke="#590907" strokeWidth="1.4" />
      <line
        x1="96"
        y1="147"
        x2="220"
        y2="147"
        stroke="#590907"
        strokeWidth="2.2"
        markerStart="url(#sh-start)"
        markerEnd="url(#sh-end)"
      />
      <PillLabel x={158} y={147} text="A · CHEST" width={72} />

      {/* C · SHIRT LENGTH */}
      <line x1="188" y1="48" x2="320" y2="48" stroke="#590907" strokeWidth="1.2" strokeDasharray="2.5 2.5" />
      <line x1="180" y1="272" x2="320" y2="272" stroke="#590907" strokeWidth="1.2" strokeDasharray="2.5 2.5" />
      <line
        x1="310"
        y1="52"
        x2="310"
        y2="268"
        stroke="#590907"
        strokeWidth="2.2"
        markerStart="url(#sh-start)"
        markerEnd="url(#sh-end)"
      />
      <PillLabel x={306} y={240} text="C · SHIRT LENGTH" width={104} />

      {/* D · SLEEVE LENGTH */}
      <line
        x1="82"
        y1="54"
        x2="20"
        y2="188"
        stroke="#590907"
        strokeWidth="2.2"
        markerStart="url(#sh-start)"
        markerEnd="url(#sh-end)"
      />
      <PillLabel x={46} y={96} text="D · SLEEVE" width={74} />
    </svg>
  );
}

function PantTechnicalSvg({ ariaLabel }: { ariaLabel: string }) {
  return (
    <svg
      viewBox="0 0 360 310"
      role="img"
      aria-label={ariaLabel}
      className="w-full max-w-[210px] sm:max-w-[240px] h-auto"
    >
      <ArrowDefs prefix="pt" />

      {/* Front-view tailored pant flat technical sketch */}
      <path
        d="M104 48 L216 48 L224 108 L216 286 L168 286 L160 132 L152 286 L104 286 L96 108 Z"
        fill="#FBF7F1"
        stroke="#252321"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Waistband, belt loops, button & front fly */}
      <line x1="102" y1="64" x2="218" y2="64" stroke="#252321" strokeWidth="1.4" />
      {[118, 146, 174, 202].map((lx) => (
        <line key={lx} x1={lx} y1="48" x2={lx} y2="64" stroke="#73695C" strokeWidth="1.4" />
      ))}
      <circle cx="160" cy="56" r="2.6" fill="#73695C" />
      <path d="M160 64 L160 112 Q160 124 152 128" fill="none" stroke="#73695C" strokeWidth="1.3" />
      {/* Pocket curves & hem stitch */}
      <path d="M101 66 Q116 86 112 104" fill="none" stroke="#73695C" strokeWidth="1.1" />
      <path d="M219 66 Q204 86 208 104" fill="none" stroke="#73695C" strokeWidth="1.1" />
      <line x1="104" y1="278" x2="152" y2="278" stroke="#73695C" strokeWidth="1" strokeDasharray="3 2" />
      <line x1="168" y1="278" x2="216" y2="278" stroke="#73695C" strokeWidth="1" strokeDasharray="3 2" />

      {/* A · WAIST */}
      <line x1="104" y1="20" x2="104" y2="44" stroke="#590907" strokeWidth="1.2" strokeDasharray="2.5 2.5" />
      <line x1="216" y1="20" x2="216" y2="44" stroke="#590907" strokeWidth="1.2" strokeDasharray="2.5 2.5" />
      <line
        x1="108"
        y1="24"
        x2="212"
        y2="24"
        stroke="#590907"
        strokeWidth="2.2"
        markerStart="url(#pt-start)"
        markerEnd="url(#pt-end)"
      />
      <PillLabel x={160} y={24} text="A · WAIST" width={72} />

      {/* B · HIP */}
      <line
        x1="100"
        y1="106"
        x2="220"
        y2="106"
        stroke="#590907"
        strokeWidth="2.2"
        markerStart="url(#pt-start)"
        markerEnd="url(#pt-end)"
      />
      <PillLabel x={160} y={106} text="B · HIP" width={60} />

      {/* E · THIGH (across left leg with side callout) */}
      <line
        x1="102"
        y1="156"
        x2="154"
        y2="156"
        stroke="#590907"
        strokeWidth="2.2"
        markerStart="url(#pt-start)"
        markerEnd="url(#pt-end)"
      />
      <line x1="82" y1="156" x2="98" y2="156" stroke="#590907" strokeWidth="1.2" strokeDasharray="2 2" />
      <PillLabel x={46} y={156} text="E · THIGH" width={70} />

      {/* C · INSEAM LENGTH (along inner seam of right leg) */}
      <line
        x1="167"
        y1="138"
        x2="174"
        y2="282"
        stroke="#590907"
        strokeWidth="2.2"
        markerStart="url(#pt-start)"
        markerEnd="url(#pt-end)"
      />
      <PillLabel x={196} y={214} text="C · INSEAM" width={78} />

      {/* D · OUTSEAM LENGTH (outer right extension) */}
      <line x1="216" y1="48" x2="296" y2="48" stroke="#590907" strokeWidth="1.2" strokeDasharray="2.5 2.5" />
      <line x1="216" y1="286" x2="296" y2="286" stroke="#590907" strokeWidth="1.2" strokeDasharray="2.5 2.5" />
      <line
        x1="286"
        y1="52"
        x2="286"
        y2="282"
        stroke="#590907"
        strokeWidth="2.2"
        markerStart="url(#pt-start)"
        markerEnd="url(#pt-end)"
      />
      <PillLabel x={286} y={168} text="D · OUTSEAM" width={88} />
    </svg>
  );
}

const GUIDE_CONTENT: Record<GarmentGuideCategory, GuideDefinition> = {
  tshirt: {
    heading: "T-Shirt Measurement Guide",
    sublabel: "Front-view flat garment reference",
    svgLabel: "Front-view T-shirt illustration showing chest, shoulder, body length, and sleeve length arrows",
    specs: [
      {
        code: "A",
        label: "Chest Measurement",
        howTo:
          "Lay the T-shirt flat and measure straight across from left to right edge, 1 inch below the armholes.",
      },
      {
        code: "B",
        label: "Shoulder Measurement",
        howTo:
          "Measure straight across the top from the left shoulder seam to the right shoulder seam.",
      },
      {
        code: "C",
        label: "Body Length",
        howTo:
          "Measure straight down from the highest point of the shoulder beside the collar to the bottom hem.",
      },
      {
        code: "D",
        label: "Sleeve Length",
        howTo:
          "Measure from the top shoulder seam along the outer sleeve edge down to the sleeve opening.",
      },
    ],
    steps: [
      "Take a flexible measuring tape.",
      "Lay a comfortable, well-fitting T-shirt flat on a smooth surface without stretching.",
      "Measure the chest, shoulder, body length, and sleeve length following arrows A–D.",
      "Compare your measurements with the S–XXL chart above in inches or CM.",
      "Choose the closest matching size (size up if you prefer extra chest drape).",
    ],
    flatNote:
      "Note: Measurements taken from a flat T-shirt are garment measurements, not body measurements.",
  },
  shirt: {
    heading: "Shirt Measurement Guide",
    sublabel: "Front-view flat tailored shirt reference",
    svgLabel: "Front-view shirt illustration showing chest, shoulder, shirt length, and sleeve length arrows",
    specs: [
      {
        code: "A",
        label: "Chest Measurement",
        howTo:
          "Button the shirt and lay it flat; measure straight across the front 1 inch below the armholes.",
      },
      {
        code: "B",
        label: "Shoulder Measurement",
        howTo:
          "Measure straight across from the outer edge of the left shoulder seam to the right shoulder seam.",
      },
      {
        code: "C",
        label: "Shirt Length",
        howTo:
          "Measure vertically from the highest shoulder point next to the collar down to the bottom hem.",
      },
      {
        code: "D",
        label: "Sleeve Length",
        howTo:
          "Measure from the top shoulder seam straight down the outer edge of the sleeve to the cuff end.",
      },
    ],
    steps: [
      "Button up your favourite well-fitting shirt and lay it flat face-up.",
      "Smooth out fabric folds gently without pulling the cloth tight.",
      "Measure the chest, shoulder, shirt length, and sleeve length along arrows A–D.",
      "Match your numbers against the S–XXL Shirt Size Chart in inches or CM.",
      "If your chest sits between two sizes, pick the larger size for a tailored drape.",
    ],
    flatNote:
      "Note: Shirt measurements are taken flat on the garment; compare against a shirt you already own rather than bare skin.",
  },
  pant: {
    heading: "Pant Measurement Guide",
    sublabel: "Front-view flat trouser reference",
    svgLabel: "Front-view pant illustration showing waist, hip, inseam, outseam, and thigh measurement arrows",
    specs: [
      {
        code: "A",
        label: "Waist Measurement",
        howTo:
          "Fasten the top button, lay the trousers flat, and measure straight across the top waistband edge (double for full waist).",
      },
      {
        code: "B",
        label: "Hip Measurement",
        howTo:
          "Measure straight across the widest part of the hip area right below the front fly stitching.",
      },
      {
        code: "C",
        label: "Inseam Length",
        howTo:
          "Measure along the inner leg seam from the center crotch seam straight down to the bottom ankle hem.",
      },
      {
        code: "D",
        label: "Outseam Length",
        howTo:
          "Measure along the outer side seam from the very top edge of the waistband straight down to the hem.",
      },
      {
        code: "E",
        label: "Thigh Measurement",
        howTo:
          "Measure flat across one pant leg just below the crotch seam from the outer seam to the inner seam.",
      },
    ],
    steps: [
      "Fasten the button and zip of a well-fitting pair of trousers and lay them flat.",
      "Align the front and back waistband evenly without stretching.",
      "Measure waist, hip, inseam, outseam, and thigh as shown by arrows A–E.",
      "Compare waist and inseam against the S–XXL Pant Size Chart in inches or CM.",
      "Select the closest waist size; pleated and drawcord styles offer gentle hip ease.",
    ],
    flatNote:
      "Note: Lay the trousers flat on a table and measure seam-to-seam rather than measuring around your body.",
  },
};

export function GarmentMeasurementGuide({
  category,
}: {
  category: GarmentGuideCategory;
}) {
  const guide = GUIDE_CONTENT[category];

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="it-eyebrow text-[var(--iterate-ink)]">
            {guide.heading}
          </h3>
          <p className="text-[11px] text-[var(--iterate-ink-muted)] mt-0.5">
            {guide.sublabel}
          </p>
        </div>
        <span className="text-[11px] font-medium text-[var(--iterate-burgundy)]">
          Follow arrows A–{guide.specs[guide.specs.length - 1]?.code}
        </span>
      </div>

      {/* Front-view Technical Illustration */}
      <div className="bg-[var(--iterate-surface-alt)] border border-[var(--iterate-border)] p-3 flex items-center justify-center">
        {category === "tshirt" && (
          <TshirtTechnicalSvg ariaLabel={guide.svgLabel} />
        )}
        {category === "shirt" && (
          <ShirtTechnicalSvg ariaLabel={guide.svgLabel} />
        )}
        {category === "pant" && <PantTechnicalSvg ariaLabel={guide.svgLabel} />}
      </div>
    </div>
  );
}

export function TshirtMeasurementGuide() {
  return <GarmentMeasurementGuide category="tshirt" />;
}
