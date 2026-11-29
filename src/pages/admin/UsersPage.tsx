import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Loader2,
  Plus,
  Power,
  Users,
} from "lucide-react";
import { apiClient, ApiClientError } from "@/lib/apiClient";
import { Modal } from "@/components/ui/Modal";
import type {
  AccountStatus,
  Batch,
  Department,
  ManagedUser,
  ManagedUserRole,
} from "@/types/api";

const managedRoleEnum = z.enum(["DEPARTMENT_ADMIN", "FACULTY", "STUDENT"]);

const createUserSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required"),
    email: z.string().email("Valid email is required"),
    password: z.string().min(1, "Password is required"),
    role: managedRoleEnum,
    departmentId: z.string().uuid("Department is required"),
    batchId: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role === "STUDENT") {
      if (!data.batchId || !z.string().uuid().safeParse(data.batchId).success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Batch is required for students",
          path: ["batchId"],
        });
      }
    }
  });

const updateUserSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  email: z.string().email("Valid email is required"),
  password: z.string().optional(),
  role: managedRoleEnum,
  departmentId: z.string().optional(),
  batchId: z.string().optional(),
});

type CreateUserFormValues = z.infer<typeof createUserSchema>;
type UpdateUserFormValues = z.infer<typeof updateUserSchema>;

const ROLE_BADGE: Record<ManagedUserRole, string> = {
  DEPARTMENT_ADMIN: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-400",
  FACULTY: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  STUDENT: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
};

