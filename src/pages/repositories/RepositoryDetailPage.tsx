import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Edit3,
  FolderGit2,
  FolderTree,
  Loader2,
  Plus,
  Shield,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiClient, ApiClientError } from "@/lib/apiClient";
import { Modal } from "@/components/ui/Modal";
import { ResourceExplorer } from "@/components/workspace/ResourceExplorer";
import type {
  Project,
  Repository,
  RepositoryPermission,
  RepositoryPermissionLevel,
} from "@/types/api";

type TabKey = "projects" | "files" | "permissions";

const repoEditSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(255),
  description: z.string().trim().max(2000).optional(),
});

const createProjectSchema = z.object({
  name: z.string().trim().min(1, "Project name is required").max(255),
  description: z.string().trim().max(2000).optional(),
});

const grantPermissionSchema = z.object({
  userId: z.string().uuid("Valid user UUID is required"),
  permission: z.enum(["READ_ONLY", "READ_WRITE", "REVIEW"]),
});

type RepoEditValues = z.infer<typeof repoEditSchema>;
type CreateProjectValues = z.infer<typeof createProjectSchema>;
type GrantPermissionValues = z.infer<typeof grantPermissionSchema>;

export function RepositoryDetailPage() {
  const { repositoryId = "" } = useParams<{ repositoryId: string }>();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isDeptAdmin = user?.role === "DEPARTMENT_ADMIN";

  const [activeTab, setActiveTab] = useState<TabKey>("projects");
  const [editRepoOpen, setEditRepoOpen] = useState(false);
  const [createProjOpen, setCreateProjOpen] = useState(false);
  const [grantPermOpen, setGrantPermOpen] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const {
    data: repository,
    isLoading: repoLoading,
    isError: repoError,
    error: repoErrObj,
  } = useQuery({
    queryKey: ["repositories", repositoryId],
    queryFn: () => apiClient.get<Repository>(`/repositories/${repositoryId}`),
    enabled: Boolean(repositoryId),
  });

  const { data: allProjects, isLoading: projectsLoading } = useQuery({
    queryKey: ["projects"],
    queryFn: () => apiClient.get<Project[]>("/projects"),
  });

  const repoProjects = (allProjects ?? []).filter(
    (p) => p.repositoryId === repositoryId
  );

  const { data: permissions, isLoading: permsLoading } = useQuery({
    queryKey: ["repositories", repositoryId, "permissions"],
    queryFn: () =>
      apiClient.get<RepositoryPermission[]>(
        `/repositories/${repositoryId}/permissions`
      ),
    enabled: isDeptAdmin && activeTab === "permissions",
  });

  const editRepoForm = useForm<RepoEditValues>({
    resolver: zodResolver(repoEditSchema),
    defaultValues: { name: "", description: "" },
  });

  const createProjForm = useForm<CreateProjectValues>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: { name: "", description: "" },
  });

  const grantPermForm = useForm<GrantPermissionValues>({
    resolver: zodResolver(grantPermissionSchema),
    defaultValues: { userId: "", permission: "READ_ONLY" },
  });

  const editRepoMutation = useMutation({
    mutationFn: (values: RepoEditValues) =>
      apiClient.patch<Repository>(`/repositories/${repositoryId}`, {
        name: values.name,
        ...(values.description !== undefined
          ? { description: values.description }
          : {}),
      }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["repositories"] });
      setFeedback({
        type: "success",
        message: `Repository "${updated.name}" updated.`,
      });
      setEditRepoOpen(false);
    },
    onError: (err) => {
      setModalError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to update repository."
      );
    },
  });

  const createProjectMutation = useMutation({
    mutationFn: (values: CreateProjectValues) =>
      apiClient.post<Project>("/projects", {
        name: values.name,
        ...(values.description ? { description: values.description } : {}),
        repositoryId,
      }),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      setFeedback({
        type: "success",
        message: `Project "${created.name}" created.`,
      });
      setCreateProjOpen(false);
    },
    onError: (err) => {
      setModalError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to create project."
      );
    },
  });

  const grantPermMutation = useMutation({
    mutationFn: (values: GrantPermissionValues) =>
      apiClient.post<RepositoryPermission>(
        `/repositories/${repositoryId}/permissions`,
        values
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["repositories", repositoryId, "permissions"],
      });
      setFeedback({ type: "success", message: "Permission granted." });
      setGrantPermOpen(false);
    },
    onError: (err) => {
      setModalError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to grant permission."
      );
    },
  });

  const updatePermMutation = useMutation({
    mutationFn: ({
      userId,
      permission,
    }: {
      userId: string;
      permission: RepositoryPermissionLevel;
    }) =>
      apiClient.patch(`/repositories/${repositoryId}/permissions/${userId}`, {
        permission,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["repositories", repositoryId, "permissions"],
      });
      setFeedback({ type: "success", message: "Permission updated." });
    },
    onError: (err) => {
      setFeedback({
        type: "error",
        message:
          err instanceof ApiClientError
            ? err.message
            : "Failed to update permission.",
      });
    },
  });

  const revokePermMutation = useMutation({
    mutationFn: (userId: string) =>
      apiClient.delete(`/repositories/${repositoryId}/permissions/${userId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["repositories", repositoryId, "permissions"],
      });
      setFeedback({ type: "success", message: "Permission revoked." });
    },
    onError: (err) => {
      setFeedback({
        type: "error",
        message:
          err instanceof ApiClientError
            ? err.message
            : "Failed to revoke permission.",
      });
    },
  });

  if (repoLoading) {
    return (
      <div className="space-y-4">
        <div className="h-32 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
        <div className="h-64 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
      </div>
    );
  }

  if (repoError || !repository) {
    return (
      <div className="space-y-4 animate-fade-in-up">
        <Link
          to="/repositories"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Repositories
        </Link>
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-700 dark:text-rose-300 flex items-center gap-2.5">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>
            {repoErrObj instanceof ApiClientError
              ? repoErrObj.message
              : "Repository not found."}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      <Link
        to="/repositories"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Repositories
      </Link>

      {/* Repository Header */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)] shrink-0">
              <FolderGit2 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[var(--text-primary)]">
                {repository.name}
              </h1>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                {repository.description || "No description provided."}
              </p>
              <p className="mt-2 text-xs text-[var(--text-secondary)] font-mono">
                ID: {repository.id}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setModalError(null);
              editRepoForm.reset({
                name: repository.name,
                description: repository.description || "",
              });
              setEditRepoOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer self-start"
          >
            <Edit3 className="h-3.5 w-3.5" />
            Edit Repository
          </button>
        </div>

        {/* Tabs */}
        <div className="mt-6 flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-4">
          <button
            type="button"
            onClick={() => setActiveTab("projects")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
              activeTab === "projects"
                ? "bg-[var(--accent-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/30"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            }`}
          >
            <BookOpen className="h-4 w-4" />
            Projects ({repoProjects.length})
          </button>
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
          {isDeptAdmin && (
            <button
              type="button"
              onClick={() => setActiveTab("permissions")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
                activeTab === "permissions"
                  ? "bg-[var(--accent-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/30"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Shield className="h-4 w-4" />
              Permissions
            </button>
          )}
        </div>
      </div>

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

      {/* Tab 1: Projects */}
      {activeTab === "projects" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              Repository Projects
            </h2>
            <button
              type="button"
              onClick={() => {
                setModalError(null);
                createProjForm.reset({ name: "", description: "" });
                setCreateProjOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              New Project
            </button>
          </div>

          {projectsLoading ? (
            <div className="h-32 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
          ) : repoProjects.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                No projects in this repository yet
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Create a project inside this repository to manage folders, file
                metadata, and submissions.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {repoProjects.map((project) => (
                <Link
                  key={project.id}
                  to={`/projects/${project.id}`}
                  className="group flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 hover:border-[var(--accent-primary)]/50 hover:-translate-y-0.5 transition-all"
                >
                  <div>
                    <h3 className="text-base font-semibold text-[var(--text-primary)] truncate">
                      {project.name}
                    </h3>
                    <p className="mt-2 text-sm text-[var(--text-secondary)] line-clamp-2">
                      {project.description || "No description provided."}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-secondary)]">
                    <span>
                      {new Date(project.createdAt).toLocaleDateString()}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[var(--accent-primary)] group-hover:gap-1.5 transition-all">
                      Open Workspace
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Repository-Root Folders & Files */}
      {activeTab === "files" && (
        <ResourceExplorer scope={{ type: "repository", id: repositoryId }} />
      )}

      {/* Tab 3: Permissions (DEPARTMENT_ADMIN only) */}
      {activeTab === "permissions" && isDeptAdmin && (
        <div className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                Access Permissions
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Grant READ_ONLY, READ_WRITE, or REVIEW access to department
                users by their User UUID.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setModalError(null);
                grantPermForm.reset({ userId: "", permission: "READ_ONLY" });
                setGrantPermOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] cursor-pointer self-start"
            >
              <Plus className="h-4 w-4" />
              Grant Permission
            </button>
          </div>

          {permsLoading ? (
            <div className="h-32 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
          ) : !permissions || permissions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                No explicit permissions granted yet
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Grant permissions to students or faculty to enable repository
                collaboration or review.
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <table className="min-w-full divide-y divide-[var(--border-subtle)] text-left text-sm">
                <thead className="bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  <tr>
                    <th className="px-5 py-3">User ID</th>
                    <th className="px-5 py-3">Permission</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {permissions.map((perm) => (
                    <tr key={perm.id} className="hover:bg-[var(--bg-subtle)]/60 transition-colors">
                      <td className="px-5 py-3.5 font-mono text-xs text-[var(--text-primary)]">
                        {perm.userId}
                      </td>
                      <td className="px-5 py-3.5">
                        <select
                          value={perm.permission}
                          onChange={(e) =>
                            updatePermMutation.mutate({
                              userId: perm.userId,
                              permission: e.target
                                .value as RepositoryPermissionLevel,
                            })
                          }
                          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                        >
                          <option value="READ_ONLY">READ_ONLY</option>
                          <option value="READ_WRITE">READ_WRITE</option>
                          <option value="REVIEW">REVIEW</option>
                        </select>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          disabled={revokePermMutation.isPending}
                          onClick={() => revokePermMutation.mutate(perm.userId)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                          Revoke
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Edit Repository Modal */}
      <Modal
        open={editRepoOpen}
        onClose={() => setEditRepoOpen(false)}
        title="Edit Repository"
      >
        <form
          onSubmit={editRepoForm.handleSubmit((values) => {
            setModalError(null);
            editRepoMutation.mutate(values);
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
              Name *
            </label>
            <input
              type="text"
              {...editRepoForm.register("name")}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
              Description
            </label>
            <textarea
              rows={3}
              {...editRepoForm.register("description")}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setEditRepoOpen(false)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={editRepoMutation.isPending}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
            >
              {editRepoMutation.isPending && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              Save Changes
            </button>
          </div>
        </form>
      </Modal>

      {/* Create Project Modal */}
      <Modal
        open={createProjOpen}
        onClose={() => setCreateProjOpen(false)}
        title="Create Project"
        description={`Inside ${repository.name}`}
      >
        <form
          onSubmit={createProjForm.handleSubmit((values) => {
            setModalError(null);
            createProjectMutation.mutate(values);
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
              placeholder="Autonomous Drone Navigation"
              {...createProjForm.register("name")}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            />
            {createProjForm.formState.errors.name && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {createProjForm.formState.errors.name.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
              Description (optional)
            </label>
            <textarea
              rows={3}
              placeholder="Project goals and deliverables..."
              {...createProjForm.register("description")}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setCreateProjOpen(false)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createProjectMutation.isPending}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
            >
              {createProjectMutation.isPending && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              Create Project
            </button>
          </div>
        </form>
      </Modal>

      {/* Grant Permission Modal */}
      <Modal
        open={grantPermOpen}
        onClose={() => setGrantPermOpen(false)}
        title="Grant Repository Permission"
      >
        <form
          onSubmit={grantPermForm.handleSubmit((values) => {
            setModalError(null);
            grantPermMutation.mutate(values);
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
              Target User UUID *
            </label>
            <input
              type="text"
              placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
              {...grantPermForm.register("userId")}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm font-mono text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            />
            {grantPermForm.formState.errors.userId && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {grantPermForm.formState.errors.userId.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
              Permission Level *
            </label>
            <select
              {...grantPermForm.register("permission")}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            >
              <option value="READ_ONLY">READ_ONLY</option>
              <option value="READ_WRITE">READ_WRITE</option>
              <option value="REVIEW">REVIEW</option>
            </select>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setGrantPermOpen(false)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={grantPermMutation.isPending}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
            >
              {grantPermMutation.isPending && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              Grant Permission
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
