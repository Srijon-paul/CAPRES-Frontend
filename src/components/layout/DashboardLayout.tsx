import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useNavigate, Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  Briefcase,
  Building,
  CalendarRange,
  Check,
  FileClock,
  FolderGit2,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { apiClient } from "@/lib/apiClient";
import { resolveSpaRouteFromResourceLink } from "@/pages/notifications/NotificationsPage";
import type { NotificationFeedData, UserRole } from "@/types/api";

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  {
    label: "Overview",
    to: "/dashboard",
    icon: LayoutDashboard,
    roles: [
      "SUPER_ADMIN",
      "INSTITUTION_ADMIN",
      "DEPARTMENT_ADMIN",
      "FACULTY",
      "STUDENT",
    ],
  },
  {
    label: "Verifications",
    to: "/admin/verifications",
    icon: ShieldCheck,
    roles: ["SUPER_ADMIN"],
  },
  {
    label: "Departments",
    to: "/admin/departments",
    icon: Building,
    roles: ["INSTITUTION_ADMIN"],
  },
  {
    label: "Batches",
    to: "/admin/batches",
    icon: CalendarRange,
    roles: ["INSTITUTION_ADMIN"],
  },
  {
    label: "Users",
    to: "/admin/users",
    icon: Users,
    roles: ["INSTITUTION_ADMIN"],
  },
  {
    label: "Repositories",
    to: "/repositories",
    icon: FolderGit2,
    roles: ["DEPARTMENT_ADMIN", "FACULTY"],
  },
  {
    label: "Projects",
    to: "/projects",
    icon: Briefcase,
    roles: ["DEPARTMENT_ADMIN", "FACULTY", "STUDENT"],
  },
  {
    label: "Notifications",
    to: "/notifications",
    icon: Bell,
    roles: [
      "SUPER_ADMIN",
      "INSTITUTION_ADMIN",
      "DEPARTMENT_ADMIN",
      "FACULTY",
      "STUDENT",
    ],
  },
  {
    label: "Audit Logs",
    to: "/admin/audit-logs",
    icon: FileClock,
    roles: ["SUPER_ADMIN", "INSTITUTION_ADMIN"],
  },
];

const ROLE_LABELS: Record<UserRole, string> = {
  SUPER_ADMIN: "Super Admin",
  INSTITUTION_ADMIN: "Institution Admin",
  DEPARTMENT_ADMIN: "Department Admin",
  FACULTY: "Faculty",
  STUDENT: "Student",
};

