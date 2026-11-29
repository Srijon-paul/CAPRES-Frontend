import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import { ProtectedRoute, RoleGuard } from "@/components/auth/ProtectedRoute";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { LandingPage } from "@/pages/LandingPage";
import { LoginPage } from "@/pages/LoginPage";
import { RegisterInstitutionPage } from "@/pages/RegisterInstitutionPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { VerificationsPage } from "@/pages/admin/VerificationsPage";
import { DepartmentsPage } from "@/pages/admin/DepartmentsPage";
import { BatchesPage } from "@/pages/admin/BatchesPage";
import { UsersPage } from "@/pages/admin/UsersPage";
import { AuditLogsPage } from "@/pages/admin/AuditLogsPage";
import { RepositoriesPage } from "@/pages/repositories/RepositoriesPage";
import { RepositoryDetailPage } from "@/pages/repositories/RepositoryDetailPage";
import { ProjectsPage } from "@/pages/projects/ProjectsPage";
import { ProjectDetailPage } from "@/pages/projects/ProjectDetailPage";
import { SubmissionDetailPage } from "@/pages/submissions/SubmissionDetailPage";
import { NotificationsPage } from "@/pages/notifications/NotificationsPage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/register-institution"
              element={<RegisterInstitutionPage />}
            />

            {/* Protected Application Routes */}
            <Route element={<ProtectedRoute />}>
              <Route element={<DashboardLayout />}>
                <Route path="/dashboard" element={<DashboardPage />} />

                {/* Stage 2: Super Admin */}
                <Route
                  element={<RoleGuard allowedRoles={["SUPER_ADMIN"]} />}
                >
                  <Route
                    path="/admin/verifications"
                    element={<VerificationsPage />}
                  />
                </Route>

                {/* Stage 2: Institution Admin */}
                <Route
                  element={<RoleGuard allowedRoles={["INSTITUTION_ADMIN"]} />}
                >
                  <Route
                    path="/admin/departments"
                    element={<DepartmentsPage />}
                  />
                  <Route path="/admin/batches" element={<BatchesPage />} />
                  <Route path="/admin/users" element={<UsersPage />} />
                </Route>

                {/* Stage 3: Repositories (DEPARTMENT_ADMIN & FACULTY only) */}
                <Route
                  element={
                    <RoleGuard allowedRoles={["DEPARTMENT_ADMIN", "FACULTY"]} />
                  }
                >
                  <Route path="/repositories" element={<RepositoriesPage />} />
                  <Route
                    path="/repositories/:repositoryId"
                    element={<RepositoryDetailPage />}
                  />
                </Route>

                {/* Stage 3 & 4: Projects & Submissions */}
                <Route
                  element={
                    <RoleGuard
                      allowedRoles={["DEPARTMENT_ADMIN", "FACULTY", "STUDENT"]}
                    />
                  }
                >
                  <Route path="/projects" element={<ProjectsPage />} />
                  <Route
                    path="/projects/:projectId"
                    element={<ProjectDetailPage />}
                  />
                  <Route
                    path="/submissions/:submissionId"
                    element={<SubmissionDetailPage />}
                  />
                </Route>

                {/* Stage 5: Notifications */}
                <Route path="/notifications" element={<NotificationsPage />} />

                {/* Stage 5: Audit Logs (SUPER_ADMIN & INSTITUTION_ADMIN only) */}
                <Route
                  element={
                    <RoleGuard
                      allowedRoles={["SUPER_ADMIN", "INSTITUTION_ADMIN"]}
                    />
                  }
                >
                  <Route
                    path="/admin/audit-logs"
                    element={<AuditLogsPage />}
                  />
                </Route>
              </Route>
            </Route>

            {/* Fallback Redirects */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
