import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertCircle,
  Bell,
  Check,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Megaphone,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiClient, ApiClientError } from "@/lib/apiClient";
import { Modal } from "@/components/ui/Modal";
import type {
  CreateNotificationPayload,
  Department,
  NotificationFeedData,
  NotificationItem,
  Repository,
} from "@/types/api";

const SCOPE_BADGE: Record<NotificationItem["targetType"], string> = {
  PLATFORM: "border-purple-500/30 bg-purple-500/10 text-purple-700 dark:text-purple-300",
  INSTITUTION: "border-orange-500/30 bg-orange-500/10 text-orange-700 dark:text-orange-300",
  DEPARTMENT: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-400",
  DIRECT: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
};

const publishSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  description: z.string().trim().min(1, "Message is required").max(2000),
  targetType: z.enum(["PLATFORM", "INSTITUTION", "DEPARTMENT"]),
  institutionId: z.string().trim().optional(),
  departmentId: z.string().trim().optional(),
  resourceLink: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || z.string().url().safeParse(val).success,
      "Resource link must be a valid URL"
    ),
});

type PublishFormValues = z.infer<typeof publishSchema>;

export function resolveSpaRouteFromResourceLink(
  resourceLink: string | null
): string | null {
  if (!resourceLink) return null;
  try {
    const pathname = resourceLink.startsWith("http")
      ? new URL(resourceLink).pathname
      : resourceLink;
    return pathname.replace(/^\/api\/v1/, "") || "/";
  } catch {
    return resourceLink.replace(/^\/api\/v1/, "") || "/";
  }
}

