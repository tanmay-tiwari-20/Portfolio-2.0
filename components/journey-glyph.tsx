import type { Destination } from "@/lib/home-journey";

const paper = "var(--theme-paper)";
const ink = "var(--theme-dark-950)";
const red = "var(--theme-red)";

const glyphs = {
  Experience: <>
    <path d="M9.5 8V5.5q0-2 2-2h5q2 0 2 2V8" fill="none" />
    <rect x="2.5" y="7.5" width="23" height="16.5" rx="3" />
    <path d="M3 13q11 6 22 0" stroke={ink} fill="none" />
    <rect x="11.5" y="13.5" width="5" height="5" rx="1" fill={paper} stroke={ink} />
  </>,
  Projects: <>
    <rect x="2" y="4" width="24" height="20" rx="3" fill={ink} />
    <path d="M2 10V7q0-3 3-3h18q3 0 3 3v3Z" />
    <path d="M6 7h.1M9.5 7h.1" stroke={ink} strokeWidth="2" />
    <path d="m10 14-3 3 3 3m8-6 3 3-3 3" fill="none" stroke={paper} />
    <path d="m15 13-2 8" stroke={red} strokeWidth="2" />
  </>,
  Events: <g transform="rotate(-12 14 14)">
    <path d="M4 6h20q2 0 2 2v3a3 3 0 0 0 0 6v3q0 2-2 2H4q-2 0-2-2v-3a3 3 0 0 0 0-6V8q0-2 2-2Z" />
    <path d="M19 7v14" stroke={ink} strokeDasharray="2 3" />
    <path d="m11 9 1.6 3.2 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5Z" stroke="none" fill={paper} />
  </g>,
  Mentoring: <>
    <path d="M12 10h10q4 0 4 4v10l-5-3h-9q-3 0-3-3v-5q0-3 3-3Z" fill={paper} />
    <path d="M6 4h10q4 0 4 4v5q0 4-4 4H7l-5 3V8q0-4 4-4Z" stroke={ink} strokeWidth="4" />
    <path d="M6 4h10q4 0 4 4v5q0 4-4 4H7l-5 3V8q0-4 4-4Z" />
    <path d="M7 10.5h.1m3.9 0h.1m3.9 0h.1" stroke={ink} strokeWidth="2.3" />
  </>,
  Judging: <>
    <path d="m9 15-4 10 5-1 2 2 3-9m4-2 4 10-5-1-2 2-3-9" fill={paper} />
    <circle cx="14" cy="11" r="9" stroke={ink} strokeWidth="4" />
    <circle cx="14" cy="11" r="9" />
    <path d="m14 5.3 1.8 3.6 4 .6-2.9 2.8.7 4-3.6-1.9-3.6 1.9.7-4-2.9-2.8 4-.6Z" stroke="none" fill={paper} />
  </>,
};

export default function JourneyGlyph({ lane, size = 28 }: { lane: Destination["lane"]; size?: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 28 28" width={size} height={size} fill={red}
      stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
      {glyphs[lane]}
    </svg>
  );
}
