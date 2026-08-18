import { useAuth } from "@/_core/hooks/useAuth";
import { LogoMark } from "@/components/LogoMark";
import { Button } from "@/components/ui/button";
import { startLogin } from "@/const";
import { ArrowRight, ShieldCheck } from "lucide-react";
import AdminPortal from "./AdminPortal";
import EmployeePortal from "./EmployeePortal";

export default function Home() {
  const { user, loading } = useAuth();

  if (loading) return <div className="flex min-h-screen items-center justify-center bg-[#f5f7f3]"><LogoMark className="animate-pulse" /></div>;
  if (!user) return <SignInScreen />;
  return user.role === "admin" ? <AdminPortal /> : <EmployeePortal />;
}

function SignInScreen() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f5f7f3] px-5 py-12 text-[#17342c]">
      <div className="absolute -left-28 -top-36 h-[460px] w-[460px] rounded-full bg-[#dceade] blur-3xl" />
      <div className="absolute -bottom-36 -right-28 h-[440px] w-[440px] rounded-full bg-[#eee8d9] blur-3xl" />
      <section className="relative w-full max-w-[530px] rounded-[30px] border border-white/80 bg-white/85 p-7 text-center shadow-[0_24px_70px_rgba(29,58,49,0.12)] backdrop-blur-xl sm:p-10">
        <LogoMark className="mx-auto h-14 w-14 rounded-[20px]" />
        <p className="mt-7 text-[11px] font-bold uppercase tracking-[0.18em] text-[#6d8379]">Personal onboarding</p>
        <h1 className="mt-3 font-display text-5xl leading-[0.95] tracking-[-0.05em]">A considered start.</h1>
        <p className="mx-auto mt-5 max-w-sm text-[15px] leading-7 text-[#6a8178]">Sign in to access your personalized onboarding experience or the protected administrator workspace.</p>
        <Button onClick={() => startLogin()} className="mt-8 h-12 w-full rounded-xl bg-[#173d34] text-[15px] shadow-[0_12px_24px_rgba(21,58,50,0.18)] hover:bg-[#285549]">Sign in to continue <ArrowRight className="ml-2 h-4 w-4" /></Button>
        <p className="mt-5 flex items-center justify-center gap-2 text-xs text-[#7e9189]"><ShieldCheck className="h-3.5 w-3.5" />Role-protected access</p>
      </section>
    </main>
  );
}
