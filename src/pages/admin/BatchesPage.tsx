import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Layers,
  Loader2,
  Plus,
} from "lucide-react";
import { apiClient, ApiClientError } from "@/lib/apiClient";
import { Modal } from "@/components/ui/Modal";
import type { Batch, Department } from "@/types/api";

const batchSchema = z
  .object({
    departmentId: z.string().uuid("Department is required"),
    startingYear: z.coerce
      .number()
      .int("Must be an integer")
      .min(1990, "Year must be >= 1990")
      .max(2100, "Year must be <= 2100"),
    endingYear: z.coerce
      .number()
      .int("Must be an integer")
      .min(1991, "Year must be >= 1991")
      .max(2110, "Year must be <= 2110"),
  })
  .refine((data) => data.startingYear < data.endingYear, {
    message: "Starting year must be earlier than ending year",
    path: ["endingYear"],
  });

type BatchFormValues = z.infer<typeof batchSchema>;

export function BatchesPage() {
  const queryClient = useQueryClient();
  const [departmentFilter, setDepartmentFilter] = useState<string>("");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [formModal, setFormModal] = useState<{
    open: boolean;
    editing: Batch | null;
  }>({ open: false, editing: null });
  const [formError, setFormError] = useState<string | null>(null);

  const { data: departments } = useQuery({
    queryKey: ["departments"],
    queryFn: () => apiClient.get<Department[]>("/departments"),
  });

  const {
    data: batches,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["batches", departmentFilter],
    queryFn: () => {
      const qs = departmentFilter ? `?departmentId=${departmentFilter}` : "";
      return apiClient.get<Batch[]>(`/batches${qs}`);
    },
  });

  const departmentMap = new Map(
    (departments ?? []).map((d) => [d.id, d.name])
  );

  const form = useForm<BatchFormValues>({
    resolver: zodResolver(batchSchema),
    defaultValues: {
      departmentId: "",
      startingYear: new Date().getFullYear(),
      endingYear: new Date().getFullYear() + 4,
    },
  });

  const createMutation = useMutation({
    mutationFn: (values: BatchFormValues) =>
      apiClient.post<Batch>("/batches", values),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ["batches"] });
      setFeedback({
        type: "success",
        message: `Batch ${created.startingYear}–${created.endingYear} created.`,
      });
      setFormModal({ open: false, editing: null });
    },
    onError: (err) => {
      setFormError(
        err instanceof ApiClientError ? err.message : "Failed to create batch."
      );
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      startingYear,
      endingYear,
    }: {
      id: string;
      startingYear: number;
      endingYear: number;
    }) =>
      apiClient.patch<Batch>(`/batches/${id}`, { startingYear, endingYear }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["batches"] });
      setFeedback({
        type: "success",
        message: `Batch ${updated.startingYear}–${updated.endingYear} updated.`,
      });
      setFormModal({ open: false, editing: null });
    },
    onError: (err) => {
      setFormError(
        err instanceof ApiClientError ? err.message : "Failed to update batch."
      );
    },
  });

  const openCreateModal = () => {
    setFormError(null);
    const currentYear = new Date().getFullYear();
    form.reset({
      departmentId: departmentFilter || departments?.[0]?.id || "",
      startingYear: currentYear,
      endingYear: currentYear + 4,
    });
    setFormModal({ open: true, editing: null });
  };

  const openEditModal = (batch: Batch) => {
    setFormError(null);
    form.reset({
      departmentId: batch.departmentId,
      startingYear: batch.startingYear,
      endingYear: batch.endingYear,
    });
    setFormModal({ open: true, editing: batch });
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            Academic Batches
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Configure student cohorts and academic year spans per department.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] cursor-pointer self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          New Batch
        </button>
      </div>

      {/* Department Filter */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <label className="text-sm font-medium text-[var(--text-primary)]">
          Filter by Department:
        </label>
        <select
          value={departmentFilter}
          onChange={(e) => setDepartmentFilter(e.target.value)}
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
        >
          <option value="">All Departments</option>
          {departments?.map((dept) => (
            <option key={dept.id} value={dept.id}>
              {dept.name}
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
            <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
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
              : "Failed to load batches."}
          </span>
        </div>
      )}

      {!isLoading && !isError && batches?.length === 0 && (
        <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
            <Layers className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-[var(--text-primary)]">
            No batches found
          </h3>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Create a batch for an active department to enroll students.
          </p>
        </div>
      )}

      {!isLoading && !isError && batches && batches.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[var(--border-subtle)] text-left text-sm">
              <thead className="bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                <tr>
                  <th className="px-6 py-3.5">Cohort</th>
                  <th className="px-6 py-3.5">Department</th>
                  <th className="px-6 py-3.5">Start Year</th>
                  <th className="px-6 py-3.5">End Year</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {batches.map((batch) => (
                  <tr key={batch.id} className="hover:bg-[var(--bg-subtle)]/60 transition-colors">
                    <td className="px-6 py-4 font-semibold text-[var(--text-primary)]">
                      {batch.startingYear} – {batch.endingYear}
                    </td>
                    <td className="px-6 py-4 text-[var(--text-secondary)]">
                      {departmentMap.get(batch.departmentId) ||
                        batch.departmentId}
                    </td>
                    <td className="px-6 py-4 text-[var(--text-secondary)]">
                      {batch.startingYear}
                    </td>
                    <td className="px-6 py-4 text-[var(--text-secondary)]">
                      {batch.endingYear}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => openEditModal(batch)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={formModal.open}
        onClose={() => setFormModal({ open: false, editing: null })}
        title={formModal.editing ? "Edit Batch" : "Create Batch"}
      >
        <form
          onSubmit={form.handleSubmit((values) => {
            setFormError(null);
            if (formModal.editing) {
              updateMutation.mutate({
                id: formModal.editing.id,
                startingYear: values.startingYear,
                endingYear: values.endingYear,
              });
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
              Department *
            </label>
            <select
              disabled={Boolean(formModal.editing)}
              {...form.register("departmentId")}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] disabled:opacity-60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            >
              <option value="">-- Select Department --</option>
              {departments?.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name} ({dept.status})
                </option>
              ))}
            </select>
            {form.formState.errors.departmentId && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {form.formState.errors.departmentId.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
                Starting Year *
              </label>
              <input
                type="number"
                {...form.register("startingYear")}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
              />
              {form.formState.errors.startingYear && (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {form.formState.errors.startingYear.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
                Ending Year *
              </label>
              <input
                type="number"
                {...form.register("endingYear")}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
              />
              {form.formState.errors.endingYear && (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {form.formState.errors.endingYear.message}
                </p>
              )}
            </div>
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
              {formModal.editing ? "Save Changes" : "Create Batch"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
