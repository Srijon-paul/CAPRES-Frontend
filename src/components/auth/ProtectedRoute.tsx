import { Navigate, Outlet, useLocation, Link } from "react-router-dom";
import { Loader2, ShieldAlert } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import type { UserRole } from "@/types/api";

export function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-secondary)] gap-3">
        <Loader2 className="h-7 w-7 animate-spin text-[var(--accent-primary)]" />
        <p className="text-sm font-medium">Restoring your session...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}

export function RoleGuard({
  allowedRoles,
  children,
}: {
  allowedRoles: UserRole[];
  children?: React.ReactNode;
}) {
  const { user } = useAuth();

  if (!user || !allowedRoles.includes(user.role)) {
    return (
      <div className="animate-fade-in-up flex flex-col items-center justify-center rounded-2xl border border-rose-500/30 bg-[var(--bg-surface)] p-10 text-center shadow-sm max-w-lg mx-auto mt-10">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 mb-4">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">
          403 — Access Denied
        </h2>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Your current role does not have permission to view this section.
        </p>
        <Link
          to="/dashboard"
          className="mt-5 inline-flex items-center rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-hover)]"
        >
          Return to Dashboard
        </Link>
      </div>
    );
  }

  return children ? <>{children}</> : <Outlet />;
}