export function NotificationsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const canPublish =
    user?.role === "SUPER_ADMIN" ||
    user?.role === "INSTITUTION_ADMIN" ||
    user?.role === "DEPARTMENT_ADMIN";

  const [publishOpen, setPublishOpen] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const {
    data,
    isLoading,
    isError,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ["notifications", "feed"],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({ limit: "20" });
      if (pageParam) params.set("cursor", pageParam);
      return apiClient.get<NotificationFeedData>(
        `/notifications?${params.toString()}`
      );
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });

  const { data: departments } = useQuery({
    queryKey: ["departments"],
    queryFn: () => apiClient.get<Department[]>("/departments"),
    enabled: user?.role === "INSTITUTION_ADMIN" && publishOpen,
  });

  const { data: repositories } = useQuery({
    queryKey: ["repositories"],
    queryFn: () => apiClient.get<Repository[]>("/repositories"),
    enabled: user?.role === "DEPARTMENT_ADMIN" && publishOpen,
  });

  const inferredDeptId = repositories?.[0]?.departmentId || "";

  const form = useForm<PublishFormValues>({
    resolver: zodResolver(publishSchema),
    defaultValues: {
      title: "",
      description: "",
      targetType:
        user?.role === "SUPER_ADMIN"
          ? "PLATFORM"
          : user?.role === "INSTITUTION_ADMIN"
            ? "INSTITUTION"
            : "DEPARTMENT",
      institutionId: user?.institutionId || "",
      departmentId: "",
      resourceLink: "",
    },
  });

  const watchedTargetType = form.watch("targetType");

  const markReadMutation = useMutation({
    mutationFn: (notificationId: string) =>
      apiClient.patch(`/notifications/${notificationId}/read`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const publishMutation = useMutation({
    mutationFn: (values: PublishFormValues) => {
      const payload: CreateNotificationPayload = {
        title: values.title,
        description: values.description,
        targetType: values.targetType,
        ...(values.resourceLink ? { resourceLink: values.resourceLink } : {}),
      };

      if (values.targetType === "INSTITUTION") {
        payload.institutionId =
          user?.role === "INSTITUTION_ADMIN"
            ? user.institutionId
            : values.institutionId || null;
      }

      if (values.targetType === "DEPARTMENT") {
        payload.institutionId =
          user?.role === "SUPER_ADMIN"
            ? values.institutionId || null
            : user?.institutionId || null;
        payload.departmentId = values.departmentId || null;
      }

      return apiClient.post("/notifications", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      setFeedback("Notification published successfully.");
      setPublishOpen(false);
    },
    onError: (err) => {
      setModalError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to publish notification."
      );
    },
  });

  const allNotifications =
    data?.pages.flatMap((page) => page.notifications) ?? [];

  const openPublishModal = () => {
    setModalError(null);
    form.reset({
      title: "",
      description: "",
      targetType:
        user?.role === "SUPER_ADMIN"
          ? "PLATFORM"
          : user?.role === "INSTITUTION_ADMIN"
            ? "INSTITUTION"
            : "DEPARTMENT",
      institutionId: user?.institutionId || "",
      departmentId:
        user?.role === "DEPARTMENT_ADMIN" ? inferredDeptId : "",
      resourceLink: "",
    });
    setPublishOpen(true);
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Notifications</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Stay updated on workflow transitions, faculty evaluations, and
            institutional announcements.
          </p>
        </div>

        {canPublish && (
          <button
            type="button"
            onClick={openPublishModal}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] cursor-pointer self-start sm:self-auto"
          >
            <Megaphone className="h-4 w-4" />
            Publish Notification
          </button>
        )}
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
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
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
              : "Failed to load notifications."}
          </span>
        </div>
      )}

      {!isLoading && !isError && allNotifications.length === 0 && (
        <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
            <Bell className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-[var(--text-primary)]">
            You&apos;re all caught up
          </h3>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            New announcements and submission workflow alerts will appear here.
          </p>
        </div>
      )}

      {!isLoading && !isError && allNotifications.length > 0 && (
        <div className="space-y-3">
          {allNotifications.map((item) => {
            const isUnread = item.readAt === null;
            const targetRoute = resolveSpaRouteFromResourceLink(
              item.resourceLink
            );

            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-5 transition-all ${
                  isUnread
                    ? "border-[var(--accent-primary)]/40 bg-[var(--accent-soft)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                }`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {isUnread && (
                        <span
                          className="h-2.5 w-2.5 rounded-full bg-[var(--accent-primary)]"
                          title="Unread"
                        />
                      )}
                      <h3 className="text-base font-semibold text-[var(--text-primary)]">
                        {item.title}
                      </h3>
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                          SCOPE_BADGE[item.targetType]
                        }`}
                      >
                        {item.targetType}
                      </span>
                    </div>
                    <p className="text-sm text-[var(--text-secondary)]">{item.description}</p>
                    <p className="text-xs text-[var(--text-secondary)]/80">
                      {new Date(item.createdAt).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {targetRoute && (
                      <button
                        type="button"
                        onClick={() => {
                          if (isUnread) {
                            markReadMutation.mutate(item.id);
                          }
                          navigate(targetRoute);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--accent-primary)]/30 bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:opacity-90 cursor-pointer"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Open Resource
                      </button>
                    )}

                    {isUnread && (
                      <button
                        type="button"
                        disabled={markReadMutation.isPending}
                        onClick={() => markReadMutation.mutate(item.id)}
                        className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        Mark as read
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {hasNextPage && (
            <div className="pt-2 text-center">
              <button
                type="button"
                disabled={isFetchingNextPage}
                onClick={() => fetchNextPage()}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-60 cursor-pointer"
              >
                {isFetchingNextPage && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                Load More Notifications
              </button>
            </div>
          )}
        </div>
      )}

      {/* Publish Notification Modal */}
      <Modal
        open={publishOpen}
        onClose={() => setPublishOpen(false)}
        title="Publish Notification"
        description="Broadcast an announcement within your authorized scope."
      >
        <form
          onSubmit={form.handleSubmit((values) => {
            setModalError(null);
            publishMutation.mutate(values);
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
              Target Scope *
            </label>
            <select
              {...form.register("targetType")}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            >
              {user?.role === "SUPER_ADMIN" && (
                <option value="PLATFORM">PLATFORM</option>
              )}
              {(user?.role === "SUPER_ADMIN" ||
                user?.role === "INSTITUTION_ADMIN") && (
                <option value="INSTITUTION">INSTITUTION</option>
              )}
              <option value="DEPARTMENT">DEPARTMENT</option>
            </select>
          </div>

          {user?.role === "SUPER_ADMIN" &&
            (watchedTargetType === "INSTITUTION" ||
              watchedTargetType === "DEPARTMENT") && (
              <div>
                <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
                  Institution ID *
                </label>
                <input
                  type="text"
                  placeholder="UUID of target institution"
                  {...form.register("institutionId")}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm font-mono text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
                />
              </div>
            )}

          {watchedTargetType === "DEPARTMENT" && (
            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
                Department *
              </label>
              {user?.role === "INSTITUTION_ADMIN" && departments ? (
                <select
                  {...form.register("departmentId")}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
                >
                  <option value="">-- Select Department --</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  placeholder="UUID of target department"
                  {...form.register("departmentId")}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm font-mono text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
                />
              )}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
              Title *
            </label>
            <input
              type="text"
              placeholder="Milestone 2 Submission Deadline"
              {...form.register("title")}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            />
            {form.formState.errors.title && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {form.formState.errors.title.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
              Message *
            </label>
            <textarea
              rows={3}
              placeholder="Please ensure all project metadata is finalized before Friday."
              {...form.register("description")}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            />
            {form.formState.errors.description && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {form.formState.errors.description.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
              Resource Link URL (optional)
            </label>
            <input
              type="url"
              placeholder="http://localhost:3000/projects"
              {...form.register("resourceLink")}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            />
            {form.formState.errors.resourceLink && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {form.formState.errors.resourceLink.message}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setPublishOpen(false)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={publishMutation.isPending}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
            >
              {publishMutation.isPending && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              Publish
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
