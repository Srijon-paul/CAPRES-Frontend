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
  ClipboardCheck,
  Edit3,
  Loader2,
  Plus,
  RotateCcw,
  Send,
  Undo2,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiClient, ApiClientError } from "@/lib/apiClient";
import { Modal } from "@/components/ui/Modal";
import {
  SUBMISSION_STATUS_BADGE,
  SubmissionLifecycleStepper,
} from "@/components/workspace/SubmissionLifecycleStepper";
import type { Submission, SubmissionAction } from "@/types/api";

const submissionDescSchema = z.object({
  description: z.string().trim().max(2000).optional(),
});

type SubmissionDescValues = z.infer<typeof submissionDescSchema>;

export function ProjectSubmissionsTab({ projectId }: { projectId: string }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isStudent = user?.role === "STUDENT";

  const [createOpen, setCreateOpen] = useState(false);
  const [editingSubmission, setEditingSubmission] = useState<Submission | null>(
    null
  );
  const [modalError, setModalError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const {
    data: submissions,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["projects", projectId, "submissions"],
    queryFn: () =>
      apiClient.get<Submission[]>(`/projects/${projectId}/submissions`),
  });

  const activeSubmission = submissions?.find((s) =>
    ["DRAFT", "SUBMITTED", "UNDER_REVIEW"].includes(s.status)
  );
  const latestSubmission = submissions?.[0];

  const form = useForm<SubmissionDescValues>({
    resolver: zodResolver(submissionDescSchema),
    defaultValues: { description: "" },
  });

  const createMutation = useMutation({
    mutationFn: (values: SubmissionDescValues) =>
      apiClient.post<Submission>(`/projects/${projectId}/submissions`, {
        ...(values.description ? { description: values.description } : {}),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["projects", projectId, "submissions"],
      });
      setFeedback({
        type: "success",
        message: "Draft submission created.",
      });
      setCreateOpen(false);
    },
    onError: (err) => {
      setModalError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to create submission draft."
      );
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      submissionId,
      description,
    }: {
      submissionId: string;
      description: string | null;
    }) =>
      apiClient.patch<Submission>(`/submissions/${submissionId}`, {
        description,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["projects", projectId, "submissions"],
      });
      setFeedback({
        type: "success",
        message: "Draft description updated.",
      });
      setEditingSubmission(null);
    },
    onError: (err) => {
      setModalError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to update submission."
      );
    },
  });

  const transitionMutation = useMutation({
    mutationFn: ({
      submissionId,
      action,
    }: {
      submissionId: string;
      action: SubmissionAction;
    }) =>
      apiClient.post<Submission>(`/submissions/${submissionId}/transition`, {
        action,
      }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({
        queryKey: ["projects", projectId, "submissions"],
      });
      setFeedback({
        type: "success",
        message: `Submission transitioned to ${updated.status}.`,
      });
    },
    onError: (err) => {
      setFeedback({
        type: "error",
        message:
          err instanceof ApiClientError
            ? err.message
            : "Failed to transition submission.",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="h-40 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
    );
  }

  if (isError) {
    return (
      <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm text-rose-700 dark:text-rose-300 flex items-center gap-2.5">
        <AlertCircle className="h-5 w-5 shrink-0" />
        <span>
          {error instanceof ApiClientError
            ? error.message
            : "Failed to load submissions."}
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            Submissions &amp; Lifecycle
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Track project deliverables from DRAFT through faculty evaluation.
          </p>
        </div>

        {isStudent && !activeSubmission && (
          <button
            type="button"
            onClick={() => {
              setModalError(null);
              form.reset({ description: "" });
              setCreateOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] cursor-pointer self-start"
          >
            <Plus className="h-4 w-4" />
            Create Draft Submission
          </button>
        )}
      </div>

      {feedback && (
        <div
          className={`flex items-start justify-between gap-3 rounded-xl border p-4 text-sm ${
            feedback.type === "success"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
          }`}
        >
          <div className="flex items-start gap-2">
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

      {latestSubmission && (
        <div className="space-y-3">
          <SubmissionLifecycleStepper status={latestSubmission.status} />

          {/* Student Quick Actions on Latest Submission */}
          {isStudent && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <div className="text-sm text-[var(--text-secondary)]">
                <span className="font-semibold text-[var(--text-primary)]">Current Submission:</span>{" "}
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                    SUBMISSION_STATUS_BADGE[latestSubmission.status]
                  }`}
                >
                  {latestSubmission.status}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {latestSubmission.status === "DRAFT" && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setModalError(null);
                        form.reset({
                          description: latestSubmission.description || "",
                        });
                        setEditingSubmission(latestSubmission);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit Draft
                    </button>
                    <button
                      type="button"
                      disabled={transitionMutation.isPending}
                      onClick={() =>
                        transitionMutation.mutate({
                          submissionId: latestSubmission.id,
                          action: "SUBMIT",
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Submit for Review
                    </button>
                  </>
                )}

                {latestSubmission.status === "SUBMITTED" && (
                  <button
                    type="button"
                    disabled={transitionMutation.isPending}
                    onClick={() =>
                      transitionMutation.mutate({
                        submissionId: latestSubmission.id,
                        action: "WITHDRAW",
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 disabled:opacity-60 cursor-pointer"
                  >
                    <Undo2 className="h-3.5 w-3.5" />
                    Withdraw to Draft
                  </button>
                )}

                {latestSubmission.status === "RETURNED" && (
                  <button
                    type="button"
                    disabled={transitionMutation.isPending}
                    onClick={() =>
                      transitionMutation.mutate({
                        submissionId: latestSubmission.id,
                        action: "REDRAFT",
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Redraft Submission
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {(!submissions || submissions.length === 0) ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
            <ClipboardCheck className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-[var(--text-primary)]">
            No submissions yet
          </h3>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {isStudent
              ? "Add at least one file metadata record to your project, then create a draft submission."
              : "Student submissions for this project will appear here once created."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {submissions.map((sub) => (
            <div
              key={sub.id}
              className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      SUBMISSION_STATUS_BADGE[sub.status]
                    }`}
                  >
                    {sub.status}
                  </span>
                  <span className="text-xs text-[var(--text-secondary)] font-mono">
                    #{sub.id.slice(0, 8)}
                  </span>
                  <span className="text-xs text-[var(--text-secondary)]">
                    Created {new Date(sub.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="text-sm text-[var(--text-primary)]">
                  {sub.description || "No submission description provided."}
                </p>
              </div>

              <Link
                to={`/submissions/${sub.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--accent-primary)]/30 bg-[var(--accent-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-primary)] hover:opacity-90 transition-colors self-start sm:self-auto shrink-0"
              >
                Open Submission &amp; Reviews
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Draft Modal */}
      <Modal
        open={createOpen || Boolean(editingSubmission)}
        onClose={() => {
          setCreateOpen(false);
          setEditingSubmission(null);
        }}
        title={
          editingSubmission
            ? "Edit Draft Description"
            : "Create Draft Submission"
        }
      >
        <form
          onSubmit={form.handleSubmit((values) => {
            setModalError(null);
            if (editingSubmission) {
              updateMutation.mutate({
                submissionId: editingSubmission.id,
                description: values.description || null,
              });
            } else {
              createMutation.mutate(values);
            }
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
              Submission Notes / Summary (optional)
            </label>
            <textarea
              rows={4}
              placeholder="Milestone 1 deliverables ready for review..."
              {...form.register("description")}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => {
                setCreateOpen(false);
                setEditingSubmission(null);
              }}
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
              {editingSubmission ? "Save Draft" : "Create Draft"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
