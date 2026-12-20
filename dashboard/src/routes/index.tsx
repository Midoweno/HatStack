import { createFileRoute } from "@tanstack/react-router";
import { memo, useDeferredValue, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { Archive, LayoutList, LogOut, Plus, Settings, TreePine, Trophy } from "lucide-react";
import { HATS, type Hat, type Project, type Space, type Task } from "@/lib/dashboard-types";
import { useDashboard } from "@/lib/dashboard-store";
import { useAuth } from "@/lib/use-auth";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import { LoginScreen } from "@/components/auth/LoginScreen";
import { ThemeToggle } from "@/components/ThemeToggle";
import { WeekStrip } from "@/components/WeekStrip";
import {
  HABIT_TAB_ORDER,
  HabitAchievements,
  type HabitTab,
} from "@/components/habits/HabitAchievements";
import { pillColor } from "@/lib/project-colors";
import { useFestive } from "@/lib/use-festive";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { HatColumn } from "@/components/dashboard/HatColumn";
import { PriorityList } from "@/components/dashboard/PriorityList";
import { ProjectDialog } from "@/components/dashboard/ProjectDialog";
import { TaskDialog } from "@/components/dashboard/TaskDialog";
import { ArchiveSheet } from "@/components/dashboard/ArchiveSheet";
import { ProjectTasksDialog } from "@/components/dashboard/ProjectTasksDialog";
import { ChiView, type ChiTab } from "@/components/chi/ChiView";
import { activeGoalsInOrder } from "@/lib/chi-stats";
import { GoalDialog } from "@/components/chi/GoalDialog";

type ViewMode = "hats" | "priority" | "chi";

const VIEWS: { id: ViewMode; label: string }[] = [
  { id: "hats", label: "Hats" },
  { id: "priority", label: "Priority" },
  { id: "chi", label: "CHI" },
];

// Left/Right arrows walk the main tabs in this order and stop at either end.
const ARROW_ORDER: ViewMode[] = ["hats", "priority", "chi"];
// Pressing G on CHI goes "inside" it; the arrows then walk these instead.
// Goals is the normal CHI view; G steps into these.
const CHI_TAB_ORDER: ChiTab[] = ["progress", "months", "achievements"];

// Keeps the old view on screen, untouched, for the moment it takes the tab
// pill to repaint; building a big view (Hats) would otherwise hold the pill up.
const Freeze = memo(
  ({ children }: { frozen: boolean; children: ReactNode }) => children,
  (_, next) => next.frozen,
);

export const Route = createFileRoute("/")({
  component: IndexRoute,
});

function IndexRoute() {
  const { session, loading, event } = useAuth();
  const loadingData = useDashboard((s) => s.loading);
  const loadError = useDashboard((s) => s.loadError);
  const init = useDashboard((s) => s.init);
  const reset = useDashboard((s) => s.reset);

  useEffect(() => {
    if (session?.user.id) {
      init(session.user.id);
    } else if (event === "SIGNED_OUT") {
      // Only wipe loaded state on an explicit sign-out. Supabase's auth
      // listener can momentarily report a null session during token refresh
      // (e.g. after a mobile tab resumes from background) — treating that
      // as a sign-out was clearing projects/tasks from the store until the
      // user manually refreshed the page.
      reset();
    }
  }, [session?.user.id, event, init, reset]);

  // If the first load failed, try again on its own as soon as the connection
  // is back or the tab is revisited, rather than waiting for a manual reload.
  useEffect(() => {
    const userId = session?.user.id;
    if (!loadError || !userId) return;
    const retry = () => init(userId);
    const onVisible = () => {
      if (document.visibilityState === "visible") retry();
    };
    window.addEventListener("online", retry);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("online", retry);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [loadError, session?.user.id, init]);

  if (loading) return null;
  if (!session) return <LoginScreen />;
  if (loadingData) return null;
  if (loadError) {
    return <LoadErrorScreen message={loadError} onRetry={() => init(session.user.id)} />;
  }

  return <Dashboard />;
}

function LoadErrorScreen({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm text-center">
        <h1 className="font-display text-3xl text-ink">Couldn't load your tasks</h1>
        <p className="mt-2 text-sm text-ink-soft">
          Your tasks are safe — we just couldn't reach them. A retry usually fixes it.
        </p>
        <p className="mt-3 break-words text-xs text-ink-faint">{message}</p>
        <Button className="mt-6 w-full" onClick={onRetry}>
          Try again
        </Button>
      </div>
    </div>
  );
}

function Dashboard() {
  const allProjects = useDashboard((s) => s.projects);
  const allTasks = useDashboard((s) => s.tasks);
  // Hats and Priority only ever see Hats data; CHI has its own space.
  const projects = useMemo(() => allProjects.filter((p) => p.space !== "chi"), [allProjects]);
  const tasks = useMemo(() => allTasks.filter((t) => t.space !== "chi"), [allTasks]);
  const moveTaskToHat = useDashboard((s) => s.moveTaskToHat);

  const [projectDialog, setProjectDialog] = useState<{
    open: boolean;
    hat?: Hat;
    project?: Project | null;
  }>({ open: false });
  const [taskDialog, setTaskDialog] = useState<{
    open: boolean;
    hat?: Hat;
    task?: Task | null;
    defaultProjectId?: string;
    space?: Space;
  }>({ open: false });
  const [goalDialog, setGoalDialog] = useState<{
    open: boolean;
    goal?: Project | null;
    passion?: string;
  }>({ open: false });
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [openProject, setOpenProject] = useState<Project | null>(null);
  const [view, setView] = useState<ViewMode>("priority");
  const shownView = useDeferredValue(view);
  const festive = useFestive((s) => s.on);
  const inSeason = useFestive((s) => s.inSeason);
  const toggleFestive = useFestive((s) => s.toggle);
  const [chiTab, setChiTab] = useState<ChiTab>("goals");
  const [habitTab, setHabitTab] = useState<HabitTab>("done");
  // True after pressing G (or the trophy button). On CHI, Left/Right then move
  // through its tabs instead of between Hats / Priority / CHI; on Hats and
  // Priority it shows the Achievements page. G again goes back out.
  const [inside, setInside] = useState(false);
  useEffect(() => {
    setInside(false);
  }, [view]);
  // New CHI tasks go to the current (top) goal unless a goal was chosen.
  const currentGoalId = activeGoalsInOrder(allProjects)[0]?.id;
  const openNewTask = () =>
    setTaskDialog(
      view === "chi"
        ? { open: true, space: "chi", defaultProjectId: currentGoalId }
        : { open: true },
    );
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);

  // "N" opens New Task, "P" a new project (goal on CHI), "G" goes in and out of a section's own tabs, and
  // Left/Right arrows cycle the view tabs — unless
  // the user is typing somewhere (including navigating a date input's
  // segments with the arrow keys) or another dialog is already up.
  useEffect(() => {
    const dialogsOpen =
      projectDialog.open || taskDialog.open || goalDialog.open || archiveOpen || !!openProject;
    if (dialogsOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      // Skip only while typing: a focused checkbox/button input shouldn't
      // swallow the shortcuts.
      const target = e.target as HTMLElement;
      const typing =
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT" ||
        target.isContentEditable ||
        (target.tagName === "INPUT" &&
          !["checkbox", "radio", "button", "submit", "reset", "range", "file"].includes(
            (target as HTMLInputElement).type,
          ));
      if (typing) return;
      if (e.key.toLowerCase() === "n") {
        e.preventDefault();
        openNewTask();
      } else if (e.key.toLowerCase() === "p") {
        e.preventDefault();
        // A CHI project is a goal.
        if (view === "chi") setGoalDialog({ open: true, goal: null });
        else setProjectDialog({ open: true, project: null });
      } else if (e.key.toLowerCase() === "g") {
        e.preventDefault();
        // On CHI, going in lands on Progress and going out returns to Goals
        // (the normal view); on Hats / Priority it opens or closes the
        // Achievements page.
        if (view === "chi") setChiTab(inside ? "goals" : "progress");
        else setHabitTab("done");
        setInside(!inside);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        const step = e.key === "ArrowRight" ? 1 : -1;
        if (inside && view === "chi") {
          const nextTab = CHI_TAB_ORDER[CHI_TAB_ORDER.indexOf(chiTab) + step];
          if (nextTab) setChiTab(nextTab);
        } else if (inside) {
          const nextTab = HABIT_TAB_ORDER[HABIT_TAB_ORDER.indexOf(habitTab) + step];
          if (nextTab) setHabitTab(nextTab);
        } else {
          const next = ARROW_ORDER[ARROW_ORDER.indexOf(view) + step];
          if (next) setView(next);
        }
      }
    };
    // Capture phase, so no component's stopPropagation can swallow a shortcut.
    window.addEventListener("keydown", handler, true);
    return () => window.removeEventListener("keydown", handler, true);
  }, [
    projectDialog.open,
    taskDialog.open,
    goalDialog.open,
    archiveOpen,
    openProject,
    view,
    chiTab,
    habitTab,
    inside,
    currentGoalId,
  ]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
  );

  const onDragStart = (e: DragStartEvent) => {
    setActiveTaskId((e.active.data.current?.taskId as string | undefined) ?? null);
  };

  const onDragEnd = (e: DragEndEvent) => {
    setActiveTaskId(null);
    const taskId = e.active.data.current?.taskId as string | undefined;
    const hat = e.over?.data.current?.hat as Hat | undefined;
    if (taskId && hat) moveTaskToHat(taskId, hat);
  };

  const activeTask = activeTaskId ? tasks.find((t) => t.id === activeTaskId) : null;

  return (
    <div className="min-h-screen">
      <header className="mx-auto max-w-[1600px] px-4 pt-8 pb-5 sm:px-10 sm:pt-10 sm:pb-6">
        <div className="flex flex-col gap-4 sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
          <div className="min-w-0">
            <h1 className="font-display text-4xl text-ink xl:text-5xl">What's on the agenda?</h1>
            <WeekStrip />
          </div>
          <div className="flex shrink-0 items-center gap-2 self-end sm:self-auto">
            <ThemeToggle />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-ink-faint"
                  aria-label="Settings"
                  title="Settings"
                >
                  <Settings className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-52">
                <DropdownMenuItem onSelect={openNewTask}>
                  <Plus className="mr-2 h-4 w-4" />
                  New task
                  <DropdownMenuShortcut>N</DropdownMenuShortcut>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => {
                    if (view === "chi") setChiTab(inside ? "goals" : "progress");
                    else setHabitTab("done");
                    setInside(!inside);
                  }}
                >
                  {view === "chi" ? (
                    <LayoutList className="mr-2 h-4 w-4" />
                  ) : (
                    <Trophy className="mr-2 h-4 w-4" />
                  )}
                  {view === "chi"
                    ? inside
                      ? "Hide CHI sections"
                      : "Show CHI sections"
                    : inside
                      ? "Back to tasks"
                      : "Achievements"}
                  <DropdownMenuShortcut>G</DropdownMenuShortcut>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setArchiveOpen(true)}>
                  <Archive className="mr-2 h-4 w-4" />
                  Archive
                </DropdownMenuItem>
                {inSeason && (
                  <DropdownMenuItem onSelect={toggleFestive}>
                    <TreePine className="mr-2 h-4 w-4" />
                    {festive ? "Turn off Christmas theme" : "Turn on Christmas theme"}
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => supabase.auth.signOut()}>
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
        <div className="mt-4 flex justify-center">
          <div className="inline-flex rounded-full border border-hairline bg-surface p-0.5">
            {VIEWS.map((v) => (
              <button
                key={v.id}
                onClick={() => setView(v.id)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-medium",
                  view === v.id
                    ? v.id === "chi"
                      ? "bg-chi text-white"
                      : "bg-ink text-background"
                    : "text-ink-faint hover:text-ink-soft",
                )}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] px-3 pb-16 sm:px-10">
        <Freeze frozen={view !== shownView}>
          {inside && shownView !== "chi" ? (
            <HabitAchievements
              tasks={tasks}
              projects={projects}
              tab={habitTab}
              onTabChange={setHabitTab}
            />
          ) : shownView === "hats" ? (
            <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd}>
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                {HATS.map((h) => (
                  <HatColumn
                    key={h.id}
                    hat={h.id}
                    label={h.label}
                    projects={projects}
                    tasks={tasks}
                    onAddProject={() => setProjectDialog({ open: true, hat: h.id, project: null })}
                    onAddTask={() => setTaskDialog({ open: true, hat: h.id, task: null })}
                    onEditProject={(p) => setProjectDialog({ open: true, hat: p.hat, project: p })}
                    onEditTask={(t) => setTaskDialog({ open: true, hat: t.hat, task: t })}
                    onOpenProject={(p) => setOpenProject(p)}
                  />
                ))}
              </div>
              <DragOverlay>
                {activeTask && (
                  <div
                    className={cn(
                      "flex items-center rounded-[10px] px-3 py-1.5 shadow-lg",
                      pillColor(allProjects.find((p) => p.id === activeTask.projectId)),
                    )}
                  >
                    <p className="text-sm leading-snug">{activeTask.name}</p>
                  </div>
                )}
              </DragOverlay>
            </DndContext>
          ) : shownView === "chi" ? (
            <ChiView
              tasks={allTasks}
              projects={allProjects}
              tab={chiTab}
              onTabChange={setChiTab}
              showTabs={inside}
              onNewTask={(goalId) =>
                setTaskDialog({
                  open: true,
                  space: "chi",
                  task: null,
                  defaultProjectId: goalId ?? undefined,
                })
              }
              onEditTask={(t) => setTaskDialog({ open: true, space: "chi", task: t })}
              onNewGoal={(passion) => setGoalDialog({ open: true, goal: null, passion })}
              onEditGoal={(g) => setGoalDialog({ open: true, goal: g })}
            />
          ) : (
            <PriorityList
              tasks={tasks}
              projects={projects}
              onEditTask={(t) => setTaskDialog({ open: true, hat: t.hat, task: t })}
            />
          )}
        </Freeze>
      </main>

      <ProjectDialog
        open={projectDialog.open}
        onOpenChange={(v) =>
          setProjectDialog((s) => ({ ...s, open: v, project: v ? s.project : null }))
        }
        defaultHat={projectDialog.hat}
        project={projectDialog.project}
      />
      <TaskDialog
        open={taskDialog.open}
        onOpenChange={(v) => setTaskDialog((s) => ({ ...s, open: v, task: v ? s.task : null }))}
        defaultHat={taskDialog.hat}
        defaultProjectId={taskDialog.defaultProjectId}
        task={taskDialog.task}
        space={taskDialog.space}
      />
      <GoalDialog
        open={goalDialog.open}
        onOpenChange={(v) => setGoalDialog((s) => ({ ...s, open: v, goal: v ? s.goal : null }))}
        goal={goalDialog.goal}
        defaultPassion={goalDialog.passion}
      />
      <ArchiveSheet
        open={archiveOpen}
        onOpenChange={setArchiveOpen}
        space={view === "chi" ? "chi" : "hats"}
      />
      <ProjectTasksDialog
        project={openProject}
        onOpenChange={(v) => !v && setOpenProject(null)}
        tasks={tasks}
        onEditTask={(t) => {
          setOpenProject(null);
          setTaskDialog({ open: true, hat: t.hat, task: t });
        }}
        onAddTask={(p) => {
          setOpenProject(null);
          setTaskDialog({ open: true, hat: p.hat, task: null, defaultProjectId: p.id });
        }}
      />
    </div>
  );
}
