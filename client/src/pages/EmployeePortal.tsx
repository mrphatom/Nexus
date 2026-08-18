import { useAuth } from "@/_core/hooks/useAuth";
import { LogoMark } from "@/components/LogoMark";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { getWelcomeVideoPresentation } from "@shared/welcomeVideo";
import { Check, ChevronRight, Clock3, ExternalLink, LogOut, Sparkles } from "lucide-react";
import { toast } from "sonner";

function formatDate(value: Date) {
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(
    new Date(value)
  );
}

export default function EmployeePortal() {
  const { user, logout } = useAuth();
  const utils = trpc.useUtils();
  const dashboard = trpc.onboarding.dashboard.useQuery(undefined, {
    enabled: user?.role === "user",
  });
  const completion = trpc.onboarding.setTaskCompletion.useMutation({
    onSuccess: () => utils.onboarding.dashboard.invalidate(),
    onError: error => toast.error(error.message),
  });

  if (dashboard.isLoading || !dashboard.data) {
    return <EmployeePortalSkeleton />;
  }

  const { settings, sections, onboarding, progress, totalTasks, completedTasks } = dashboard.data;
  const completedSections = sections.filter(section => section.progress === 100).length;
  const welcomeVideo = getWelcomeVideoPresentation(settings.welcomeVideoUrl);
  const elapsedDays = Math.max(
    1,
    Math.min(
      settings.durationDays,
      Math.floor((Date.now() - new Date(onboarding.startDate).getTime()) / 86_400_000) + 1
    )
  );

  return (
    <div className="min-h-screen bg-[#f5f7f3] text-[#17312c]">
      <header className="sticky top-0 z-30 border-b border-[#17312c]/[0.08] bg-[#f5f7f3]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-[76px] max-w-[1400px] items-center justify-between px-5 sm:px-8">
          <div className="flex items-center gap-3">
            {settings.logoUrl ? (
              <img src={settings.logoUrl} alt={`${settings.companyName} logo`} className="h-10 w-10 rounded-2xl object-cover" />
            ) : (
              <LogoMark />
            )}
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#698078]">Onboarding</p>
              <p className="text-[15px] font-semibold tracking-[-0.02em]">{settings.companyName}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold leading-none">{user?.name || "New hire"}</p>
              <p className="mt-1 text-xs text-[#698078]">Your onboarding space</p>
            </div>
            <Avatar className="h-9 w-9 border border-white bg-[#dce8e0] text-[#17312c]">
              <AvatarFallback className="bg-[#dce8e0] text-xs font-bold">{user?.name?.charAt(0).toUpperCase() || "N"}</AvatarFallback>
            </Avatar>
            <Button variant="ghost" size="icon" onClick={logout} aria-label="Sign out" className="rounded-xl text-[#698078] hover:bg-white hover:text-[#17312c]">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] px-5 pb-16 pt-8 sm:px-8 lg:pt-12">
        <section className="relative overflow-hidden rounded-[30px] bg-[#173c34] px-6 py-8 text-[#f8fbf8] shadow-[0_24px_60px_rgba(25,57,50,0.17)] sm:px-10 sm:py-10">
          <div className="absolute -right-28 -top-40 h-[350px] w-[350px] rounded-full bg-[#b7d5c2]/20 blur-3xl" />
          <div className="absolute bottom-0 left-[40%] h-24 w-24 rounded-full border border-white/10" />
          <div className="relative grid gap-9 lg:grid-cols-[1fr_230px] lg:items-end">
            <div className="max-w-3xl">
              <Badge className="border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-[0.08em] text-[#e7f1e9] hover:bg-white/10">
                <Sparkles className="mr-1.5 h-3.5 w-3.5" /> YOUR JOURNEY
              </Badge>
              <h1 className="mt-5 font-display text-4xl leading-[0.94] tracking-[-0.045em] sm:text-5xl lg:text-6xl">Welcome, {user?.name?.split(" ")[0] || "there"}.</h1>
              <p className="mt-5 max-w-2xl text-[15px] leading-7 text-[#d1e2d5] sm:text-base">{settings.welcomeMessage}</p>
              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-[#d1e2d5]">
                <span className="flex items-center gap-2"><Clock3 className="h-4 w-4 text-[#b8d8c1]" />Day {elapsedDays} of {settings.durationDays}</span>
                <span className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-[#b8d8c1]" />Started {formatDate(onboarding.startDate)}</span>
              </div>
            </div>
            <div className="mx-auto flex h-[184px] w-[184px] shrink-0 items-center justify-center rounded-full bg-white/[0.04] p-3 lg:mx-0 lg:justify-self-end">
              <div className="progress-ring flex h-full w-full items-center justify-center rounded-full" style={{ background: `conic-gradient(#c8e5d0 ${progress * 3.6}deg, rgba(255,255,255,.13) 0deg)` }}>
                <div className="flex h-[134px] w-[134px] flex-col items-center justify-center rounded-full bg-[#173c34]">
                  <span className="font-display text-5xl leading-none tracking-[-0.06em]">{progress}<span className="text-2xl">%</span></span>
                  <span className="mt-2 text-[10px] font-bold tracking-[0.16em] text-[#b8d8c1]">COMPLETE</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {welcomeVideo && (
          <section className="mt-8 overflow-hidden rounded-[26px] border border-[#17312c]/[0.08] bg-white shadow-[0_16px_36px_rgba(29,57,51,0.06)]">
            <div className="grid lg:grid-cols-[0.82fr_1.18fr]">
              <div className="flex flex-col justify-center bg-[#e8f0e9] p-7 sm:p-9">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#668077]">A message for you</p>
                <h2 className="mt-3 font-display text-4xl leading-[0.95] tracking-[-0.04em] text-[#173c34]">{settings.welcomeVideoTitle || "A warm welcome from the team."}</h2>
                <p className="mt-4 max-w-md text-sm leading-6 text-[#60786e]">Take a moment to hear directly from the people who are excited to have you here.</p>
              </div>
              <div className="aspect-video bg-[#102c25]">
                {welcomeVideo.kind === "embed" ? (
                  <iframe title={settings.welcomeVideoTitle || "Welcome video"} src={welcomeVideo.src} className="h-full w-full border-0" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowFullScreen />
                ) : (
                  <video className="h-full w-full bg-[#102c25] object-contain" controls preload="metadata" src={welcomeVideo.src}><track kind="captions" /></video>
                )}
              </div>
            </div>
          </section>
        )}

        <section className="mt-10 grid gap-8 xl:grid-cols-[minmax(0,1fr)_294px]">
          <div>
            <div className="mb-5 flex items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#698078]">Your plan</p>
                <h2 className="mt-1 font-display text-3xl tracking-[-0.035em] text-[#17312c]">The path ahead</h2>
              </div>
              <p className="text-sm text-[#698078]"><span className="font-bold text-[#17312c]">{completedTasks}</span> of {totalTasks} tasks done</p>
            </div>

            <div className="space-y-4">
              {sections.map((section, index) => (
                <article key={section.id} className="group overflow-hidden rounded-[22px] border border-[#17312c]/[0.07] bg-white shadow-[0_10px_28px_rgba(29,57,51,0.035)] transition-shadow duration-200 hover:shadow-[0_18px_38px_rgba(29,57,51,0.08)]">
                  <div className="grid gap-4 p-5 sm:grid-cols-[44px_minmax(0,1fr)_88px] sm:items-start sm:p-6">
                    <div className={`flex h-11 w-11 items-center justify-center rounded-2xl text-sm font-bold ${section.progress === 100 ? "bg-[#dceee1] text-[#1d5c48]" : "bg-[#edf2ee] text-[#48635a]"}`}>
                      {section.progress === 100 ? <Check className="h-5 w-5" /> : String(index + 1).padStart(2, "0")}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-3">
                        <h3 className="text-[17px] font-semibold tracking-[-0.02em]">{section.title}</h3>
                        {section.progress === 100 && <Badge variant="secondary" className="rounded-full bg-[#e1f1e6] text-[10px] font-bold tracking-[0.07em] text-[#206349]">COMPLETE</Badge>}
                      </div>
                      <p className="mt-1.5 max-w-2xl text-sm leading-6 text-[#698078]">{section.description}</p>
                      {section.linkUrl && (
                        <a href={section.linkUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#246348] underline decoration-[#a8c9b2] underline-offset-4 transition-colors hover:text-[#173c34]">
                          {section.linkLabel || "Open resource"}<ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                    <div className="sm:text-right">
                      <p className="text-xl font-semibold tracking-[-0.04em] text-[#173c34]">{section.progress}%</p>
                      <p className="mt-1 text-[11px] font-medium text-[#91a39c]">{section.completedTasks}/{section.tasks.length} done</p>
                    </div>
                  </div>

                  <div className="border-t border-[#17312c]/[0.06] bg-[#fbfcfa] px-5 py-3 sm:px-6">
                    {section.tasks.length === 0 ? (
                      <p className="py-1 text-sm text-[#698078]">No tasks have been added to this section yet.</p>
                    ) : (
                      <div className="divide-y divide-[#17312c]/[0.055]">
                        {section.tasks.map(task => (
                          <label key={task.id} className="flex items-start gap-3 py-3.5 first:pt-1 last:pb-1">
                            <Checkbox
                              checked={task.completed}
                              disabled={completion.isPending}
                              onCheckedChange={checked => completion.mutate({ taskId: task.id, complete: checked === true })}
                              className="mt-0.5 h-[18px] w-[18px] rounded-md border-[#a6bab0] data-[state=checked]:border-[#27654b] data-[state=checked]:bg-[#27654b]"
                            />
                            <span className="min-w-0 flex-1">
                              <span className={`block text-sm font-medium transition-colors ${task.completed ? "text-[#8aa097] line-through" : "text-[#234038]"}`}>{task.title}</span>
                              {task.description && <span className="mt-0.5 block text-xs leading-5 text-[#81948c]">{task.description}</span>}
                            </span>
                            <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-[#b6c3bd]" />
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>

          <aside className="h-fit rounded-[22px] border border-[#17312c]/[0.07] bg-white p-6 shadow-[0_10px_28px_rgba(29,57,51,0.035)] xl:sticky xl:top-28">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#698078]">Progress recap</p>
            <div className="mt-5 h-2 overflow-hidden rounded-full bg-[#e8efea]"><div className="h-full rounded-full bg-[#326c53] transition-all duration-300" style={{ width: `${progress}%` }} /></div>
            <div className="mt-5 grid grid-cols-2 gap-4">
              <div><p className="font-display text-3xl tracking-[-0.04em]">{completedSections}<span className="text-lg text-[#9aacA3]">/{sections.length}</span></p><p className="mt-1 text-xs text-[#789087]">sections done</p></div>
              <div><p className="font-display text-3xl tracking-[-0.04em]">{settings.durationDays - elapsedDays}<span className="text-lg text-[#9aacA3]"> d</span></p><p className="mt-1 text-xs text-[#789087]">days remaining</p></div>
            </div>
            <div className="mt-6 rounded-2xl bg-[#eff5f0] p-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5f776d]">A thoughtful pace</p>
              <p className="mt-2 text-sm leading-6 text-[#496158]">Make steady progress at the pace that helps you do your best work.</p>
            </div>
          </aside>
        </section>
      </main>
    </div>
  );
}

function EmployeePortalSkeleton() {
  return (
    <div className="min-h-screen bg-[#f5f7f3] p-5 sm:p-8">
      <div className="mx-auto max-w-[1400px]">
        <Skeleton className="h-12 w-52 rounded-2xl" />
        <Skeleton className="mt-8 h-[300px] w-full rounded-[30px]" />
        <div className="mt-10 grid gap-4"><Skeleton className="h-44 rounded-[22px]" /><Skeleton className="h-44 rounded-[22px]" /><Skeleton className="h-44 rounded-[22px]" /></div>
      </div>
    </div>
  );
}
