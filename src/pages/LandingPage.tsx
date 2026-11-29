import { Link } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  BellRing,
  BookOpen,
  Building2,
  CheckCircle2,
  Crown,
  FileEdit,
  FolderGit2,
  GitPullRequestArrow,
  GraduationCap,
  KeyRound,
  Lock,
  Moon,
  Network,
  RotateCcw,
  ScrollText,
  SearchCheck,
  Send,
  Shield,
  Sun,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import {
  ArchitectureOverviewIllustration,
  HeroWorkspaceIllustration,
} from "@/components/illustrations/CapresIllustrations";

const ARCHITECTURE_CALLOUTS = [
  {
    title: "Multi-Tenant Isolation",
    detail: "Institution & department boundaries enforced on every query.",
    icon: Building2,
  },
  {
    title: "Granular RBAC",
    detail: "5 system roles paired with READ_ONLY, READ_WRITE, and REVIEW.",
    icon: KeyRound,
  },
  {
    title: "Structured Workspaces",
    detail: "Hierarchical folders, metadata records, and review locks.",
    icon: FolderGit2,
  },
  {
    title: "5-Stage Lifecycle",
    detail: "Guarded state transitions with concurrency protection.",
    icon: GitPullRequestArrow,
  },
  {
    title: "Scoped Notifications",
    detail: "Targeted PLATFORM, INSTITUTION, and DEPARTMENT alerts.",
    icon: BellRing,
  },
  {
    title: "Audit Trail",
    detail: "Immutable CREATE, UPDATE, DELETE, LOGIN, and FAILURE logs.",
    icon: ScrollText,
  },
];

const CAPABILITY_PILLARS = [
  { label: "Tenant Isolation", icon: Building2 },
  { label: "Role Governance", icon: Shield },
  { label: "Folder Hierarchies", icon: FolderGit2 },
  { label: "Review Locks", icon: Lock },
  { label: "State Transitions", icon: GitPullRequestArrow },
  { label: "Audit Traceability", icon: ScrollText },
];

const ROLE_ITEMS = [
  {
    role: "SUPER_ADMIN",
    title: "Super Admin",
    scope: "Platform",
    description:
      "Verifies onboarding institutions, provisions root admins, and inspects platform-wide audit logs.",
    icon: Crown,
  },
  {
    role: "INSTITUTION_ADMIN",
    title: "Institution Admin",
    scope: "Institution",
    description:
      "Configures departments, academic batches, institutional users, and tenant announcements.",
    icon: Shield,
  },
  {
    role: "DEPARTMENT_ADMIN",
    title: "Department Admin",
    scope: "Department",
    description:
      "Governs departmental repositories, assigns explicit permissions, and monitors project progress.",
    icon: Network,
  },
  {
    role: "FACULTY",
    title: "Faculty",
    scope: "Repositories & Reviews",
    description:
      "Reviews locked student submissions, requests revisions, and records rubric evaluations.",
    icon: GraduationCap,
  },
  {
    role: "STUDENT",
    title: "Student",
    scope: "Project Workspaces",
    description:
      "Builds structured project folders, registers deliverable metadata, and submits for review.",
    icon: BookOpen,
  },
];

const LIFECYCLE_STEPS = [
  {
    num: "01",
    key: "DRAFT",
    title: "Draft",
    detail: "Organize project folders and register deliverable metadata.",
    icon: FileEdit,
  },
  {
    num: "02",
    key: "SUBMITTED",
    title: "Submitted",
    detail: "Snapshot submitted with concurrency guard and reviewer alert.",
    icon: Send,
  },
  {
    num: "03",
    key: "UNDER_REVIEW",
    title: "Under Review",
    detail: "Workspace enters review lock while faculty inspect artifacts.",
    icon: SearchCheck,
  },
  {
    num: "04",
    key: "RETURNED",
    title: "Returned",
    detail: "Returned with structured feedback for student revision.",
    icon: RotateCcw,
  },
  {
    num: "05",
    key: "EVALUATED",
    title: "Evaluated",
    detail: "Final score and verdict recorded in the audit trail.",
    icon: CheckCircle2,
  },
];

