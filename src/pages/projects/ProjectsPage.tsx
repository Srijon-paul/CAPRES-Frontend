import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, ArrowRight, BookOpen } from "lucide-react";
import { apiClient, ApiClientError } from "@/lib/apiClient";
import { EmptyStateIllustration } from "@/components/illustrations/CapresIllustrations";
import type { Project } from "@/types/api";

export function ProjectsPage() {
  const {
    data: projects,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["projects"],
    queryFn: () => apiClient.get<Project[]>("/projects"),
  });

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Projects</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Browse all accessible academic projects, manage project folders and
          file metadata, and track submissions.
        </p>
      </div>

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
              : "Failed to load projects."}
          </span>
        </div>
      )}

      {!isLoading && !isError && projects?.length === 0 && (
        <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-12 text-center">
          <EmptyStateIllustration className="w-28 h-24 mx-auto text-[var(--text-primary)]" />
          <h3 className="mt-4 text-base font-semibold text-[var(--text-primary)]">
            No accessible projects
          </h3>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Projects created in your repositories or assigned to you will appear
            here.
          </p>
        </div>
      )}

      {!isLoading && !isError && projects && projects.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <Link
              key={project.id}
              to={`/projects/${project.id}`}
              className="group flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 hover:border-[var(--accent-primary)]/50 hover:-translate-y-0.5 transition-all"
            >
              <div>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)] group-hover:bg-[var(--accent-primary)] group-hover:text-white transition-all">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-semibold text-[var(--text-primary)] truncate">
                    {project.name}
                  </h3>
                </div>
                <p className="mt-3 text-sm text-[var(--text-secondary)] line-clamp-2">
                  {project.description || "No description provided."}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-secondary)]">
                <span className="font-mono">
                  Repo: {project.repositoryId.slice(0, 8)}...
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
    </div>
  );
}
