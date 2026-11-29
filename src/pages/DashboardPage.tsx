import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Bell,
  BookOpen,
  Building2,
  ClipboardList,
  FolderGit2,
  Layers,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import type { UserRole } from "@/types/api";

interface QuickAction {
  title: string;
  description: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ROLE_ACTIONS: Record<UserRole, QuickAction[]> = {
  SUPER_ADMIN: [
    {
      title: "Institution Verifications",
      description:
        "Review pending institution onboarding requests and provision initial admins.",
      to: "/admin/verifications",
      icon: ShieldCheck,
    },
    {
      title: "Platform Audit Logs",
      description:
        "Inspect security events, login activity, and administrative changes.",
      to: "/admin/audit-logs",
      icon: ClipboardList,
    },
    {
      title: "Notifications Center",
      description:
        "Publish platform-wide announcements and review your feed.",
      to: "/notifications",
      icon: Bell,
    },
  ],
  INSTITUTION_ADMIN: [
    {
      title: "Manage Departments",
      description:
        "Create academic departments, toggle status, and assign department admins.",
      to: "/admin/departments",
      icon: Building2,
    },
    {
      title: "Manage Batches",
      description: "Configure academic cohorts and batch timelines.",
      to: "/admin/batches",
      icon: Layers,
    },
    {
      title: "Manage Users",
      description:
        "Onboard Department Admins, Faculty, and Students within your institution.",
      to: "/admin/users",
      icon: Users,
    },
    {
      title: "Institution Audit Logs",
      description: "Inspect security and administrative events for your tenant.",
      to: "/admin/audit-logs",
      icon: ClipboardList,
    },
  ],
  DEPARTMENT_ADMIN: [
    {
      title: "Repositories",
      description:
        "Create and manage departmental repositories and access permissions.",
      to: "/repositories",
      icon: FolderGit2,
    },
    {
      title: "Projects",
      description: "Monitor active academic projects and folder structures.",
      to: "/projects",
      icon: BookOpen,
    },
    {
      title: "Notifications",
      description:
        "Publish department-scoped announcements and track workflow alerts.",
      to: "/notifications",
      icon: Bell,
    },
  ],
  FACULTY: [
    {
      title: "Repositories",
      description:
        "Browse assigned repositories and review student project workspaces.",
      to: "/repositories",
      icon: FolderGit2,
    },
    {
      title: "Projects & Evaluations",
      description:
        "Review student submissions, provide feedback, and evaluate deliverables.",
      to: "/projects",
      icon: BookOpen,
    },
    {
      title: "Notifications",
      description:
        "Check submission alerts and institutional announcements.",
      to: "/notifications",
      icon: Bell,
    },
  ],
  STUDENT: [
    {
      title: "My Projects",
      description:
        "Organize folders, register file metadata, and submit work for review.",
      to: "/projects",
      icon: BookOpen,
    },
    {
      title: "Notifications",
      description:
        "Track review updates, returned drafts, and evaluation results.",
      to: "/notifications",
      icon: Bell,
    },
  ],
};

const SHOWCASE_STEPS = [
  "1. Super Admin approves Institution & provisions Institution Admin",
  "2. Institution Admin creates Department, Batch & Users",
  "3. Department Admin creates Repository & grants REVIEW permission",
  "4. Student opens Project, adds File metadata & Submits",
  "5. Faculty begins Review, records Score & Finalizes Evaluation",
  "6. Verify Notification alerts & tenant-isolated Audit Logs",
];

export function DashboardPage() {
  const { user } = useAuth();
  const [showGuide, setShowGuide] = useState(true);

  if (!user) return null;

  const actions = ROLE_ACTIONS[user.role] || [];

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Welcome Header */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent-primary)]">
              Active Workspace
            </p>
            <h1 className="mt-1 text-2xl font-bold text-[var(--text-primary)]">
              Welcome back, {user.name}
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Signed in as{" "}
              <span className="font-medium text-[var(--text-primary)]">
                {user.email}
              </span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <UserCheck className="h-3.5 w-3.5" />
              {user.accountStatus}
            </span>
            <span className="inline-flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)]">
              Role: {user.role}
            </span>
          </div>
        </div>
      </div>

      {/* Dismissible Showcase Workflow Guide */}
      {showGuide && (
        <div className="rounded-2xl border border-[var(--accent-primary)]/30 bg-[var(--accent-soft)] p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[var(--accent-primary)] shrink-0" />
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                CAPRES V1 Showcase Workflow Guide
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="rounded-lg p-1 text-[var(--accent-primary)] hover:bg-[var(--bg-surface)] cursor-pointer"
              aria-label="Dismiss guide"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {SHOWCASE_STEPS.map((step) => (
              <div
                key={step}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)]"
              >
                {step}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-secondary)] mb-3">
          Quick Actions
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {actions.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.to}
                to={action.to}
                className="group flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 hover:border-[var(--accent-primary)]/50 hover:-translate-y-0.5 transition-all"
              >
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)] group-hover:bg-[var(--accent-primary)] group-hover:text-white transition-all">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-[var(--text-primary)]">
                    {action.title}
                  </h3>
                  <p className="mt-1 text-sm text-[var(--text-secondary)] leading-relaxed">
                    {action.description}
                  </p>
                </div>
                <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] group-hover:gap-2 transition-all">
                  Open section
                  <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
