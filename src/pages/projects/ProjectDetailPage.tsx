import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  FolderGit2,
  FolderTree,
  Loader2,
  Lock,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiClient, ApiClientError } from "@/lib/apiClient";
import { Modal } from "@/components/ui/Modal";
import { ResourceExplorer } from "@/components/workspace/ResourceExplorer";
import { ProjectSubmissionsTab } from "@/components/workspace/ProjectSubmissionsTab";
import type { Project, Submission } from "@/types/api";

type ProjectTab = "files" | "submissions";

const editProjectSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(255),
  description: z.string().trim().max(2000).optional(),
});

type EditProjectValues = z.infer<typeof editProjectSchema>;

export function ProjectDetailPage() {
  const { projectId = "" } = useParams<{ projectId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<ProjectTab>("files");
  const [editOpen, setEditOpen] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const {
    data: project,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["projects", projectId],
    queryFn: () => apiClient.get<Project>(`/projects/${projectId}`),
    enabled: Boolean(projectId),
  });

  const { data: submissions } = useQuery({
    queryKey: ["projects", projectId, "submissions"],
    queryFn: () =>
      apiClient.get<Submission[]>(`/projects/${projectId}/submissions`),
    enabled: Boolean(projectId),
  });

  const lockedSubmission = submissions?.find((s) =>
    ["SUBMITTED", "UNDER_REVIEW"].includes(s.status)
  );

  const editForm = useForm<EditProjectValues>({
    resolver: zodResolver(editProjectSchema),
    defaultValues: { name: "", description: "" },
  });

  const editMutation = useMutation({
    mutationFn: (values: EditProjectValues) =>
      apiClient.patch<Project>(`/projects/${projectId}`, {
        name: values.name,
        ...(values.description !== undefined
          ? { description: values.description }
          : {}),
      }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      setFeedback({
        type: "success",
        message: `Project "${updated.name}" updated.`,
      });
      setEditOpen(false);
    },
    onError: (err) => {
      setModalError(
        err instanceof ApiClientError ? err.message : "Failed to update project."
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => apiClient.delete(`/projects/${projectId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      navigate("/projects", { replace: true });
    },
    onError: (err) => {
      setFeedback({
        type: "error",
        message:
          err instanceof ApiClientError
            ? err.message
            : "Failed to delete project.",
      });
    },
  });

  const canNavigateRepo =
    user?.role === "DEPARTMENT_ADMIN" || user?.role === "FACULTY";

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-32 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
        <div className="h-64 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
      </div>
    );
  }

  if (isError || !project) {
    return (
      <div className="space-y-4 animate-fade-in-up">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Projects
        </Link>
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-700 dark:text-rose-300 flex items-center gap-2.5">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>
            {error instanceof ApiClientError
              ? error.message
              : "Project not found."}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      <Link
        to="/projects"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Projects
      </Link>

      {/* Project Header */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)] shrink-0">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[var(--text-primary)]">
                {project.name}
              </h1>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                {project.description || "No description provided."}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                {canNavigateRepo ? (
                  <Link
                    to={`/repositories/${project.repositoryId}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-primary)]/30 bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-medium text-[var(--accent-primary)] hover:opacity-90"
                  >
                    <FolderGit2 className="h-3.5 w-3.5" />
                    Repository: {project.repositoryId.slice(0, 8)}...
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)]">
                    <FolderGit2 className="h-3.5 w-3.5" />
                    Repository: {project.repositoryId.slice(0, 8)}...
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start">
            <button
              type="button"
              onClick={() => {
                setModalError(null);
                editForm.reset({
                  name: project.name,
                  description: project.description || "",
                });
                setEditOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit
            </button>
            <button
              type="button"
              disabled={deleteMutation.isPending}
              onClick={() => {
                if (window.confirm(`Delete project "${project.name}"?`)) {
                  deleteMutation.mutate();
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-6 flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-4">
          <button
            type="button"
            onClick={() => setActiveTab("files")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
              activeTab === "files"
                ? "bg-[var(--accent-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/30"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            }`}
          >
            <FolderTree className="h-4 w-4" />
            Folders &amp; Files
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("submissions")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
              activeTab === "submissions"
                ? "bg-[var(--accent-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/30"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            }`}
          >
            <ClipboardCheck className="h-4 w-4" />
            Submissions &amp; Reviews ({submissions?.length ?? 0})
          </button>
        </div>
      </div>

      {/* Project Content Lock Banner */}
      {lockedSubmission && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-300">
          <Lock className="h-5 w-5 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">
              Project content is locked ({lockedSubmission.status})
            </p>
            <p className="mt-0.5 text-xs opacity-90">
              Folders and file metadata cannot be modified while a submission is{" "}
              <strong>{lockedSubmission.status}</strong>. They become editable
              again if the submission is withdrawn or returned for revision.
            </p>
          </div>
        </div>
      )}

      {feedback && (
        <div
          className={`flex items-center justify-between rounded-xl border p-4 text-sm ${
            feedback.type === "success"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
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

      {activeTab === "files" && (
        <ResourceExplorer scope={{ type: "project", id: projectId }} />
      )}

      {activeTab === "submissions" && (
        <ProjectSubmissionsTab projectId={projectId} />
      )}

      {/* Edit Project Modal */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Project"
      >
        <form
          onSubmit={editForm.handleSubmit((values) => {
            setModalError(null);
            editMutation.mutate(values);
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
              Project Name *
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
              Description
            </label>
            <textarea
              rows={3}
              {...editForm.register("description")}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setEditOpen(false)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={editMutation.isPending}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
            >
              {editMutation.isPending && (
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
