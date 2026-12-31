/** A still, drawn crystal for browsers without WebGL. */
export default function StaticCrystal({ accent, className = "inset-x-0 bottom-[262px] top-20" }: { accent: string; className?: string }) {
  return (
    <div aria-hidden="true" className={`absolute flex items-center justify-center ${className}`}>
      <svg viewBox="0 0 200 320" className="h-full max-h-[440px]">
        <defs><linearGradient id="service-crystal" x1="0" y1="0" x2="1" y2="1"><stop stopColor={accent} /><stop offset=".55" stopColor="#1677FF" /><stop offset="1" stopColor="#101725" /></linearGradient></defs>
        <path d="M82 0 24 84 0 176 26 184Z" fill="#E5EAF3" />
        <path d="M82 0 26 184 38 270 132 270 170 240 134 66Z" fill="#04060b" />
        <path d="M82 0 134 66 152 54 104 8Z" fill="#3a4356" />
        <path d="M152 54 134 66 118 160 176 218 198 150Z" fill="url(#service-crystal)" />
        <path d="M0 176 26 184 38 270Z" fill="#49546a" />
        <path d="M118 160 176 218 170 240 132 270Z" fill="#0c1220" />
        <path d="M38 270 132 270 100 320Z" fill="#171E2C" />
      </svg>
    </div>
  );
}
