/* © 2026 JSM VALOR. All Rights Reserved. */

export default function ValorLogo({ className = "", showPrefix = true }: { className?: string; showPrefix?: boolean }) {
  return (
    <div className={`flex items-baseline gap-1.5 select-none group cursor-pointer ${className}`}>
      {showPrefix && (
        <span 
          className="text-[#FF2E23] font-editorial italic font-bold tracking-tight text-xs uppercase opacity-90 translate-y-[-1px]"
          style={{ letterSpacing: '0.1em' }}
        >
          JSM
        </span>
      )}
      <span 
        className="text-[#1D1611] font-editorial italic font-bold text-xl sm:text-2xl transition-colors"
        style={{ letterSpacing: '0.04em' }}
      >
        VALOR
        <span 
          className="text-[#FF2E23] inline-block transition-transform duration-200 group-hover:scale-125 origin-bottom"
        >
          .
        </span>
      </span>
    </div>
  );
}
