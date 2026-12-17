// Original flat illustrations, one per service. Drawn on a 240×160 room;
// the important parts sit in the middle so narrow crops still read.
import type { ServiceId } from "@/lib/options";

const ink = "#171c19", clay = "#8b4938", sand = "#c4a77d", soil = "#e56c1f", ivory = "#f3eee5", leaf = "#5f7356", sky = "#cfe0dd";

const Plant = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M0 0c-10-8-12-20-8-26 7 4 9 14 8 26Zm0 0c10-7 13-18 10-25-8 3-11 13-10 25Zm0 0c-2-14 0-26 4-32 4 8 2 22-4 32Z" fill={leaf} />
    <path d="M-9-2h18l-3 16H-6Z" fill={clay} />
  </g>
);

const scenes: Record<ServiceId, React.ReactNode> = {
  "home-interiors": (
    <>
      <rect width="240" height="160" fill="#efe4d3" />
      <rect y="128" width="240" height="32" fill="#b98d5f" />
      <rect x="86" y="24" width="68" height="52" fill={sky} />
      <path d="M120 24v52M86 50h68" stroke="#fff" strokeWidth="3" />
      <path d="M74 18h16c-2 26-6 46-14 66Zm92 0h-16c2 26 6 46 14 66Z" fill={clay} />
      <rect x="72" y="132" width="100" height="12" rx="6" fill={ivory} />
      <rect x="76" y="88" width="88" height="26" rx="10" fill={soil} />
      <rect x="68" y="104" width="104" height="26" rx="8" fill="#c9581a" />
      <rect x="90" y="92" width="22" height="18" rx="5" fill={ivory} />
      <path d="M78 130v8m84-8v8" stroke={ink} strokeWidth="4" />
      <path d="M192 128V62" stroke={ink} strokeWidth="2.5" />
      <path d="M180 66h24l-6-16h-12Z" fill={sand} />
      <Plant x={46} y={126} />
    </>
  ),
  "home-renovation": (
    <>
      <rect width="240" height="160" fill="#e3e1da" />
      <path d="M0 0h118c-6 30 8 44-2 70s4 38-4 58H0Z" fill="#a9bfb2" />
      <rect y="128" width="240" height="32" fill="#9a8f80" />
      <g stroke="#fff" strokeWidth="2" fill="#d9c6a5">
        {[0, 1, 2, 3].map((c) => [0, 1].map((r) => <rect key={`${c}${r}`} x={118 + c * 18} y={60 + r * 16} width="18" height="16" />))}
      </g>
      <rect x="112" y="94" width="100" height="6" fill={ink} />
      <rect x="116" y="100" width="92" height="28" fill={clay} />
      <path d="M147 100v28m31-28v28" stroke="#fff" strokeOpacity=".5" strokeWidth="2" />
      <rect x="126" y="22" width="56" height="26" fill={clay} />
      <path d="M154 22v26" stroke="#fff" strokeOpacity=".5" strokeWidth="2" />
      <path d="m58 144 18-92m14 92L82 52M63 120h26M68 96h18M72 74h12" stroke={soil} strokeWidth="4" strokeLinecap="round" fill="none" />
      <path d="M92 40h22v10H92zm11 10v16" fill={soil} stroke={ink} strokeWidth="2" />
    </>
  ),
  "buy-property": (
    <>
      <rect width="240" height="160" fill="#e9dcc6" />
      <rect y="134" width="240" height="26" fill="#a98d6c" />
      <rect x="90" y="30" width="60" height="104" fill={ink} />
      <path d="M90 30 130 44v82l-40 8Z" fill={clay} />
      <circle cx="122" cy="88" r="3.5" fill={sand} />
      <rect x="82" y="134" width="76" height="8" fill={ivory} />
      <g stroke={soil} strokeWidth="5" fill="none" strokeLinecap="round">
        <circle cx="176" cy="64" r="10" />
        <path d="M176 74v30m0-8h9m-9 8h7" />
      </g>
      <rect x="54" y="54" width="22" height="30" fill={sky} />
      <path d="M65 54v30" stroke="#fff" strokeWidth="2" />
      <Plant x={66} y={128} />
    </>
  ),
  "sell-property": (
    <>
      <rect width="240" height="160" fill={sky} />
      <path d="M0 128c60-14 150-12 240 0v32H0Z" fill="#9db08a" />
      <path d="M70 70 104 46l34 24v62H70Z" fill={ivory} />
      <path d="m64 74 40-29 40 29" stroke={clay} strokeWidth="7" fill="none" strokeLinejoin="round" />
      <rect x="94" y="100" width="20" height="32" fill={clay} />
      <rect x="78" y="82" width="14" height="14" fill={ink} fillOpacity=".75" />
      <rect x="116" y="82" width="14" height="14" fill={ink} fillOpacity=".75" />
      <path d="M160 146V86" stroke={ink} strokeWidth="4" />
      <rect x="146" y="76" width="44" height="30" rx="3" fill={soil} />
      <path d="M153 86h30m-30 9h20" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      <circle cx="186" cy="36" r="12" fill="#f5c983" />
    </>
  ),
};

export function RoomArt({ service, className }: { service: ServiceId; className?: string }) {
  return (
    <svg viewBox="0 0 240 160" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true" focusable="false">
      {scenes[service]}
    </svg>
  );
}
