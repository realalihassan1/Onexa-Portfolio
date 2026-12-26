import type { CSSProperties, ReactNode } from "react";
import { faceDepth } from "./shapes";

const range = (count: number) => Array.from({ length: count }, (_, i) => i);
/** Rounded, so the server and the browser print the same numbers. */
const n = (value: number) => Number(value.toFixed(2));
const polar = (angle: number, radius: number) => [n(Math.cos(angle) * radius), n(Math.sin(angle) * radius)] as const;

function voice() {
  return <>
    <circle r="30" /><circle r="5" className="fill-current" stroke="none" />
    {range(72).map((i) => {
      const angle = (i / 72) * Math.PI * 2;
      const length = 4 + 40 * Math.abs(Math.sin(angle * 1.5 + 0.4)) * (0.5 + 0.5 * Math.sin(angle * 9));
      const [x1, y1] = polar(angle, 38), [x2, y2] = polar(angle, 38 + length);
      return <path key={i} d={`M${x1} ${y1}L${x2} ${y2}`} />;
    })}
  </>;
}

const sheets = () => <>
  {range(3).map((i) => <rect key={i} x={-58 + i * 14} y={-72 + i * 8} width="84" height="118" opacity={0.35 + i * 0.3} />)}
  {range(6).map((i) => <path key={i} d={`M-18 ${-22 + i * 9}H42`} />)}
  {[-18, 4, 22, 42].map((x) => <path key={x} d={`M${x} -22V23`} />)}
  <path d="M-18-42H14M-18-35H24M-18 36H30M-18 43H18" />
  <circle cx="44" cy="30" r="32" strokeWidth="2.5" />{range(24).map((i) => { const a = (i / 24) * Math.PI * 2; return <path key={i} d={`M${n(44 + Math.cos(a) * 36)} ${n(30 + Math.sin(a) * 36)}L${n(44 + Math.cos(a) * 39)} ${n(30 + Math.sin(a) * 39)}`} />; })}
</>;

const pathway = () => <>
  {[[0, -52, 86], [0, 8, 46], [0, 62, 14]].map(([x, y, r]) => <ellipse key={y} cx={x} cy={y} rx={r} ry={r * 0.24} />)}
  {range(15).map((i) => {
    const x = -78 + i * 11.2, y = -52 + ((i * 7) % 5) * 6 - 12, to = -32 + (i % 5) * 16;
    return <g key={i}><path d={`M${n(x)} ${y}L${to} 8`} opacity=".45" /><circle cx={n(x)} cy={y} r="2.4" className="fill-current" stroke="none" /></g>;
  })}
  {range(5).map((i) => <g key={i}><path d={`M${-32 + i * 16} 8L0 62`} /><circle cx={-32 + i * 16} cy="8" r="4" className="fill-current" stroke="none" /></g>)}
  <path d="M0 50 10 62 0 74-10 62Z" className="fill-current" />
</>;

const contours = () => <>
  {range(34).map((row) => {
    const y = -1.78 + row * 0.108;
    let line = "";
    for (let x = -1.24; x <= 1.24; x += 0.05) {
      const depth = faceDepth(x, y);
      if (depth !== null) line += `${line ? "L" : "M"}${n(x * 46)} ${n(-y * 46 - depth * 9 + 6)}`;
    }
    return line && <path key={row} d={line} opacity=".8" />;
  })}
  <path d="M-74-70V-92H-52M52-92H74V-70M74 70V92H52M-52 92H-74V70" strokeWidth="1.6" />
</>;

