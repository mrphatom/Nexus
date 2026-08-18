import { LogoMark } from "@/components/LogoMark";
import DashboardLayout from "@/components/DashboardLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { ArrowDown, ArrowUp, CheckCircle2, ChevronRight, ClipboardList, ExternalLink, GripVertical, LayoutPanelTop, Pencil, PlayCircle, Plus, Save, Settings2, Trash2, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

type Section = {
  id: number;
  title: string;
  description: string;
  linkLabel: string | null;
  linkUrl: string | null;
  position: number;
  progress: number;
  tasks: { id: number; title: string; description: string | null; position: number; completed: boolean }[];
};

function formatDate(value: Date) {
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));
}

export default function AdminPortal() {
  return (
    <DashboardLayout>
      <AdminContent />
    </DashboardLayout>
  );
}

function AdminContent() {
  const utils = trpc.useUtils();
  const overview = trpc.admin.overview.useQuery();
  const [activeView, setActiveView] = useState<"overview" | "people" | "experience">("overview");
  const [companyName, setCompanyName] = useState("");
  const [welcomeMessage, setWelcomeMessage] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [welcomeVideoUrl, setWelcomeVideoUrl] = useState("");
  const [welcomeVideoTitle, setWelcomeVideoTitle] = useState("");
  const [durationDays, setDurationDays] = useState("30");
  const [showNewSection, setShowNewSection] = useState(false);
  const [newSection, setNewSection] = useState({ title: "", description: "", linkLabel: "", linkUrl: "" });

  useEffect(() => {
    if (!overview.data) return;
    setCompanyName(overview.data.settings.companyName);
    setWelcomeMessage(overview.data.settings.welcomeMessage);
    setLogoUrl(overview.data.settings.logoUrl || "");
    setWelcomeVideoUrl(overview.data.settings.welcomeVideoUrl || "");
    setWelcomeVideoTitle(overview.data.settings.welcomeVideoTitle || "");
    setDurationDays(String(overview.data.settings.durationDays));
  }, [overview.data]);

  const refresh = () => utils.admin.overview.invalidate();
  const saveSettings = trpc.admin.saveSettings.useMutation({ onSuccess: () => { toast.success("Brand and timeline saved."); refresh(); }, onError: error => toast.error(error.message) });
  const createSection = trpc.admin.createSection.useMutation({ onSuccess: () => { toast.success("Section added."); setShowNewSection(false); setNewSection({ title: "", description: "", linkLabel: "", linkUrl: "" }); refresh(); }, onError: error => toast.error(error.message) });
  const updateSection = trpc.admin.updateSection.useMutation({ onSuccess: refresh, onError: error => toast.error(error.message) });
  const deleteSection = trpc.admin.deleteSection.useMutation({ onSuccess: () => { toast.success("Section removed."); refresh(); }, onError: error => toast.error(error.message) });
  const reorderSections = trpc.admin.reorderSections.useMutation({ onSuccess: refresh, onError: error => toast.error(error.message) });
  const createTask = trpc.admin.createTask.useMutation({ onSuccess: refresh, onError: error => toast.error(error.message) });
  const updateTask = trpc.admin.updateTask.useMutation({ onSuccess: refresh, onError: error => toast.error(error.message) });
  const deleteTask = trpc.admin.deleteTask.useMutation({ onSuccess: refresh, onError: error => toast.error(error.message) });

  if (overview.isLoading || !overview.data) return <AdminSkeleton />;

  const { settings, sections, employees, totalTasks } = overview.data;
  const averageProgress = employees.length ? Math.round(employees.reduce((sum, employee) => sum + employee.progress, 0) / employees.length) : 0;
  const completedEmployees = employees.filter(employee => employee.completedAt).length;
  const navItems = [
    { id: "overview" as const, label: "Overview", icon: LayoutPanelTop },
    { id: "people" as const, label: "New hires", icon: Users },
    { id: "experience" as const, label: "Experience", icon: Settings2 },
  ];

  function moveSection(currentIndex: number, direction: -1 | 1) {
    const nextIndex = currentIndex + direction;
    if (nextIndex < 0 || nextIndex >= sections.length) return;
    const ids = sections.map(section => section.id);
    [ids[currentIndex], ids[nextIndex]] = [ids[nextIndex], ids[currentIndex]];
    reorderSections.mutate({ sectionIds: ids });
  }

  return (
    <div className="min-h-full bg-[#f7f8f6] px-3 py-3 sm:px-5 sm:py-5">
      <div className="mx-auto max-w-[1360px]">
        <header className="flex flex-col justify-between gap-5 rounded-[24px] border border-[#213b34]/[0.07] bg-white px-5 py-5 shadow-[0_10px_30px_rgba(31,52,46,0.045)] sm:flex-row sm:items-center sm:px-7">
          <div className="flex items-center gap-3.5">
            {settings.logoUrl ? <img src={settings.logoUrl} alt="Company logo" className="h-11 w-11 rounded-2xl object-cover" /> : <LogoMark className="h-11 w-11" />}
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-[#73867e]">Admin workspace</p>
              <h1 className="mt-1 text-lg font-semibold tracking-[-0.025em] text-[#17342c]">{settings.companyName} <span className="font-normal text-[#8c9d97]">/ Onboarding</span></h1>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-2xl bg-[#f0f4f0] px-4 py-2.5">
            <span className="h-2 w-2 rounded-full bg-[#3b865f] shadow-[0_0_0_4px_rgba(59,134,95,0.1)]" />
            <span className="text-xs font-semibold text-[#526a60]">Configuration is live</span>
          </div>
        </header>

        <nav className="mt-5 flex gap-1.5 overflow-x-auto rounded-2xl border border-[#213b34]/[0.06] bg-white p-1.5 shadow-[0_8px_24px_rgba(31,52,46,0.03)]">
          {navItems.map(item => {
            const Icon = item.icon;
            const selected = item.id === activeView;
            return <button key={item.id} onClick={() => setActiveView(item.id)} className={`flex min-w-fit items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${selected ? "bg-[#173d34] text-white shadow-[0_7px_14px_rgba(21,58,50,0.16)]" : "text-[#60766e] hover:bg-[#f1f5f2] hover:text-[#173d34]"}`}><Icon className="h-4 w-4" />{item.label}</button>;
          })}
        </nav>

        {activeView === "overview" && (
          <section className="mt-7">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div><p className="text-[11px] font-bold uppercase tracking-[0.17em] text-[#768a81]">At a glance</p><h2 className="mt-1 font-display text-4xl tracking-[-0.04em] text-[#17342c]">Onboarding, thoughtfully managed.</h2></div>
              <Button onClick={() => setActiveView("experience")} className="rounded-xl bg-[#173d34] px-4 shadow-[0_10px_20px_rgba(21,58,50,0.15)] hover:bg-[#285549]">Configure experience <ChevronRight className="ml-1 h-4 w-4" /></Button>
            </div>
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              <MetricCard label="Active new hires" value={employees.length} detail="People currently onboarding" icon={<Users className="h-5 w-5" />} tone="sage" />
              <MetricCard label="Average progress" value={`${averageProgress}%`} detail={`${totalTasks} configured tasks in the plan`} icon={<ClipboardList className="h-5 w-5" />} tone="cream" />
              <MetricCard label="Completion status" value={`${completedEmployees}/${employees.length}`} detail="New hires who finished their plan" icon={<CheckCircle2 className="h-5 w-5" />} tone="ink" />
            </div>
            <div className="mt-7 grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
              <Card className="overflow-hidden rounded-[22px] border-[#213b34]/[0.07] bg-white shadow-[0_10px_30px_rgba(31,52,46,0.035)]"><CardContent className="p-0"><div className="flex items-center justify-between border-b border-[#213b34]/[0.06] px-6 py-5"><div><h3 className="font-semibold tracking-[-0.02em]">New-hire progress</h3><p className="mt-1 text-xs text-[#789087]">A current view of each onboarding journey.</p></div><Button variant="ghost" onClick={() => setActiveView("people")} className="rounded-xl text-[#26664b] hover:bg-[#edf5ef] hover:text-[#1c593f]">View all</Button></div><EmployeeTable employees={employees.slice(0, 5)} /></CardContent></Card>
              <Card className="rounded-[22px] border-[#213b34]/[0.07] bg-[#e8f0e9] shadow-[0_10px_30px_rgba(31,52,46,0.035)]"><CardContent className="p-6"><p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#6e857a]">Current experience</p><h3 className="mt-2 font-display text-3xl tracking-[-0.035em] text-[#173c34]">A {settings.durationDays}-day journey.</h3><p className="mt-3 max-w-md text-sm leading-6 text-[#526a60]">{sections.length} live sections guide each new hire from welcome through their essential first milestones.</p><div className="mt-6 space-y-3">{sections.map((section, index) => <div key={section.id} className="flex items-center gap-3 rounded-xl bg-white/75 px-3 py-2.5"><span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#dce9df] text-[11px] font-bold text-[#326a51]">{String(index + 1).padStart(2, "0")}</span><span className="min-w-0 flex-1 truncate text-sm font-medium text-[#28463c]">{section.title}</span><span className="text-xs text-[#789087]">{section.tasks.length} tasks</span></div>)}</div></CardContent></Card>
            </div>
          </section>
        )}

        {activeView === "people" && <section className="mt-7"><div><p className="text-[11px] font-bold uppercase tracking-[0.17em] text-[#768a81]">New hire management</p><h2 className="mt-1 font-display text-4xl tracking-[-0.04em] text-[#17342c]">Every journey in view.</h2><p className="mt-2 text-sm text-[#70837b]">Track start dates, completion status, and progress across your onboarding cohort.</p></div><Card className="mt-6 overflow-hidden rounded-[22px] border-[#213b34]/[0.07] bg-white shadow-[0_10px_30px_rgba(31,52,46,0.035)]"><EmployeeTable employees={employees} /></Card></section>}

        {activeView === "experience" && (
          <section className="mt-7">
            <div><p className="text-[11px] font-bold uppercase tracking-[0.17em] text-[#768a81]">Experience design</p><h2 className="mt-1 font-display text-4xl tracking-[-0.04em] text-[#17342c]">Make it unmistakably yours.</h2><p className="mt-2 text-sm text-[#70837b]">Changes here shape the employee onboarding portal immediately.</p></div>
            <div className="mt-6 grid gap-5 xl:grid-cols-[0.87fr_1.13fr]">
              <Card className="h-fit rounded-[22px] border-[#213b34]/[0.07] bg-white shadow-[0_10px_30px_rgba(31,52,46,0.035)]">
                <CardContent className="p-6">
                  <div className="flex items-center gap-2"><Settings2 className="h-4 w-4 text-[#347054]" /><h3 className="font-semibold tracking-[-0.02em]">Brand, timeline, and welcome video</h3></div>
                  <p className="mt-1.5 text-xs leading-5 text-[#789087]">Set the identity, pace, and welcome moment for your onboarding experience.</p>
                  <div className="mt-6 space-y-4">
                    <Field label="Company name"><Input value={companyName} onChange={event => setCompanyName(event.target.value)} className="h-11 rounded-xl border-[#dce5df] bg-[#fbfcfb]" /></Field>
                    <Field label="Welcome message"><Textarea value={welcomeMessage} onChange={event => setWelcomeMessage(event.target.value)} className="min-h-[115px] resize-y rounded-xl border-[#dce5df] bg-[#fbfcfb] leading-6" /></Field>
                    <Field label="Logo URL"><Input value={logoUrl} onChange={event => setLogoUrl(event.target.value)} placeholder="https://..." className="h-11 rounded-xl border-[#dce5df] bg-[#fbfcfb]" /></Field>
                    <div className="rounded-2xl border border-[#dce8df] bg-[#f4f8f4] p-4">
                      <div className="flex items-start gap-2"><PlayCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#347054]" /><div><p className="text-sm font-semibold text-[#315447]">Welcome video</p><p className="mt-0.5 text-xs leading-5 text-[#748a80]">Use a public YouTube or Vimeo link, or a direct HTTPS .mp4, .webm, .ogg, or .mov URL.</p></div></div>
                      <div className="mt-4 space-y-3"><Field label="Video title"><Input value={welcomeVideoTitle} onChange={event => setWelcomeVideoTitle(event.target.value)} placeholder="A note from the team" className="h-10 rounded-xl border-[#d4e1d7] bg-white" /></Field><Field label="Video URL"><Input value={welcomeVideoUrl} onChange={event => setWelcomeVideoUrl(event.target.value)} placeholder="https://..." className="h-10 rounded-xl border-[#d4e1d7] bg-white" /></Field></div>
                    </div>
                    <Field label="Onboarding duration"><Select value={durationDays} onValueChange={setDurationDays}><SelectTrigger className="h-11 rounded-xl border-[#dce5df] bg-[#fbfcfb]"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="30">30 days</SelectItem><SelectItem value="60">60 days</SelectItem><SelectItem value="90">90 days</SelectItem></SelectContent></Select></Field>
                  </div>
                  <Button disabled={saveSettings.isPending} onClick={() => saveSettings.mutate({ companyName, welcomeMessage, logoUrl: logoUrl.trim() || null, welcomeVideoUrl: welcomeVideoUrl.trim() || null, welcomeVideoTitle: welcomeVideoTitle.trim() || null, durationDays: Number(durationDays) })} className="mt-6 w-full rounded-xl bg-[#173d34] hover:bg-[#285549]"><Save className="mr-2 h-4 w-4" />Save experience</Button>
                </CardContent>
              </Card>
              <div><div className="flex flex-col gap-4 rounded-[22px] border border-[#213b34]/[0.07] bg-white p-5 shadow-[0_10px_30px_rgba(31,52,46,0.035)] sm:flex-row sm:items-center sm:justify-between"><div><h3 className="font-semibold tracking-[-0.02em]">Onboarding sections</h3><p className="mt-1 text-xs text-[#789087]">Add, refine, or reorder the employee journey.</p></div><Button onClick={() => setShowNewSection(value => !value)} className="rounded-xl bg-[#e6f1e9] text-[#21583f] hover:bg-[#dbece0]"><Plus className="mr-1.5 h-4 w-4" />Add section</Button></div>
                {showNewSection && <div className="mt-4 rounded-[20px] border border-dashed border-[#87a898] bg-[#f0f6f1] p-5"><p className="text-sm font-semibold text-[#274b3d]">New onboarding section</p><div className="mt-4 grid gap-3 sm:grid-cols-2"><Input value={newSection.title} onChange={event => setNewSection({ ...newSection, title: event.target.value })} placeholder="Section name" className="rounded-xl bg-white" /><Input value={newSection.linkLabel} onChange={event => setNewSection({ ...newSection, linkLabel: event.target.value })} placeholder="Link label (optional)" className="rounded-xl bg-white" /></div><Textarea value={newSection.description} onChange={event => setNewSection({ ...newSection, description: event.target.value })} placeholder="Describe this section" className="mt-3 min-h-[82px] rounded-xl bg-white" /><Input value={newSection.linkUrl} onChange={event => setNewSection({ ...newSection, linkUrl: event.target.value })} placeholder="https://resource.example (optional)" className="mt-3 rounded-xl bg-white" /><div className="mt-3 flex justify-end gap-2"><Button variant="ghost" onClick={() => setShowNewSection(false)} className="rounded-xl">Cancel</Button><Button disabled={!newSection.title.trim() || !newSection.description.trim() || createSection.isPending} onClick={() => createSection.mutate({ title: newSection.title, description: newSection.description, linkLabel: newSection.linkLabel || null, linkUrl: newSection.linkUrl || null })} className="rounded-xl bg-[#173d34] hover:bg-[#285549]">Create section</Button></div></div>}
                <div className="mt-4 space-y-4">{sections.map((section, index) => <SectionConfigurator key={section.id} section={section} first={index === 0} last={index === sections.length - 1} onMove={direction => moveSection(index, direction)} onSave={input => updateSection.mutate({ id: section.id, ...input })} onDelete={() => deleteSection.mutate({ id: section.id })} onCreateTask={input => createTask.mutate({ sectionId: section.id, ...input })} onUpdateTask={(id, input) => updateTask.mutate({ id, ...input })} onDeleteTask={id => deleteTask.mutate({ id })} pending={updateSection.isPending || deleteSection.isPending || createTask.isPending || updateTask.isPending || deleteTask.isPending} />)}</div>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

function MetricCard({ label, value, detail, icon, tone }: { label: string; value: string | number; detail: string; icon: React.ReactNode; tone: "sage" | "cream" | "ink" }) {
  const themes = { sage: "bg-[#deede2] text-[#20563e]", cream: "bg-[#f1ebdd] text-[#715a2f]", ink: "bg-[#193c34] text-white" };
  return <Card className={`rounded-[22px] border-0 shadow-[0_10px_30px_rgba(31,52,46,0.04)] ${themes[tone]}`}><CardContent className="p-5"><div className="flex items-start justify-between"><p className="text-sm font-semibold opacity-80">{label}</p><span className="rounded-xl bg-white/15 p-2">{icon}</span></div><p className="mt-7 font-display text-4xl tracking-[-0.05em]">{value}</p><p className="mt-1.5 text-xs opacity-70">{detail}</p></CardContent></Card>;
}

function EmployeeTable({ employees }: { employees: { id: number; name: string | null; email: string | null; startDate: Date; completedAt: Date | null; progress: number; completedTasks: number }[] }) {
  if (!employees.length) return <div className="px-6 py-14 text-center"><Users className="mx-auto h-7 w-7 text-[#a5b6af]" /><p className="mt-3 text-sm font-semibold text-[#496158]">No new-hire journeys yet</p><p className="mt-1 text-xs text-[#81948c]">New-hire records appear as employees access their onboarding portal.</p></div>;
  return <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left"><thead className="bg-[#fafbf9] text-[10px] font-bold uppercase tracking-[0.13em] text-[#7a8c85]"><tr><th className="px-6 py-3.5">New hire</th><th className="px-5 py-3.5">Start date</th><th className="px-5 py-3.5">Progress</th><th className="px-6 py-3.5 text-right">Status</th></tr></thead><tbody className="divide-y divide-[#213b34]/[0.06]">{employees.map(employee => <tr key={employee.id} className="text-sm"><td className="px-6 py-4"><p className="font-semibold text-[#29483e]">{employee.name || "New hire"}</p><p className="mt-0.5 text-xs text-[#84958e]">{employee.email || "No email"}</p></td><td className="px-5 py-4 text-[#657b72]">{formatDate(employee.startDate)}</td><td className="px-5 py-4"><div className="flex items-center gap-3"><div className="h-1.5 w-24 overflow-hidden rounded-full bg-[#e8efea]"><div className="h-full rounded-full bg-[#41805f]" style={{ width: `${employee.progress}%` }} /></div><span className="text-xs font-semibold text-[#416257]">{employee.progress}%</span></div></td><td className="px-6 py-4 text-right">{employee.completedAt ? <Badge className="rounded-full bg-[#e1f1e6] text-[10px] font-bold tracking-[0.07em] text-[#206349] hover:bg-[#e1f1e6]">COMPLETE</Badge> : <Badge variant="secondary" className="rounded-full bg-[#f1f3f1] text-[10px] font-bold tracking-[0.07em] text-[#63766d]">IN PROGRESS</Badge>}</td></tr>)}</tbody></table></div>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label className="block"><span className="mb-2 block text-xs font-semibold text-[#51685e]">{label}</span>{children}</label>; }

function SectionConfigurator({ section, first, last, onMove, onSave, onDelete, onCreateTask, onUpdateTask, onDeleteTask, pending }: { section: Section; first: boolean; last: boolean; onMove: (direction: -1 | 1) => void; onSave: (input: { title: string; description: string; linkLabel: string | null; linkUrl: string | null }) => void; onDelete: () => void; onCreateTask: (input: { title: string; description: string | null }) => void; onUpdateTask: (id: number, input: { title: string; description: string | null }) => void; onDeleteTask: (id: number) => void; pending: boolean }) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(section.title);
  const [description, setDescription] = useState(section.description);
  const [linkLabel, setLinkLabel] = useState(section.linkLabel || "");
  const [linkUrl, setLinkUrl] = useState(section.linkUrl || "");
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDescription, setTaskDescription] = useState("");
  useEffect(() => { setTitle(section.title); setDescription(section.description); setLinkLabel(section.linkLabel || ""); setLinkUrl(section.linkUrl || ""); }, [section.title, section.description, section.linkLabel, section.linkUrl]);
  return <article className="overflow-hidden rounded-[20px] border border-[#213b34]/[0.07] bg-white shadow-[0_7px_18px_rgba(31,52,46,0.025)]"><div className="flex items-start gap-3 p-5"><GripVertical className="mt-1 h-4 w-4 shrink-0 text-[#b5c3bd]" /><div className="min-w-0 flex-1">{editing ? <div className="space-y-3"><Input value={title} onChange={event => setTitle(event.target.value)} className="h-10 rounded-xl" /><Textarea value={description} onChange={event => setDescription(event.target.value)} className="min-h-[80px] rounded-xl" /><div className="grid gap-3 sm:grid-cols-2"><Input value={linkLabel} onChange={event => setLinkLabel(event.target.value)} placeholder="Link label (optional)" className="h-10 rounded-xl" /><Input value={linkUrl} onChange={event => setLinkUrl(event.target.value)} placeholder="https://... (optional)" className="h-10 rounded-xl" /></div><div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setEditing(false)} className="h-9 rounded-xl">Cancel</Button><Button disabled={!title.trim() || !description.trim() || pending} onClick={() => { onSave({ title, description, linkLabel: linkLabel || null, linkUrl: linkUrl || null }); setEditing(false); toast.success("Section saved."); }} className="h-9 rounded-xl bg-[#173d34] hover:bg-[#285549]"><Save className="mr-1.5 h-3.5 w-3.5" />Save</Button></div></div> : <><div className="flex flex-wrap items-center gap-2"><h4 className="text-[15px] font-semibold tracking-[-0.015em] text-[#29483e]">{section.title}</h4><span className="rounded-full bg-[#eef4ef] px-2 py-0.5 text-[10px] font-bold text-[#668077]">{section.tasks.length} TASKS</span></div><p className="mt-1.5 text-sm leading-6 text-[#71857c]">{section.description}</p>{section.linkUrl && <a href={section.linkUrl} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#2f704f] hover:underline">{section.linkLabel || "Open resource"}<ExternalLink className="h-3 w-3" /></a>}</>}</div><div className="flex shrink-0 items-center gap-1"><Button variant="ghost" size="icon" disabled={first || pending} onClick={() => onMove(-1)} className="h-8 w-8 rounded-lg"><ArrowUp className="h-3.5 w-3.5" /></Button><Button variant="ghost" size="icon" disabled={last || pending} onClick={() => onMove(1)} className="h-8 w-8 rounded-lg"><ArrowDown className="h-3.5 w-3.5" /></Button><Button variant="ghost" size="icon" onClick={() => setEditing(value => !value)} className="h-8 w-8 rounded-lg"><Pencil className="h-3.5 w-3.5" /></Button><Button variant="ghost" size="icon" disabled={pending} onClick={onDelete} className="h-8 w-8 rounded-lg text-[#a25348] hover:bg-[#fff0ed] hover:text-[#933d32]"><Trash2 className="h-3.5 w-3.5" /></Button></div></div><div className="border-t border-[#213b34]/[0.06] bg-[#fbfcfb] px-5 py-3.5"><div className="space-y-2.5">{section.tasks.map(task => <TaskEditor key={task.id} task={task} onSave={input => onUpdateTask(task.id, input)} onDelete={() => onDeleteTask(task.id)} pending={pending} />)}</div><div className="mt-3 rounded-xl border border-dashed border-[#cddbd1] bg-white p-3"><div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]"><Input value={taskTitle} onChange={event => setTaskTitle(event.target.value)} placeholder="Add checklist task" className="h-9 rounded-lg text-xs" /><Input value={taskDescription} onChange={event => setTaskDescription(event.target.value)} placeholder="Details (optional)" className="h-9 rounded-lg text-xs" /><Button disabled={!taskTitle.trim() || pending} onClick={() => { onCreateTask({ title: taskTitle, description: taskDescription || null }); setTaskTitle(""); setTaskDescription(""); }} className="h-9 rounded-lg bg-[#e6f1e9] px-3 text-[#21583f] hover:bg-[#dbece0]"><Plus className="h-3.5 w-3.5" /></Button></div></div></div></article>;
}

function TaskEditor({ task, onSave, onDelete, pending }: { task: { id: number; title: string; description: string | null }; onSave: (input: { title: string; description: string | null }) => void; onDelete: () => void; pending: boolean }) { const [editing, setEditing] = useState(false); const [title, setTitle] = useState(task.title); const [description, setDescription] = useState(task.description || ""); useEffect(() => { setTitle(task.title); setDescription(task.description || ""); }, [task.title, task.description]); if (editing) return <div className="rounded-lg bg-white p-2.5"><div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]"><Input value={title} onChange={event => setTitle(event.target.value)} className="h-8 rounded-lg text-xs" /><Input value={description} onChange={event => setDescription(event.target.value)} className="h-8 rounded-lg text-xs" /><div className="flex gap-1"><Button size="icon" disabled={!title.trim() || pending} onClick={() => { onSave({ title, description: description || null }); setEditing(false); }} className="h-8 w-8 rounded-lg bg-[#173d34] hover:bg-[#285549]"><CheckCircle2 className="h-3.5 w-3.5" /></Button><Button variant="ghost" size="icon" onClick={() => setEditing(false)} className="h-8 w-8 rounded-lg">×</Button></div></div></div>; return <div className="flex items-center gap-2 rounded-lg px-1 py-1"><CheckCircle2 className="h-3.5 w-3.5 text-[#8fa79b]" /><div className="min-w-0 flex-1"><p className="text-xs font-medium text-[#50675d]">{task.title}</p>{task.description && <p className="mt-0.5 truncate text-[11px] text-[#98a9a3]">{task.description}</p>}</div><Button variant="ghost" size="icon" onClick={() => setEditing(true)} className="h-7 w-7 rounded-lg"><Pencil className="h-3 w-3" /></Button><Button variant="ghost" size="icon" disabled={pending} onClick={onDelete} className="h-7 w-7 rounded-lg text-[#b76b60] hover:bg-[#fff0ed]"><Trash2 className="h-3 w-3" /></Button></div>; }

function AdminSkeleton() { return <div className="min-h-screen bg-[#f7f8f6] p-5"><Skeleton className="h-24 rounded-[24px]" /><Skeleton className="mt-5 h-12 rounded-2xl" /><Skeleton className="mt-7 h-10 w-96" /><div className="mt-6 grid gap-4 md:grid-cols-3"><Skeleton className="h-40 rounded-[22px]" /><Skeleton className="h-40 rounded-[22px]" /><Skeleton className="h-40 rounded-[22px]" /></div></div>; }
