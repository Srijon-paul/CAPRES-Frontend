import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertCircle,
  ArrowLeft,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  Info,
  Loader2,
  Play,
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
import type { Review, Submission, SubmissionAction } from "@/types/api";

const reviewSchema = z
  .object({
    score: z.coerce
      .number()
      .int("Score must be an integer")
      .min(0, "Score must be >= 0"),
    maxScore: z.coerce
      .number()
      .int("Max score must be an integer")
      .positive("Max score must be > 0"),
    description: z.string().trim().max(2000).optional(),
  })
  .refine((data) => data.score <= data.maxScore, {
    message: "Score cannot exceed max score",
    path: ["score"],
  });

const editDraftSchema = z.object({
  description: z.string().trim().max(2000).optional(),
});

type ReviewFormValues = z.infer<typeof reviewSchema>;
type EditDraftValues = z.infer<typeof editDraftSchema>;

export function SubmissionDetailPage() {
  const { submissionId = "" } = useParams<{ submissionId: string }>();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const isStudent = user?.role === "STUDENT";
  const isReviewerRole =
    user?.role === "FACULTY" || user?.role === "DEPARTMENT_ADMIN";

  const [editDraftOpen, setEditDraftOpen] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const {
    data: submission,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["submissions", submissionId],
    queryFn: () =>
      apiClient.get<Submission>(`/submissions/${submissionId}`),
    enabled: Boolean(submissionId),
  });

  const { data: reviews, isLoading: reviewsLoading } = useQuery({
    queryKey: ["submissions", submissionId, "reviews"],
    queryFn: () =>
      apiClient.get<Review[]>(`/submissions/${submissionId}/reviews`),
    enabled: Boolean(submissionId),
  });

  const reviewForm = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { score: 0, maxScore: 100, description: "" },
  });

  const draftForm = useForm<EditDraftValues>({
    resolver: zodResolver(editDraftSchema),
    defaultValues: { description: "" },
  });

  const transitionMutation = useMutation({
    mutationFn: (action: SubmissionAction) =>
      apiClient.post<Submission>(`/submissions/${submissionId}/transition`, {
        action,
      }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({
        queryKey: ["submissions", submissionId],
      });
      queryClient.invalidateQueries({
        queryKey: ["projects", updated.projectId, "submissions"],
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

  const updateDraftMutation = useMutation({
    mutationFn: (values: EditDraftValues) =>
      apiClient.patch<Submission>(`/submissions/${submissionId}`, {
        description: values.description || null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["submissions", submissionId],
      });
      setFeedback({
        type: "success",
        message: "Draft description updated.",
      });
      setEditDraftOpen(false);
    },
    onError: (err) => {
      setDraftError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to update draft."
      );
    },
  });

  const createReviewMutation = useMutation({
    mutationFn: (values: ReviewFormValues) =>
      apiClient.post<Review>(`/submissions/${submissionId}/reviews`, {
        score: values.score,
        maxScore: values.maxScore,
        ...(values.description ? { description: values.description } : {}),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["submissions", submissionId, "reviews"],
      });
      reviewForm.reset({ score: 0, maxScore: 100, description: "" });
      setFeedback({
        type: "success",
        message:
          "Review submitted! Remember to click 'Finalize & Evaluate' when all reviews are complete.",
      });
    },
    onError: (err) => {
      setReviewError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to submit review."
      );
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-32 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
        <div className="h-64 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
      </div>
    );
  }

  if (isError || !submission) {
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
              : "Submission not found."}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      <Link
        to={`/projects/${submission.projectId}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Project Workspace
      </Link>

      {/* Submission Header */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold text-[var(--text-primary)]">
                Submission #{submission.id.slice(0, 8)}
              </h1>
              <span
                className={`inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-semibold ${
                  SUBMISSION_STATUS_BADGE[submission.status]
                }`}
              >
                {submission.status}
              </span>
            </div>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              {submission.description || "No submission description provided."}
            </p>
            <p className="mt-2 text-xs text-[var(--text-secondary)]/80">
              Created {new Date(submission.createdAt).toLocaleString()} • Last
              updated {new Date(submission.updatedAt).toLocaleString()}
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isStudent && submission.status === "DRAFT" && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setDraftError(null);
                    draftForm.reset({
                      description: submission.description || "",
                    });
                    setEditDraftOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit Draft
                </button>
                <button
                  type="button"
                  disabled={transitionMutation.isPending}
                  onClick={() => transitionMutation.mutate("SUBMIT")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  Submit for Review
                </button>
              </>
            )}

            {isStudent && submission.status === "SUBMITTED" && (
              <button
                type="button"
                disabled={transitionMutation.isPending}
                onClick={() => transitionMutation.mutate("WITHDRAW")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 disabled:opacity-60 cursor-pointer"
              >
                <Undo2 className="h-3.5 w-3.5" />
                Withdraw to Draft
              </button>
            )}

            {isStudent && submission.status === "RETURNED" && (
              <button
                type="button"
                disabled={transitionMutation.isPending}
                onClick={() => transitionMutation.mutate("REDRAFT")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Redraft Submission
              </button>
            )}

            {isReviewerRole && submission.status === "SUBMITTED" && (
              <button
                type="button"
                disabled={transitionMutation.isPending}
                onClick={() => transitionMutation.mutate("BEGIN_REVIEW")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
              >
                <Play className="h-3.5 w-3.5" />
                Begin Review
              </button>
            )}

            {isReviewerRole && submission.status === "UNDER_REVIEW" && (
              <>
                <button
                  type="button"
                  disabled={transitionMutation.isPending}
                  onClick={() => transitionMutation.mutate("RETURN")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-500/20 disabled:opacity-60 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Return for Revision
                </button>
                <button
                  type="button"
                  disabled={transitionMutation.isPending}
                  onClick={() => transitionMutation.mutate("EVALUATE")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60 cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Finalize &amp; Evaluate
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 5-Stage Lifecycle Stepper */}
      <SubmissionLifecycleStepper status={submission.status} />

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

      {/* Faculty Review Form (UNDER_REVIEW) */}
      {isReviewerRole && submission.status === "UNDER_REVIEW" && (
        <div className="rounded-2xl border border-[var(--accent-primary)]/30 bg-[var(--bg-surface)] p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)] shrink-0">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                Submit Faculty Review
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5 flex items-center gap-1.5">
                <Info className="h-3.5 w-3.5 text-[var(--accent-primary)] shrink-0" />
                Submitting a review records your score; clicking{" "}
                <strong className="text-[var(--text-primary)]">Finalize &amp; Evaluate</strong> closes the submission
                lifecycle.
              </p>
            </div>
          </div>

          {reviewError && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-sm text-rose-700 dark:text-rose-300">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{reviewError}</span>
            </div>
          )}

          <form
            onSubmit={reviewForm.handleSubmit((values) => {
              setReviewError(null);
              createReviewMutation.mutate(values);
            })}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
                  Score *
                </label>
                <input
                  type="number"
                  {...reviewForm.register("score")}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
                />
                {reviewForm.formState.errors.score && (
                  <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                    {reviewForm.formState.errors.score.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
                  Max Score *
                </label>
                <input
                  type="number"
                  {...reviewForm.register("maxScore")}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
                />
                {reviewForm.formState.errors.maxScore && (
                  <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                    {reviewForm.formState.errors.maxScore.message}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
                Evaluation Feedback (optional)
              </label>
              <textarea
                rows={3}
                placeholder="Well-structured documentation and clean architecture..."
                {...reviewForm.register("description")}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={createReviewMutation.isPending}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
              >
                {createReviewMutation.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                Submit Review
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Existing Reviews List */}
      <div className="space-y-3">
        <h2 className="text-lg font-semibold text-[var(--text-primary)] flex items-center gap-2">
          <ClipboardCheck className="h-5 w-5 text-[var(--accent-primary)]" />
          Faculty Reviews ({reviews?.length ?? 0})
        </h2>

        {reviewsLoading ? (
          <div className="h-28 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
        ) : !reviews || reviews.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--text-secondary)]">
            No reviews have been recorded for this submission yet.
          </div>
        ) : (
          <div className="space-y-3">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex items-center rounded-xl border border-[var(--accent-primary)]/30 bg-[var(--accent-soft)] px-3 py-1 text-sm font-bold text-[var(--accent-primary)]">
                      {rev.score} / {rev.maxScore}
                    </span>
                    <span className="text-xs text-[var(--text-secondary)] font-mono">
                      Reviewer: {rev.reviewedBy.slice(0, 8)}...
                    </span>
                  </div>
                  <span className="text-xs text-[var(--text-secondary)]">
                    {new Date(rev.createdAt).toLocaleString()}
                  </span>
                </div>
                {rev.description && (
                  <p className="mt-3 text-sm text-[var(--text-primary)] leading-relaxed">
                    {rev.description}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Draft Modal */}
      <Modal
        open={editDraftOpen}
        onClose={() => setEditDraftOpen(false)}
        title="Edit Draft Description"
      >
        <form
          onSubmit={draftForm.handleSubmit((values) => {
            setDraftError(null);
            updateDraftMutation.mutate(values);
          })}
          className="space-y-4"
        >
          {draftError && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-700 dark:text-rose-300">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{draftError}</span>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
              Description
            </label>
            <textarea
              rows={4}
              {...draftForm.register("description")}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setEditDraftOpen(false)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={updateDraftMutation.isPending}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
            >
              {updateDraftMutation.isPending && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              Save Draft
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
