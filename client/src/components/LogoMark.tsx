import { Sparkles } from "lucide-react";

export function LogoMark({ className = "" }: { className?: string }) {
  return (
    <div
      className={`flex h-10 w-10 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#12352f,#4d806e)] text-white shadow-[0_10px_25px_rgba(18,53,47,0.2)] ${className}`}
      aria-hidden="true"
    >
      <Sparkles className="h-[18px] w-[18px]" strokeWidth={2.1} />
    </div>
  );
}