const ROLE_BADGE_STYLES: Record<UserRole, string> = {
  SUPER_ADMIN:
    "border-purple-500/30 bg-purple-500/10 text-purple-700 dark:text-purple-300",
  INSTITUTION_ADMIN:
    "border-orange-500/30 bg-orange-500/10 text-orange-700 dark:text-orange-300",
  DEPARTMENT_ADMIN:
    "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  FACULTY:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  STUDENT:
    "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
};

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setBellOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const { data: notificationFeed } = useQuery({
    queryKey: ["notifications", "badge"],
    queryFn: () =>
      apiClient.get<NotificationFeedData>("/notifications?limit=20"),
    enabled: Boolean(user),
    refetchInterval: 30_000,
  });

  const markReadMutation = useMutation({
    mutationFn: (notificationId: string) =>
      apiClient.patch(`/notifications/${notificationId}/read`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const notifications = notificationFeed?.notifications ?? [];
  const unreadCount = notifications.filter(
    (item) => item.readAt === null
  ).length;
  const recentNotifications = notifications.slice(0, 5);

  const visibleNavItems = NAV_ITEMS.filter(
    (item) => user && item.roles.includes(user.role)
  );

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
      {visibleNavItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                isActive
                  ? "bg-[var(--accent-soft)] text-[var(--accent-primary)] border-l-2 border-[var(--accent-primary)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        );
      })}

      <div className="pt-3 mt-3 border-t border-[var(--border-subtle)]">
        <Link
          to="/"
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] transition-all"
        >
          <Home className="h-4 w-4 shrink-0" />
          <span>Home</span>
        </Link>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <Link
          to="/"
          className="flex h-16 items-center gap-2.5 border-b border-[var(--border-subtle)] px-5 hover:bg-[var(--bg-subtle)] transition-colors"
        >
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-sm font-extrabold tracking-tighter text-[var(--text-primary)]">
            CP<span className="text-[var(--accent-primary)]">.</span>
          </span>
          <div>
            <span className="text-base font-bold tracking-tight text-[var(--text-primary)]">
              CAPRES
            </span>
            <p className="text-[11px] leading-none text-[var(--text-secondary)]">
              Academic Execution
            </p>
          </div>
        </Link>
        {renderNavLinks()}
        {user && (
          <div className="border-t border-[var(--border-subtle)] p-4 text-xs text-[var(--text-secondary)]">
            <p className="font-medium text-[var(--text-primary)] truncate">
              {user.email}
            </p>
            <p className="mt-0.5 truncate font-mono text-[11px]">
              {user.institutionId
                ? `Inst: ${user.institutionId.slice(0, 8)}...`
                : "Platform Scope"}
            </p>
          </div>
        )}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-50 flex w-64 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-[var(--border-subtle)] px-5">
              <Link
                to="/"
                onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-2.5"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-xs font-extrabold tracking-tighter text-[var(--text-primary)]">
                  CP<span className="text-[var(--accent-primary)]">.</span>
                </span>
                <span className="text-base font-bold text-[var(--text-primary)]">
                  CAPRES
                </span>
              </Link>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavLinks(() => setSidebarOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 backdrop-blur-md px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-medium text-[var(--text-secondary)] hidden sm:inline">
              Centralized Academic Project &amp; Repository Execution System
            </span>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              {theme === "light" ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4" />
              )}
            </button>

            {/* Notification Bell + Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setBellOpen((prev) => !prev)}
                className="relative rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--accent-primary)] px-1 text-[10px] font-semibold text-white">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {bellOpen && (
                <div className="animate-scale-in absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl z-50 overflow-hidden">
                  <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
                    <span className="text-sm font-semibold text-[var(--text-primary)]">
                      Notifications
                    </span>
                    <span className="text-xs text-[var(--text-secondary)]">
                      {unreadCount} unread
                    </span>
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-[var(--border-subtle)]">
                    {recentNotifications.length === 0 ? (
                      <p className="p-6 text-center text-xs text-[var(--text-secondary)]">
                        No notifications yet.
                      </p>
                    ) : (
                      recentNotifications.map((item) => {
                        const isUnread = item.readAt === null;
                        const route = resolveSpaRouteFromResourceLink(
                          item.resourceLink
                        );

                        return (
                          <div
                            key={item.id}
                            className={`p-3.5 text-xs ${
                              isUnread
                                ? "bg-[var(--accent-soft)]"
                                : "bg-transparent hover:bg-[var(--bg-subtle)]"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-semibold text-[var(--text-primary)]">
                                {item.title}
                              </p>
                              {isUnread && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    markReadMutation.mutate(item.id)
                                  }
                                  title="Mark as read"
                                  className="rounded p-1 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/15 cursor-pointer shrink-0"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                            <p className="mt-1 text-[var(--text-secondary)] line-clamp-2">
                              {item.description}
                            </p>
                            <div className="mt-2 flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                              <span>
                                {new Date(item.createdAt).toLocaleDateString()}
                              </span>
                              {route && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isUnread) {
                                      markReadMutation.mutate(item.id);
                                    }
                                    setBellOpen(false);
                                    navigate(route);
                                  }}
                                  className="font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
                                >
                                  Open →
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  <Link
                    to="/notifications"
                    onClick={() => setBellOpen(false)}
                    className="block border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-2.5 text-center text-xs font-semibold text-[var(--accent-primary)] hover:opacity-90"
                  >
                    View all notifications
                  </Link>
                </div>
              )}
            </div>

            {user && (
              <div className="flex items-center gap-2.5 border-l border-[var(--border-subtle)] pl-3">
                <div className="hidden sm:block text-right">
                  <p className="text-sm font-medium text-[var(--text-primary)] leading-tight">
                    {user.name}
                  </p>
                  <span
                    className={`inline-block mt-0.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                      ROLE_BADGE_STYLES[user.role]
                    }`}
                  >
                    {ROLE_LABELS[user.role]}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:border-rose-500/30 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
