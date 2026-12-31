/** The ecosystem as a still drawing, for browsers without WebGL. */
export default function EcosystemDrawing() {
  const point = (x: number, y: number, z: number) => `${((x - z) * 0.866 * 74).toFixed(1)},${(((x + z) * 0.42 - y) * 74).toFixed(1)}`;
  const solid = (x: number, z: number, w: number, d: number, h: number, base = 0) => {
    const [a, b, c, e] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2], top = base + h;
    return <g key={`${x} ${z} ${w} ${base}`}>
      <path d={`M${point(a, base, e)}L${point(b, base, e)} ${point(b, top, e)} ${point(a, top, e)}Z`} fill="#2b313c" />
      <path d={`M${point(b, base, e)}L${point(b, base, c)} ${point(b, top, c)} ${point(b, top, e)}Z`} fill="#565f6d" />
      <path d={`M${point(a, top, c)}L${point(b, top, c)} ${point(b, top, e)} ${point(a, top, e)}Z`} fill="#aeb6c2" />
    </g>;
  };
  const machine = (x: number, z: number) => [0, 1].map((i) => solid(x, z, 0.72, 0.72, 0.38, i * 0.42));
  return (
    <div className="absolute inset-x-0 bottom-4 top-20 flex items-center justify-center">
      <svg aria-hidden="true" viewBox="-240 -215 480 390" className="h-full max-h-[480px] max-w-[92%]">
        <path d={`M${point(-1.6, 0, 0)}L${point(1.6, 0, 0)}M${point(0, 0, -1.6)}L${point(0, 0, 1.6)}`} stroke="#59616e" strokeWidth="5" />
        {machine(-1.6, 0)}{machine(0, -1.6)}
        {[0, 1, 2, 3, 4, 5].map((i) => [solid(0, -0.62, 0.42, 0.7, 0.28, i * 0.31), solid(0, 0, 1.9, 0.42, 0.28, i * 0.31), solid(0, 0.62, 0.42, 0.7, 0.28, i * 0.31)])}
        {machine(1.6, 0)}{machine(0, 1.6)}
      </svg>
    </div>
  );
}