export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] selection:bg-[var(--accent-soft)] selection:text-[var(--accent-primary)]">
      {/* Minimal Editorial Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5 group">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-sm font-extrabold tracking-tighter text-[var(--text-primary)]">
              CP<span className="text-[var(--accent-primary)]">.</span>
            </span>
            <span className="text-base font-bold tracking-tight text-[var(--text-primary)]">
              CAPRES
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--text-secondary)]">
            <a
              href="#overview"
              className="border-b-2 border-[var(--accent-primary)] pb-0.5 text-[var(--text-primary)]"
            >
              Overview
            </a>
            <a
              href="#capabilities"
              className="hover:text-[var(--text-primary)] pb-0.5 border-b-2 border-transparent hover:border-[var(--border-subtle)]"
            >
              Capabilities
            </a>
            <a
              href="#modules"
              className="hover:text-[var(--text-primary)] pb-0.5 border-b-2 border-transparent hover:border-[var(--border-subtle)]"
            >
              Modules
            </a>
            <a
              href="#roles"
              className="hover:text-[var(--text-primary)] pb-0.5 border-b-2 border-transparent hover:border-[var(--border-subtle)]"
            >
              Roles
            </a>
            <a
              href="#lifecycle"
              className="hover:text-[var(--text-primary)] pb-0.5 border-b-2 border-transparent hover:border-[var(--border-subtle)]"
            >
              Lifecycle
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              {theme === "light" ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4" />
              )}
            </button>

            <Link
              to={isAuthenticated ? "/dashboard" : "/login"}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--text-primary)] px-4 py-2 text-xs sm:text-sm font-semibold text-[var(--bg-canvas)] hover:opacity-90"
            >
              <span>{isAuthenticated ? "Dashboard" : "Sign In"}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Asymmetric 2-Column Hero Section */}
      <section className="border-b border-[var(--border-subtle)]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6 animate-fade-in-up">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent-primary)]">
                Centralized Repository &amp; Execution System
              </p>

              <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-5xl sm:leading-[1.1]">
                Institutional academic repositories,{" "}
                <span className="text-[var(--accent-primary)]">
                  structured for real evaluation.
                </span>
              </h1>

              <p className="mt-5 text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg max-w-xl">
                CAPRES unifies multi-tenant institution and department isolation
                with role-based repository permissions. Students organize
                deliverables in structured workspaces while faculty execute
                controlled 5-stage reviews.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  to={isAuthenticated ? "/dashboard" : "/login"}
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-primary)] px-6 py-3 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] hover:-translate-y-0.5"
                >
                  Launch Platform
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/register-institution"
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-3 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] hover:-translate-y-0.5"
                >
                  <Building2 className="h-4 w-4 text-[var(--accent-primary)]" />
                  Register Institution
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 animate-fade-in-up">
              <HeroWorkspaceIllustration className="w-full max-w-lg mx-auto h-auto text-[var(--text-primary)]" />
            </div>
          </div>
        </div>
      </section>

      {/* About the System Split Section */}
      <section id="overview" className="border-b border-[var(--border-subtle)]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <ArchitectureOverviewIllustration className="w-full max-w-md mx-auto h-auto text-[var(--text-primary)]" />
            </div>

            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent-primary)]">
                About the System
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                Replacing fragmented drives with deterministic academic governance
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
                Instead of scattering capstone deliverables across ad-hoc folders
                and spreadsheets, CAPRES enforces tenant boundaries, explicit
                repository permissions, and immutable audit logs from onboarding
                to final grading.
              </p>

              <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {ARCHITECTURE_CALLOUTS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 hover:-translate-y-0.5 transition-all"
                    >
                      <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                        <Icon className="h-4 w-4" />
                      </div>
                      <h3 className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {item.detail}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities Strip */}
      <section
        id="capabilities"
        className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]"
      >
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between mb-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent-primary)]">
                Core Capabilities
              </p>
              <h2 className="mt-1 text-xl font-bold text-[var(--text-primary)]">
                Six foundational pillars of the platform
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {CAPABILITY_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.label}
                  className="flex flex-col items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-6 text-center hover:border-[var(--accent-primary)]/40 transition-all"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--accent-primary)]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="mt-3 text-xs font-semibold text-[var(--text-primary)]">
                    {pillar.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured System Workspaces Showcase (3-Card Bento Grid) */}
      <section id="modules" className="border-b border-[var(--border-subtle)]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent-primary)]">
              System Workspaces
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              Purpose-built modules for every academic layer
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Card 1: Institutional Hierarchy */}
            <div className="flex flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden hover:-translate-y-0.5 transition-all">
              <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-5">
                <div className="flex items-center justify-between text-xs font-mono text-[var(--text-secondary)]">
                  <span>01 / TENANT_TREE</span>
                  <Building2 className="h-4 w-4 text-[var(--accent-primary)]" />
                </div>
                <div className="mt-4 space-y-2 text-xs">
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-semibold text-[var(--text-primary)]">
                    SUPER_ADMIN → Platform Verification
                  </div>
                  <div className="ml-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-[var(--text-secondary)]">
                    INSTITUTION_ADMIN → Departments &amp; Batches
                  </div>
                  <div className="ml-8 rounded-lg border border-[var(--accent-primary)]/30 bg-[var(--accent-soft)] px-3 py-2 font-medium text-[var(--accent-primary)]">
                    DEPARTMENT_ADMIN → Users &amp; Repositories
                  </div>
                </div>
              </div>
              <div className="p-6">
                <h3 className="text-base font-bold text-[var(--text-primary)]">
                  Institutional Hierarchy
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                  Clean top-down provisioning from Super Admin institution
                  verification to Institution Admin department, batch, and user
                  management.
                </p>
              </div>
            </div>

            {/* Card 2: Repository & Permission Matrix */}
            <div className="flex flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden hover:-translate-y-0.5 transition-all">
              <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-5">
                <div className="flex items-center justify-between text-xs font-mono text-[var(--text-secondary)]">
                  <span>02 / ACCESS_MATRIX</span>
                  <KeyRound className="h-4 w-4 text-[var(--accent-primary)]" />
                </div>
                <div className="mt-4 space-y-2 text-xs font-mono">
                  <div className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
                    <span className="text-[var(--text-primary)]">/docs/proposal.pdf</span>
                    <span className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-[var(--text-secondary)]">
                      READ_ONLY
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
                    <span className="text-[var(--text-primary)]">/src/deliverables</span>
                    <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 text-[var(--accent-primary)]">
                      READ_WRITE
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
                    <span className="text-[var(--text-primary)]">faculty-reviewer</span>
                    <span className="rounded bg-emerald-500/10 px-2 py-0.5 text-emerald-700 dark:text-emerald-400">
                      REVIEW
                    </span>
                  </div>
                </div>
              </div>
              <div className="p-6">
                <h3 className="text-base font-bold text-[var(--text-primary)]">
                  Repository &amp; Permission Matrix
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                  Polymorphic folders and file metadata records governed by
                  explicit <span className="font-mono text-xs">READ_ONLY</span>,{" "}
                  <span className="font-mono text-xs">READ_WRITE</span>, and{" "}
                  <span className="font-mono text-xs">REVIEW</span> grants.
                </p>
              </div>
            </div>

            {/* Card 3: Faculty Review & Evaluation */}
            <div className="flex flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden hover:-translate-y-0.5 transition-all">
              <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-5">
                <div className="flex items-center justify-between text-xs font-mono text-[var(--text-secondary)]">
                  <span>03 / EVALUATION_GATE</span>
                  <CheckCircle2 className="h-4 w-4 text-[var(--accent-primary)]" />
                </div>
                <div className="mt-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                      <Lock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                      Workspace Locked
                    </span>
                    <span className="font-mono text-[11px] text-amber-700 dark:text-amber-400">
                      UNDER_REVIEW
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
                    <span className="text-[var(--text-secondary)]">Rubric Score</span>
                    <span className="font-mono font-bold text-[var(--accent-primary)]">
                      94 / 100
                    </span>
                  </div>
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-center font-semibold text-emerald-700 dark:text-emerald-400">
                    Transition: EVALUATE → EVALUATED
                  </div>
                </div>
              </div>
              <div className="p-6">
                <h3 className="text-base font-bold text-[var(--text-primary)]">
                  Faculty Review &amp; Evaluation
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                  Submissions lock project contents during active review, record
                  faculty scores, and finalize through explicit{" "}
                  <span className="font-mono text-xs">EVALUATE</span>{" "}
                  transitions.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Role Hierarchy Strip */}
      <section
        id="roles"
        className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]"
      >
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent-primary)]">
              Role Hierarchy
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              Five clearly scoped academic roles
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {ROLE_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.role}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                        {item.scope}
                      </span>
                    </div>
                    <h3 className="mt-4 text-sm font-bold text-[var(--text-primary)]">
                      {item.title}
                    </h3>
                    <p className="mt-0.5 text-[11px] font-mono text-[var(--accent-primary)]">
                      {item.role}
                    </p>
                    <p className="mt-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Numbered 5-Stage Submission Process */}
      <section id="lifecycle" className="border-b border-[var(--border-subtle)]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent-primary)]">
              Submission Process
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              Five deterministic stages from draft to evaluation
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-5">
            {LIFECYCLE_STEPS.map((step, index) => {
              const Icon = step.icon;
              return (
                <div key={step.key} className="relative flex flex-col">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--accent-primary)]">
                      <Icon className="h-5 w-5" />
                    </div>
                    {index < LIFECYCLE_STEPS.length - 1 && (
                      <div className="hidden lg:block h-px flex-1 bg-[var(--border-subtle)]" />
                    )}
                  </div>

                  <p className="mt-4 font-mono text-xs font-semibold text-[var(--accent-primary)]">
                    {step.num} {step.key}
                  </p>
                  <h3 className="mt-1 text-base font-bold text-[var(--text-primary)]">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {step.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Clean Editorial Footer */}
      <footer className="bg-[var(--bg-surface)]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-10 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <p className="text-base font-bold text-[var(--text-primary)]">
              Built for structured academic execution.
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              CAPRES — Centralized Academic Project &amp; Repository Execution
              System
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-medium">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-emerald-700 dark:text-emerald-400">
              <Activity className="h-3.5 w-3.5" />
              Operational
            </span>
            <Link
              to="/login"
              className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Sign In
            </Link>
            <Link
              to="/register-institution"
              className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Register Institution
            </Link>
            <Link
              to="/dashboard"
              className="text-[var(--accent-primary)] hover:underline"
            >
              Dashboard
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {theme === "light" ? (
                <>
                  <Moon className="h-3.5 w-3.5" />
                  Dark
                </>
              ) : (
                <>
                  <Sun className="h-3.5 w-3.5" />
                  Light
                </>
              )}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