const digitise = () => <>
  {[2, 1, 0].map((i) => <rect key={i} x={-92 - i * 3} y={-46 - i * 5} width="62" height="92" transform={`rotate(${-3 + i * 4} -60 0)`} opacity={1 - i * 0.3} />)}
  {range(6).map((i) => <path key={i} d={`M-84 ${-30 + i * 12}h12m5 0q4-5 8 0t8 0t${4 + (i % 3) * 3} 0`} />)}
  <path d="M-18-60 2-72V72L-18 60Z" />
  <rect x="20" y="-46" width="76" height="92" />{range(7).map((i) => <path key={i} d={`M20 ${n(-34.5 + i * 11.5)}H96`} />)}{[39, 58, 77].map((x) => <path key={x} d={`M${x}-46V46`} />)}
  {range(9).map((i) => <rect key={i} x={24 + (i % 4) * 19} y={n(-31 + ((i * 3) % 6) * 11.5)} width="11" height="4" className="fill-current" stroke="none" />)}
</>;

const market = () => <>
  {range(7).flatMap((row) => range(9 - Math.abs(3 - row)).map((column) => {
    const x = n((column - (8 - Math.abs(3 - row)) / 2) * 20), y = n(18 + (row - 3) * 10);
    const tall = (row * 5 + column * 3) % 11 === 0;
    const height = tall ? 46 : 5 + ((row * 7 + column * 5) % 9);
    return <g key={`${row}-${column}`}><path d={`M${x - 8} ${y - height}l4-4h8l4 4-4 4h-8ZM${x - 8} ${y - height}V${y}l4 4h8l4-4V${y - height}`} fill="#080B14" />{tall && <path d={`M${x} ${y - height - 6}v-10l3-4-3-4-3 4 3 4`} strokeWidth="1.6" />}</g>;
  }))}
</>;

const guidance = () => <>
  {range(5).map((i) => <circle key={i} r={52 + i * 11} opacity={0.6 - i * 0.11} />)}
  {range(3).map((i) => <path key={i} d="M-14-40Q-14-46-8-46H8Q14-46 14-40V-14H40Q46-14 46-8V8Q46 14 40 14H14V40Q14 46 8 46H-8Q-14 46-14 40V14H-40Q-46 14-46 8V-8Q-46-14-40-14H-14Z" transform={`translate(${(i - 1) * 8} ${(i - 1) * -5})`} opacity={0.4 + i * 0.3} />)}
</>;

const ridges = () => <>
  {range(11).map((layer) => {
    let line = `M${-88 + layer * 3} ${-26 + layer * 9}`;
    for (let i = 0; i <= 40; i++) {
      const u = i / 40, wave = Math.sin(Math.PI * u) ** 0.7 * (26 + 15 * Math.sin(u * 5.2 + layer * 0.42) + 8 * Math.sin(u * 11 - layer * 0.61));
      line += `L${n(-88 + layer * 3 + u * 146)} ${n(-26 + layer * 9 - wave)}`;
    }
    return <path key={layer} d={line} fill="#080B14" opacity={0.4 + layer * 0.06} />;
  })}
</>;

const language = () => <>
  {range(9).flatMap((row) => {
    const words: ReactNode[] = [];
    let x = -84;
    for (let i = 0; x < (row % 3 === 2 ? 10 : 70); i++) {
      const width = 7 + ((row * 5 + i * 7) % 13);
      words.push(<rect key={`${row}-${i}`} x={x} y={-68 + row * 16} width={width} height="4.5" rx="1" className="fill-current" stroke="none" opacity={0.25 + ((row * 3 + i) % 5) * 0.15} />);
      x += width + 5;
    }
    return words;
  })}
  <path d="M-92-78V78M92-78V78" />
</>;

const DRAWINGS = [voice, sheets, pathway, contours, digitise, market, guidance, ridges, language];

/** A quiet line drawing of a project's 3D object, for placeholders and for browsers without WebGL. */
export default function ProjectMotif({ index, className = "", style }: { index: number; className?: string; style?: CSSProperties }) {
  return <svg aria-hidden="true" viewBox="-100 -100 200 200" fill="none" stroke="currentColor" strokeWidth=".8" className={className} style={style}>{DRAWINGS[index]()}</svg>;
}
