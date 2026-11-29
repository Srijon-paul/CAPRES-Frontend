import { Check, Circle, RotateCcw } from "lucide-react";
import type { SubmissionStatus } from "@/types/api";

export const SUBMISSION_STATUS_BADGE: Record<SubmissionStatus, string> = {
  DRAFT: "border-stone-300 dark:border-stone-700 bg-stone-100 dark:bg-stone-800/80 text-stone-700 dark:text-stone-300",
  SUBMITTED: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-400",
  UNDER_REVIEW: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  RETURNED: "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400",
  EVALUATED: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
};

const STEPS: Array<{ key: SubmissionStatus; label: string }> = [
  { key: "DRAFT", label: "Draft" },
  { key: "SUBMITTED", label: "Submitted" },
  { key: "UNDER_REVIEW", label: "Under Review" },
  { key: "RETURNED", label: "Returned" },
  { key: "EVALUATED", label: "Evaluated" },
];

const ORDER: Record<SubmissionStatus, number> = {
  DRAFT: 0,
  SUBMITTED: 1,
  UNDER_REVIEW: 2,
  RETURNED: 3,
  EVALUATED: 4,
};

export function SubmissionLifecycleStepper({
  status,
}: {
  status: SubmissionStatus;
}) {
  const currentIndex = ORDER[status];

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {STEPS.map((step, idx) => {
          const isCurrent = step.key === status;
          const isCompleted =
            status === "EVALUATED"
              ? step.key !== "RETURNED" && idx <= currentIndex
              : idx < currentIndex && step.key !== "RETURNED";
          const isReturnedActive = step.key === "RETURNED" && isCurrent;

          return (
            <div
              key={step.key}
              className="flex flex-1 items-center gap-2.5"
            >
              <div
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${
                  isReturnedActive
                    ? "border-rose-500 bg-rose-500/15 text-rose-600 dark:text-rose-300"
                    : isCurrent
                      ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white"
                      : isCompleted
                        ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : "border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                }`}
              >
                {isReturnedActive ? (
                  <RotateCcw className="h-3.5 w-3.5" />
                ) : isCompleted ? (
                  <Check className="h-3.5 w-3.5" />
                ) : isCurrent ? (
                  <Circle className="h-2.5 w-2.5 fill-current" />
                ) : (
                  idx + 1
                )}
              </div>
              <div className="min-w-0">
                <p
                  className={`text-xs font-semibold truncate ${
                    isReturnedActive
                      ? "text-rose-600 dark:text-rose-400"
                      : isCurrent
                        ? "text-[var(--accent-primary)]"
                        : isCompleted
                          ? "text-emerald-700 dark:text-emerald-400"
                          : "text-[var(--text-secondary)]"
                  }`}
                >
                  {step.label}
                </p>
              </div>
              {idx < STEPS.length - 1 && (
                <div className="hidden sm:block h-px flex-1 bg-[var(--border-subtle)] mx-1" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
