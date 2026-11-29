import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FolderGit2,
  Loader2,
  Plus,
} from "lucide-react";
import { apiClient, ApiClientError } from "@/lib/apiClient";
import { Modal } from "@/components/ui/Modal";
import { EmptyStateIllustration } from "@/components/illustrations/CapresIllustrations";
import type { Repository } from "@/types/api";

const createRepoSchema = z.object({
  name: z.string().trim().min(1, "Repository name is required").max(255),
  description: z.string().trim().max(2000).optional(),
});

type CreateRepoFormValues = z.infer<typeof createRepoSchema>;

export function RepositoriesPage() {
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const {
    data: repositories,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["repositories"],
    queryFn: () => apiClient.get<Repository[]>("/repositories"),
  });

  const form = useForm<CreateRepoFormValues>({
    resolver: zodResolver(createRepoSchema),
    defaultValues: { name: "", description: "" },
  });

  const createMutation = useMutation({
    mutationFn: (values: CreateRepoFormValues) =>
      apiClient.post<Repository>("/repositories", {
        name: values.name,
        ...(values.description ? { description: values.description } : {}),
      }),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ["repositories"] });
      setFeedback(`Repository "${created.name}" created.`);
      setCreateOpen(false);
    },
    onError: (err) => {
      setModalError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to create repository."
      );
    },
  });

  const openCreateModal = () => {
    setModalError(null);
    form.reset({ name: "", description: "" });
    setCreateOpen(true);
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            Repositories
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Departmental repositories containing academic projects, shared
            folders, and access controls.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] cursor-pointer self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          New Repository
        </button>
      </div>

      {feedback && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-700 dark:text-emerald-300">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{feedback}</span>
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
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-40 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
            />
          ))}
        </div>
      )}

      {isError && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-700 dark:text-rose-300 flex items-center gap-2.5">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>
            {error instanceof ApiClientError
              ? error.message
              : "Failed to load repositories."}
          </span>
        </div>
      )}

      {!isLoading && !isError && repositories?.length === 0 && (
        <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-12 text-center">
          <EmptyStateIllustration className="w-28 h-24 mx-auto text-[var(--text-primary)]" />
          <h3 className="mt-4 text-base font-semibold text-[var(--text-primary)]">
            No repositories yet
          </h3>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Create a repository to organize departmental projects and resources.
          </p>
        </div>
      )}

      {!isLoading && !isError && repositories && repositories.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {repositories.map((repo) => (
            <Link
              key={repo.id}
              to={`/repositories/${repo.id}`}
              className="group flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 hover:border-[var(--accent-primary)]/50 hover:-translate-y-0.5 transition-all"
            >
              <div>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)] group-hover:bg-[var(--accent-primary)] group-hover:text-white transition-all">
                    <FolderGit2 className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-semibold text-[var(--text-primary)] truncate">
                    {repo.name}
                  </h3>
                </div>
                <p className="mt-3 text-sm text-[var(--text-secondary)] line-clamp-2">
                  {repo.description || "No description provided."}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-secondary)]">
                <span>
                  Created {new Date(repo.createdAt).toLocaleDateString()}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-[var(--accent-primary)] group-hover:gap-1.5 transition-all">
                  Open
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Repository"
      >
        <form
          onSubmit={form.handleSubmit((values) => {
            setModalError(null);
            createMutation.mutate(values);
          })}
          className="space-y-4"
        >
          {modalError && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-700 dark:text-rose-300">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{modalError}</span>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
              Repository Name *
            </label>
            <input
              type="text"
              placeholder="CS-401 Capstone Projects 2026"
              {...form.register("name")}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            />
            {form.formState.errors.name && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {form.formState.errors.name.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
              Description (optional)
            </label>
            <textarea
              rows={3}
              placeholder="Central repository for final year capstone projects..."
              {...form.register("description")}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            />
          </div>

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
              Create Repository
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