export function UsersPage() {
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState<{
    role: string;
    accountStatus: string;
    departmentId: string;
    batchId: string;
  }>({
    role: "",
    accountStatus: "",
    departmentId: "",
    batchId: "",
  });

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const { data: departments } = useQuery({
    queryKey: ["departments"],
    queryFn: () => apiClient.get<Department[]>("/departments"),
  });

  const { data: batches } = useQuery({
    queryKey: ["batches"],
    queryFn: () => apiClient.get<Batch[]>("/batches"),
  });

  const buildQueryString = () => {
    const params = new URLSearchParams();
    if (filters.role) params.set("role", filters.role);
    if (filters.accountStatus)
      params.set("accountStatus", filters.accountStatus);
    if (filters.departmentId) params.set("departmentId", filters.departmentId);
    if (filters.batchId) params.set("batchId", filters.batchId);
    const qs = params.toString();
    return qs ? `?${qs}` : "";
  };

  const {
    data: users,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["users", filters],
    queryFn: () => apiClient.get<ManagedUser[]>(`/users${buildQueryString()}`),
  });

  const createForm = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      role: "STUDENT",
      departmentId: "",
      batchId: "",
    },
  });

  const editForm = useForm<UpdateUserFormValues>({
    resolver: zodResolver(updateUserSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      role: "STUDENT",
      departmentId: "",
      batchId: "",
    },
  });

  const watchedCreateRole = createForm.watch("role");
  const watchedCreateDept = createForm.watch("departmentId");
  const watchedEditRole = editForm.watch("role");
  const watchedEditDept = editForm.watch("departmentId");

  const filteredCreateBatches = (batches ?? []).filter(
    (b) => b.departmentId === watchedCreateDept
  );
  const filteredEditBatches = (batches ?? []).filter(
    (b) => !watchedEditDept || b.departmentId === watchedEditDept
  );
  const filterBarBatches = (batches ?? []).filter(
    (b) => !filters.departmentId || b.departmentId === filters.departmentId
  );

  const createMutation = useMutation({
    mutationFn: (values: CreateUserFormValues) =>
      apiClient.post<ManagedUser>("/users", {
        name: values.name,
        email: values.email,
        password: values.password,
        role: values.role,
        departmentId: values.departmentId,
        ...(values.role === "STUDENT" && values.batchId
          ? { batchId: values.batchId }
          : {}),
      }),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      setFeedback({
        type: "success",
        message: `User "${created.name}" (${created.role}) created.`,
      });
      setCreateOpen(false);
    },
    onError: (err) => {
      setFormError(
        err instanceof ApiClientError ? err.message : "Failed to create user."
      );
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      userId,
      values,
    }: {
      userId: string;
      values: UpdateUserFormValues;
    }) => {
      const payload: Record<string, string> = {
        name: values.name,
        email: values.email,
        role: values.role,
      };
      if (values.password && values.password.trim()) {
        payload.password = values.password;
      }
      if (values.departmentId) {
        payload.departmentId = values.departmentId;
      }
      if (values.role === "STUDENT" && values.batchId) {
        payload.batchId = values.batchId;
      }
      return apiClient.patch<ManagedUser>(`/users/${userId}`, payload);
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      setFeedback({
        type: "success",
        message: `User "${updated.name}" updated.`,
      });
      setEditingUser(null);
    },
    onError: (err) => {
      setFormError(
        err instanceof ApiClientError ? err.message : "Failed to update user."
      );
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({
      userId,
      accountStatus,
    }: {
      userId: string;
      accountStatus: AccountStatus;
    }) =>
      apiClient.patch<ManagedUser>(`/users/${userId}/status`, {
        accountStatus,
      }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      setFeedback({
        type: "success",
        message: `User "${updated.name}" is now ${updated.accountStatus}.`,
      });
    },
    onError: (err) => {
      setFeedback({
        type: "error",
        message:
          err instanceof ApiClientError
            ? err.message
            : "Failed to update user status.",
      });
    },
  });

  const openCreateModal = () => {
    setFormError(null);
    createForm.reset({
      name: "",
      email: "",
      password: "",
      role: "STUDENT",
      departmentId: departments?.[0]?.id || "",
      batchId: "",
    });
    setCreateOpen(true);
  };

  const openEditModal = (user: ManagedUser) => {
    setFormError(null);
    editForm.reset({
      name: user.name,
      email: user.email,
      password: "",
      role: user.role,
      departmentId: "",
      batchId: "",
    });
    setEditingUser(user);
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Managed Users</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Provision Department Admins, Faculty, and Students within your
            institution.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] cursor-pointer self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          New User
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <select
          value={filters.role}
          onChange={(e) =>
            setFilters((prev) => ({ ...prev, role: e.target.value }))
          }
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
        >
          <option value="">All Roles</option>
          <option value="DEPARTMENT_ADMIN">Department Admin</option>
          <option value="FACULTY">Faculty</option>
          <option value="STUDENT">Student</option>
        </select>

        <select
          value={filters.accountStatus}
          onChange={(e) =>
            setFilters((prev) => ({ ...prev, accountStatus: e.target.value }))
          }
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="INACTIVE">INACTIVE</option>
        </select>

        <select
          value={filters.departmentId}
          onChange={(e) =>
            setFilters((prev) => ({
              ...prev,
              departmentId: e.target.value,
              batchId: "",
            }))
          }
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
        >
          <option value="">All Departments</option>
          {departments?.map((dept) => (
            <option key={dept.id} value={dept.id}>
              {dept.name}
            </option>
          ))}
        </select>

        <select
          value={filters.batchId}
          onChange={(e) =>
            setFilters((prev) => ({ ...prev, batchId: e.target.value }))
          }
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
        >
          <option value="">All Batches</option>
          {filterBarBatches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.startingYear} – {b.endingYear}
            </option>
          ))}
        </select>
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
              : "Failed to load users."}
          </span>
        </div>
      )}

      {!isLoading && !isError && users?.length === 0 && (
        <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
            <Users className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-[var(--text-primary)]">
            No matching users
          </h3>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Try adjusting your filters or provision a new user.
          </p>
        </div>
      )}

      {!isLoading && !isError && users && users.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[var(--border-subtle)] text-left text-sm">
              <thead className="bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                <tr>
                  <th className="px-6 py-3.5">User</th>
                  <th className="px-6 py-3.5">Role</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-[var(--bg-subtle)]/60 transition-colors">
                    <td className="px-6 py-4">
                      <p className="font-semibold text-[var(--text-primary)]">{u.name}</p>
                      <p className="text-xs text-[var(--text-secondary)]">{u.email}</p>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          ROLE_BADGE[u.role]
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          u.accountStatus === "ACTIVE"
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                            : "border-stone-400/30 bg-stone-500/10 text-[var(--text-secondary)]"
                        }`}
                      >
                        {u.accountStatus}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(u)}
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
                              userId: u.id,
                              accountStatus:
                                u.accountStatus === "ACTIVE"
                                  ? "INACTIVE"
                                  : "ACTIVE",
                            })
                          }
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                            u.accountStatus === "ACTIVE"
                              ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400 hover:bg-amber-500/20"
                              : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20"
                          }`}
                        >
                          <Power className="h-3.5 w-3.5" />
                          {u.accountStatus === "ACTIVE"
                            ? "Deactivate"
                            : "Activate"}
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

      {/* Create User Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Provision New User"
        description="Create a Department Admin, Faculty, or Student account."
      >
        <form
          onSubmit={createForm.handleSubmit((values) => {
            setFormError(null);
            createMutation.mutate(values);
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
              Full Name *
            </label>
            <input
              type="text"
              placeholder="Aarav Sharma"
              {...createForm.register("name")}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            />
            {createForm.formState.errors.name && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {createForm.formState.errors.name.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
              Email *
            </label>
            <input
              type="email"
              placeholder="aarav@university.edu"
              {...createForm.register("email")}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            />
            {createForm.formState.errors.email && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {createForm.formState.errors.email.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
              Password *
            </label>
            <input
              type="password"
              placeholder="Enter temporary password"
              {...createForm.register("password")}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            />
            {createForm.formState.errors.password && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {createForm.formState.errors.password.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
              Role *
            </label>
            <select
              {...createForm.register("role", {
                onChange: () => createForm.setValue("batchId", ""),
              })}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            >
              <option value="STUDENT">STUDENT</option>
              <option value="FACULTY">FACULTY</option>
              <option value="DEPARTMENT_ADMIN">DEPARTMENT_ADMIN</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
              Department *
            </label>
            <select
              {...createForm.register("departmentId", {
                onChange: () => createForm.setValue("batchId", ""),
              })}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            >
              <option value="">-- Select Department --</option>
              {departments?.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name}
                </option>
              ))}
            </select>
            {createForm.formState.errors.departmentId && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {createForm.formState.errors.departmentId.message}
              </p>
            )}
          </div>

          {watchedCreateRole === "STUDENT" && (
            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
                Batch *
              </label>
              <select
                {...createForm.register("batchId")}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
              >
                <option value="">-- Select Batch --</option>
                {filteredCreateBatches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.startingYear} – {b.endingYear}
                  </option>
                ))}
              </select>
              {createForm.formState.errors.batchId && (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {createForm.formState.errors.batchId.message}
                </p>
              )}
              {watchedCreateDept && filteredCreateBatches.length === 0 && (
                <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">
                  No batches exist for this department yet. Create one first.
                </p>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
            >
              {createMutation.isPending && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              Create User
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit User Modal */}
      <Modal
        open={Boolean(editingUser)}
        onClose={() => setEditingUser(null)}
        title="Edit User"
        description={editingUser?.email}
      >
        <form
          onSubmit={editForm.handleSubmit((values) => {
            if (!editingUser) return;
            setFormError(null);
            updateMutation.mutate({ userId: editingUser.id, values });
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
              Full Name *
            </label>
            <input
              type="text"
              {...editForm.register("name")}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            />
            {editForm.formState.errors.name && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {editForm.formState.errors.name.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
              Email *
            </label>
            <input
              type="email"
              {...editForm.register("email")}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            />
            {editForm.formState.errors.email && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {editForm.formState.errors.email.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
              New Password (leave blank to keep current)
            </label>
            <input
              type="password"
              placeholder="Optional new password"
              {...editForm.register("password")}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
              Role *
            </label>
            <select
              {...editForm.register("role")}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            >
              <option value="STUDENT">STUDENT</option>
              <option value="FACULTY">FACULTY</option>
              <option value="DEPARTMENT_ADMIN">DEPARTMENT_ADMIN</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
              Reassign Department (optional)
            </label>
            <select
              {...editForm.register("departmentId")}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            >
              <option value="">Keep existing department</option>
              {departments?.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name}
                </option>
              ))}
            </select>
          </div>

          {watchedEditRole === "STUDENT" && (
            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
                Reassign Batch (optional)
              </label>
              <select
                {...editForm.register("batchId")}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
              >
                <option value="">Keep existing batch</option>
                {filteredEditBatches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.startingYear} – {b.endingYear}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setEditingUser(null)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={updateMutation.isPending}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
            >
              {updateMutation.isPending && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              Save Changes
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
