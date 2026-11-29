import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  Globe,
  Loader2,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  UserPlus,
  XCircle,
} from "lucide-react";
import { apiClient, ApiClientError } from "@/lib/apiClient";
import { Modal } from "@/components/ui/Modal";
import type { InstitutionVerification } from "@/types/api";

const decisionSchema = z.object({
  description: z.string().trim().optional(),
});

const provisionAdminSchema = z.object({
  institutionId: z.string().uuid("Valid institution UUID is required"),
  name: z.string().trim().min(1, "Name is required"),
  email: z.string().trim().email("Valid email is required"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

type DecisionFormValues = z.infer<typeof decisionSchema>;
type ProvisionAdminFormValues = z.infer<typeof provisionAdminSchema>;

interface ApprovedInstitutionEntry {
  institutionId: string;
  name: string;
}

export function VerificationsPage() {
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [decisionTarget, setDecisionTarget] = useState<{
    verification: InstitutionVerification;
    action: "approve" | "reject";
  } | null>(null);

  const [approvedInstitutions, setApprovedInstitutions] = useState<
    ApprovedInstitutionEntry[]
  >([]);

  const [provisionTarget, setProvisionTarget] = useState<{
    institutionId: string;
    institutionName?: string;
  } | null>(null);

  const {
    data: verifications,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["institutions", "verifications", "pending"],
    queryFn: () =>
      apiClient.get<InstitutionVerification[]>(
        "/institutions/verifications/pending"
      ),
  });

  const decisionForm = useForm<DecisionFormValues>({
    resolver: zodResolver(decisionSchema),
    defaultValues: { description: "" },
  });

  const provisionForm = useForm<ProvisionAdminFormValues>({
    resolver: zodResolver(provisionAdminSchema),
    defaultValues: {
      institutionId: "",
      name: "",
      email: "",
      password: "",
    },
  });

  const [decisionError, setDecisionError] = useState<string | null>(null);
  const [provisionError, setProvisionError] = useState<string | null>(null);

  const decideMutation = useMutation({
    mutationFn: ({
      verificationId,
      action,
      description,
    }: {
      verificationId: string;
      action: "approve" | "reject";
      description?: string;
    }) =>
      apiClient.patch<InstitutionVerification>(
        `/institutions/verifications/${verificationId}/${action}`,
        description ? { description } : {}
      ),
    onSuccess: (updated, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["institutions", "verifications", "pending"],
      });
      const instName =
        decisionTarget?.verification.institution?.name || updated.institutionId;

      if (variables.action === "approve") {
        setApprovedInstitutions((prev) => [
          { institutionId: updated.institutionId, name: instName },
          ...prev.filter((item) => item.institutionId !== updated.institutionId),
        ]);
        setFeedback({
          type: "success",
          message: `Approved "${instName}". You can now provision its Institution Admin.`,
        });
      } else {
        setFeedback({
          type: "success",
          message: `Rejected verification for "${instName}".`,
        });
      }

      setDecisionTarget(null);
      decisionForm.reset();
    },
    onError: (err) => {
      setDecisionError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to process verification decision."
      );
    },
  });

  const provisionMutation = useMutation({
    mutationFn: (values: ProvisionAdminFormValues) =>
      apiClient.post(`/institutions/${values.institutionId}/admin`, {
        name: values.name,
        email: values.email,
        password: values.password,
      }),
    onSuccess: (_data, variables) => {
      setApprovedInstitutions((prev) =>
        prev.filter((item) => item.institutionId !== variables.institutionId)
      );
      setFeedback({
        type: "success",
        message: `Provisioned Institution Admin (${variables.email}) successfully.`,
      });
      setProvisionTarget(null);
      provisionForm.reset();
    },
    onError: (err) => {
      setProvisionError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to provision institution administrator."
      );
    },
  });

  const openDecisionModal = (
    verification: InstitutionVerification,
    action: "approve" | "reject"
  ) => {
    setDecisionError(null);
    decisionForm.reset({ description: "" });
    setDecisionTarget({ verification, action });
  };

  const openProvisionModal = (
    institutionId = "",
    institutionName?: string
  ) => {
    setProvisionError(null);
    provisionForm.reset({
      institutionId,
      name: "",
      email: "",
      password: "",
    });
    setProvisionTarget({ institutionId, institutionName });
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            Institution Verifications
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Review pending institution onboarding requests and provision initial
            administrators.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openProvisionModal("")}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] cursor-pointer self-start sm:self-auto"
        >
          <UserPlus className="h-4 w-4" />
          Provision Admin by ID
        </button>
      </div>

      {/* Feedback Banner */}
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

      {/* Recently Approved Institutions Ready for Admin Provisioning */}
      {approvedInstitutions.length > 0 && (
        <div className="rounded-2xl border border-[var(--accent-primary)]/30 bg-[var(--accent-soft)] p-5">
          <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[var(--accent-primary)]" />
            Recently Approved — Ready for Admin Provisioning
          </h2>
          <div className="mt-3 space-y-2">
            {approvedInstitutions.map((item) => (
              <div
                key={item.institutionId}
                className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-4 py-3"
              >
                <div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    {item.name}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] font-mono">
                    ID: {item.institutionId}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    openProvisionModal(item.institutionId, item.name)
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] cursor-pointer"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Provision Institution Admin
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Loading Skeleton */}
      {isLoading && (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-36 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
            />
          ))}
        </div>
      )}

      {/* Error State */}
      {isError && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-700 dark:text-rose-300 flex items-center gap-2.5">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>
            {error instanceof ApiClientError
              ? error.message
              : "Failed to load pending verifications."}
          </span>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !isError && verifications?.length === 0 && (
        <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-[var(--text-primary)]">
            No pending verifications
          </h3>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            All institution registration requests have been reviewed.
          </p>
        </div>
      )}

      {/* Pending Verifications List */}
      {!isLoading && !isError && verifications && verifications.length > 0 && (
        <div className="space-y-4">
          {verifications.map((item) => {
            const inst = item.institution;
            return (
              <div
                key={item.id}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                        <Building2 className="h-4 w-4" />
                      </div>
                      <div>
                        <h3 className="text-base font-semibold text-[var(--text-primary)]">
                          {inst?.name || "Unnamed Institution"}
                        </h3>
                        <p className="text-xs text-[var(--text-secondary)] font-mono">
                          Institution ID: {item.institutionId}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
                        <Clock className="h-3 w-3" />
                        {item.status}
                      </span>
                    </div>

                    {inst && (
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 text-sm text-[var(--text-secondary)] pt-1">
                        <div className="flex items-center gap-2">
                          <Mail className="h-4 w-4 opacity-70 shrink-0" />
                          <span className="truncate">{inst.email}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Phone className="h-4 w-4 opacity-70 shrink-0" />
                          <span>{inst.phoneNumber}</span>
                        </div>
                        {inst.website && (
                          <div className="flex items-center gap-2">
                            <Globe className="h-4 w-4 opacity-70 shrink-0" />
                            <a
                              href={inst.website}
                              target="_blank"
                              rel="noreferrer"
                              className="truncate text-[var(--accent-primary)] hover:underline"
                            >
                              {inst.website}
                            </a>
                          </div>
                        )}
                        <div className="flex items-start gap-2 sm:col-span-2 lg:col-span-3">
                          <MapPin className="h-4 w-4 opacity-70 mt-0.5 shrink-0" />
                          <span>
                            {inst.addressLine1}
                            {inst.addressLine2 ? `, ${inst.addressLine2}` : ""},{" "}
                            {inst.district}, {inst.state} — {inst.postalCode}
                          </span>
                        </div>
                      </div>
                    )}

                    <p className="text-xs text-[var(--text-secondary)]">
                      Submitted:{" "}
                      {new Date(item.createdAt).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openDecisionModal(item, "reject")}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-sm font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-500/20 transition-colors cursor-pointer"
                    >
                      <XCircle className="h-4 w-4" />
                      Reject
                    </button>
                    <button
                      type="button"
                      onClick={() => openDecisionModal(item, "approve")}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500 transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Approve
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Approve / Reject Modal */}
      <Modal
        open={Boolean(decisionTarget)}
        onClose={() => setDecisionTarget(null)}
        title={
          decisionTarget?.action === "approve"
            ? "Approve Institution Verification"
            : "Reject Institution Verification"
        }
        description={decisionTarget?.verification.institution?.name}
      >
        <form
          onSubmit={decisionForm.handleSubmit((values) => {
            if (!decisionTarget) return;
            setDecisionError(null);
            decideMutation.mutate({
              verificationId: decisionTarget.verification.id,
              action: decisionTarget.action,
              description: values.description || undefined,
            });
          })}
          className="space-y-4"
        >
          {decisionError && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-700 dark:text-rose-300">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{decisionError}</span>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
              Review Notes (optional)
            </label>
            <textarea
              rows={3}
              placeholder={
                decisionTarget?.action === "approve"
                  ? "Verified institutional credentials..."
                  : "Reason for rejection..."
              }
              {...decisionForm.register("description")}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setDecisionTarget(null)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={decideMutation.isPending}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 cursor-pointer ${
                decisionTarget?.action === "approve"
                  ? "bg-emerald-600 hover:bg-emerald-500"
                  : "bg-rose-600 hover:bg-rose-500"
              }`}
            >
              {decideMutation.isPending && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              {decisionTarget?.action === "approve"
                ? "Confirm Approval"
                : "Confirm Rejection"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Provision Institution Admin Modal */}
      <Modal
        open={Boolean(provisionTarget)}
        onClose={() => setProvisionTarget(null)}
        title="Provision Institution Admin"
        description={
          provisionTarget?.institutionName
            ? `Create initial administrator for ${provisionTarget.institutionName}`
            : "Create the initial INSTITUTION_ADMIN account for an active institution."
        }
      >
        <form
          onSubmit={provisionForm.handleSubmit((values) => {
            setProvisionError(null);
            provisionMutation.mutate(values);
          })}
          className="space-y-4"
        >
          {provisionError && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-700 dark:text-rose-300">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{provisionError}</span>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
              Institution ID *
            </label>
            <input
              type="text"
              placeholder="UUID of active institution"
              {...provisionForm.register("institutionId")}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm font-mono text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            />
            {provisionForm.formState.errors.institutionId && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {provisionForm.formState.errors.institutionId.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
              Admin Full Name *
            </label>
            <input
              type="text"
              placeholder="Dr. Ananya Sen"
              {...provisionForm.register("name")}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            />
            {provisionForm.formState.errors.name && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {provisionForm.formState.errors.name.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
              Admin Email *
            </label>
            <input
              type="email"
              placeholder="dean@university.edu"
              {...provisionForm.register("email")}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            />
            {provisionForm.formState.errors.email && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {provisionForm.formState.errors.email.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
              Initial Password (min 8 characters) *
            </label>
            <input
              type="password"
              placeholder="Minimum 8 characters"
              {...provisionForm.register("password")}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            />
            {provisionForm.formState.errors.password && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {provisionForm.formState.errors.password.message}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setProvisionTarget(null)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={provisionMutation.isPending}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
            >
              {provisionMutation.isPending && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              Provision Admin
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
