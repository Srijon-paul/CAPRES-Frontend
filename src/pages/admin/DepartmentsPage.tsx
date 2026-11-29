import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Edit3,
  Loader2,
  Plus,
  Power,
  UserCheck,
} from "lucide-react";
import { apiClient, ApiClientError } from "@/lib/apiClient";
import { Modal } from "@/components/ui/Modal";
import type { CourseDuration, Department, ManagedUser } from "@/types/api";

const departmentSchema = z.object({
  name: z.string().trim().min(1, "Department name is required"),
  courseDuration: z.enum(["1", "2", "3", "4", "5"]),
});

const assignAdminSchema = z.object({
  userId: z.string().uuid("Please select a Department Admin user"),
});

type DepartmentFormValues = z.infer<typeof departmentSchema>;
type AssignAdminFormValues = z.infer<typeof assignAdminSchema>;

export function DepartmentsPage() {
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [formModal, setFormModal] = useState<{
    open: boolean;
    editing: Department | null;
  }>({ open: false, editing: null });

  const [assignModalDept, setAssignModalDept] = useState<Department | null>(
    null
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [assignError, setAssignError] = useState<string | null>(null);

  // Track admins assigned during this session for immediate visual feedback
  const [assignedAdminsByDept, setAssignedAdminsByDept] = useState<
    Record<string, string>
  >({});

  const {
    data: departments,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["departments"],
    queryFn: () => apiClient.get<Department[]>("/departments"),
  });

  const { data: deptAdmins } = useQuery({
    queryKey: ["users", { role: "DEPARTMENT_ADMIN" }],
    queryFn: () =>
      apiClient.get<ManagedUser[]>("/users?role=DEPARTMENT_ADMIN"),
  });

  const deptForm = useForm<DepartmentFormValues>({
    resolver: zodResolver(departmentSchema),
    defaultValues: { name: "", courseDuration: "4" },
  });

  const assignForm = useForm<AssignAdminFormValues>({
    resolver: zodResolver(assignAdminSchema),
    defaultValues: { userId: "" },
  });

  const createMutation = useMutation({
    mutationFn: (values: DepartmentFormValues) =>
      apiClient.post<Department>("/departments", values),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ["departments"] });
      setFeedback({
        type: "success",
        message: `Department "${created.name}" created.`,
      });
      setFormModal({ open: false, editing: null });
    },
    onError: (err) => {
      setFormError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to create department."
      );
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      values,
    }: {
      id: string;
      values: DepartmentFormValues;
    }) => apiClient.patch<Department>(`/departments/${id}`, values),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["departments"] });
      setFeedback({
        type: "success",
        message: `Department "${updated.name}" updated.`,
      });
      setFormModal({ open: false, editing: null });
    },
    onError: (err) => {
      setFormError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to update department."
      );
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: "ACTIVE" | "INACTIVE";
    }) =>
      apiClient.patch<Department>(`/departments/${id}/status`, { status }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["departments"] });
      setFeedback({
        type: "success",
        message: `Department "${updated.name}" marked ${updated.status}.`,
      });
    },
    onError: (err) => {
      setFeedback({
        type: "error",
        message:
          err instanceof ApiClientError
            ? err.message
            : "Failed to update department status.",
      });
    },
  });

  const assignAdminMutation = useMutation({
    mutationFn: ({
      departmentId,
      userId,
    }: {
      departmentId: string;
      userId: string;
    }) => apiClient.patch(`/departments/${departmentId}/admin`, { userId }),
    onSuccess: (_res, variables) => {
      const admin = deptAdmins?.find((u) => u.id === variables.userId);
      if (admin) {
        setAssignedAdminsByDept((prev) => ({
          ...prev,
          [variables.departmentId]: admin.name,
        }));
      }
      setFeedback({
        type: "success",
        message: `Assigned ${admin?.name || "Department Admin"} to ${
          assignModalDept?.name
        }.`,
      });
      setAssignModalDept(null);
    },
    onError: (err) => {
      setAssignError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to assign department admin."
      );
    },
  });

  const openCreateModal = () => {
    setFormError(null);
    deptForm.reset({ name: "", courseDuration: "4" });
    setFormModal({ open: true, editing: null });
  };

  const openEditModal = (dept: Department) => {
    setFormError(null);
    deptForm.reset({
      name: dept.name,
      courseDuration: dept.courseDuration as CourseDuration,
    });
    setFormModal({ open: true, editing: dept });
  };

  const openAssignModal = (dept: Department) => {
    setAssignError(null);
    assignForm.reset({ userId: "" });
    setAssignModalDept(dept);
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Departments</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Manage academic departments, course durations, and department
            administrators.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] cursor-pointer self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          New Department
        </button>
      </div>

      {feedback && (
        <div
          className={`flex items-start justify-between gap-3 rounded-xl border p-4 text-sm ${
            feedback.type === "success"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
          }`}
        >
          <div className="flex items-start gap-2.5">
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-medium underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {isLoading && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-12 animate-pulse rounded-xl bg-[var(--bg-subtle)]" />
          ))}
        </div>
      )}

      {isError && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-700 dark:text-rose-300 flex items-center gap-2.5">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>
            {error instanceof ApiClientError
              ? error.message
              : "Failed to load departments."}
          </span>
        </div>
      )}

      {!isLoading && !isError && departments?.length === 0 && (
        <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
            <Building2 className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-[var(--text-primary)]">
            No departments yet
          </h3>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Create your first academic department to start adding batches and
            users.
          </p>
        </div>
      )}

      {!isLoading && !isError && departments && departments.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[var(--border-subtle)] text-left text-sm">
              <thead className="bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                <tr>
                  <th className="px-6 py-3.5">Department</th>
                  <th className="px-6 py-3.5">Duration</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">Admin</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {departments.map((dept) => (
                  <tr key={dept.id} className="hover:bg-[var(--bg-subtle)]/60 transition-colors">
                    <td className="px-6 py-4">
                      <p className="font-semibold text-[var(--text-primary)]">
                        {dept.name}
                      </p>
                      <p className="text-xs text-[var(--text-secondary)] font-mono">
                        {dept.id.slice(0, 8)}...
                      </p>
                    </td>
                    <td className="px-6 py-4 text-[var(--text-secondary)]">
                      {dept.courseDuration}{" "}
                      {dept.courseDuration === "1" ? "Year" : "Years"}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          dept.status === "ACTIVE"
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                            : "border-stone-400/30 bg-stone-500/10 text-[var(--text-secondary)]"
                        }`}
                      >
                        {dept.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-[var(--text-secondary)]">
                      {assignedAdminsByDept[dept.id] ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-primary)]">
                          <UserCheck className="h-3.5 w-3.5" />
                          {assignedAdminsByDept[dept.id]}
                        </span>
                      ) : (
                        <span className="text-xs text-[var(--text-secondary)]">
                          Manage via Assign
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openAssignModal(dept)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          Assign Admin
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(dept)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={statusMutation.isPending}
                          onClick={() =>
                            statusMutation.mutate({
                              id: dept.id,
                              status:
                                dept.status === "ACTIVE"
                                  ? "INACTIVE"
                                  : "ACTIVE",
                            })
                          }
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                            dept.status === "ACTIVE"
                              ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400 hover:bg-amber-500/20"
                              : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20"
                          }`}
                        >
                          <Power className="h-3.5 w-3.5" />
                          {dept.status === "ACTIVE" ? "Deactivate" : "Activate"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Department Modal */}
      <Modal
        open={formModal.open}
        onClose={() => setFormModal({ open: false, editing: null })}
        title={formModal.editing ? "Edit Department" : "Create Department"}
      >
        <form
          onSubmit={deptForm.handleSubmit((values) => {
            setFormError(null);
            if (formModal.editing) {
              updateMutation.mutate({ id: formModal.editing.id, values });
            } else {
              createMutation.mutate(values);
            }
          })}
          className="space-y-4"
        >
          {formError && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-700 dark:text-rose-300">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
              Department Name *
            </label>
            <input
              type="text"
              placeholder="Computer Science & Engineering"
              {...deptForm.register("name")}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            />
            {deptForm.formState.errors.name && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {deptForm.formState.errors.name.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
              Course Duration (Years) *
            </label>
            <select
              {...deptForm.register("courseDuration")}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            >
              <option value="1">1 Year</option>
              <option value="2">2 Years</option>
              <option value="3">3 Years</option>
              <option value="4">4 Years</option>
              <option value="5">5 Years</option>
            </select>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setFormModal({ open: false, editing: null })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending || updateMutation.isPending}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
            >
              {(createMutation.isPending || updateMutation.isPending) && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              {formModal.editing ? "Save Changes" : "Create Department"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Assign Department Admin Modal */}
      <Modal
        open={Boolean(assignModalDept)}
        onClose={() => setAssignModalDept(null)}
        title="Assign Department Admin"
        description={assignModalDept?.name}
      >
        <form
          onSubmit={assignForm.handleSubmit((values) => {
            if (!assignModalDept) return;
            setAssignError(null);
            assignAdminMutation.mutate({
              departmentId: assignModalDept.id,
              userId: values.userId,
            });
          })}
          className="space-y-4"
        >
          {assignError && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-700 dark:text-rose-300">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{assignError}</span>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
              Select Department Admin *
            </label>
            <select
              {...assignForm.register("userId")}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            >
              <option value="">-- Choose a DEPARTMENT_ADMIN user --</option>
              {deptAdmins?.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.email})
                </option>
              ))}
            </select>
            {assignForm.formState.errors.userId && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {assignForm.formState.errors.userId.message}
              </p>
            )}
            {deptAdmins?.length === 0 && (
              <p className="mt-1.5 text-xs text-amber-600 dark:text-amber-400">
                No DEPARTMENT_ADMIN users found. Create one in the Users page
                first.
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setAssignModalDept(null)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={assignAdminMutation.isPending}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
            >
              {assignAdminMutation.isPending && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              Assign Admin
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
