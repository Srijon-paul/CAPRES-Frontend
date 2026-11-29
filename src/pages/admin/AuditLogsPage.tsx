import { useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ClipboardList,
  Code2,
  Loader2,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiClient, ApiClientError } from "@/lib/apiClient";
import { Modal } from "@/components/ui/Modal";
import type {
  AuditEvent,
  AuditLogPageData,
  AuditLogRecord,
} from "@/types/api";

const EVENT_BADGE: Record<AuditEvent, string> = {
  CREATE: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  UPDATE: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-400",
  DELETE: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  LOGIN: "border-orange-500/30 bg-orange-500/10 text-orange-700 dark:text-orange-400",
  FAILURE: "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400",
};

export function AuditLogsPage() {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === "SUPER_ADMIN";

  const [filters, setFilters] = useState({
    event: "",
    actorId: "",
    action: "",
    institutionId: "",
    startDate: "",
    endDate: "",
  });

  const [selectedRecord, setSelectedRecord] = useState<AuditLogRecord | null>(
    null
  );

  const {
    data,
    isLoading,
    isError,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ["audit-logs", filters],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({ limit: "20" });
      if (pageParam) params.set("cursor", pageParam);
      if (filters.event) params.set("event", filters.event);
      if (filters.actorId.trim())
        params.set("actorId", filters.actorId.trim());
      if (filters.action.trim()) params.set("action", filters.action.trim());
      if (isSuperAdmin && filters.institutionId.trim()) {
        params.set("institutionId", filters.institutionId.trim());
      }
      if (filters.startDate) {
        params.set(
          "startDate",
          new Date(`${filters.startDate}T00:00:00.000Z`).toISOString()
        );
      }
      if (filters.endDate) {
        params.set(
          "endDate",
          new Date(`${filters.endDate}T23:59:59.999Z`).toISOString()
        );
      }
      return apiClient.get<AuditLogPageData>(
        `/audit-logs?${params.toString()}`
      );
    },
    getNextPageParam: (lastPage) =>
      lastPage.pageInfo.nextCursor ?? undefined,
  });

  const records = data?.pages.flatMap((page) => page.records) ?? [];

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Audit Logs</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          {isSuperAdmin
            ? "Platform-wide security and operational audit trail."
            : "Tenant-isolated audit trail scoped to your institution."}
        </p>
      </div>

      {/* Filter Bar */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <select
          value={filters.event}
          onChange={(e) =>
            setFilters((prev) => ({ ...prev, event: e.target.value }))
          }
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
        >
          <option value="">All Events</option>
          <option value="LOGIN">LOGIN</option>
          <option value="FAILURE">FAILURE</option>
          <option value="CREATE">CREATE</option>
          <option value="UPDATE">UPDATE</option>
          <option value="DELETE">DELETE</option>
        </select>

        <input
          type="text"
          placeholder="Filter by Actor UUID (actorId)"
          value={filters.actorId}
          onChange={(e) =>
            setFilters((prev) => ({ ...prev, actorId: e.target.value }))
          }
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm font-mono text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
        />

        <input
          type="text"
          placeholder="Filter by metadata.action (e.g., LOGIN)"
          value={filters.action}
          onChange={(e) =>
            setFilters((prev) => ({ ...prev, action: e.target.value }))
          }
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
        />

        {isSuperAdmin && (
          <input
            type="text"
            placeholder="Filter by Institution ID"
            value={filters.institutionId}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, institutionId: e.target.value }))
            }
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm font-mono text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
          />
        )}

        <div className="flex items-center gap-2">
          <span className="text-xs text-[var(--text-secondary)] shrink-0">From:</span>
          <input
            type="date"
            value={filters.startDate}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, startDate: e.target.value }))
            }
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-[var(--text-secondary)] shrink-0">To:</span>
          <input
            type="date"
            value={filters.endDate}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, endDate: e.target.value }))
            }
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
          />
        </div>
      </div>

      {isLoading && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-11 animate-pulse rounded-xl bg-[var(--bg-subtle)]" />
          ))}
        </div>
      )}

      {isError && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-700 dark:text-rose-300 flex items-center gap-2.5">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>
            {error instanceof ApiClientError
              ? error.message
              : "Failed to load audit logs."}
          </span>
        </div>
      )}

      {!isLoading && !isError && records.length === 0 && (
        <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
            <ClipboardList className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-[var(--text-primary)]">
            No audit records found
          </h3>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Try clearing or adjusting your filter criteria.
          </p>
        </div>
      )}

      {!isLoading && !isError && records.length > 0 && (
        <div className="space-y-4">
          <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-[var(--border-subtle)] text-left text-sm">
                <thead className="bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  <tr>
                    <th className="px-5 py-3.5">Timestamp</th>
                    <th className="px-5 py-3.5">Event</th>
                    <th className="px-5 py-3.5">Action</th>
                    <th className="px-5 py-3.5">Actor</th>
                    <th className="px-5 py-3.5">Institution</th>
                    <th className="px-5 py-3.5 text-right">Metadata</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {records.map((rec) => {
                    const actionName =
                      typeof rec.metadata?.action === "string"
                        ? rec.metadata.action
                        : "—";

                    return (
                      <tr key={rec.id} className="hover:bg-[var(--bg-subtle)]/60 transition-colors">
                        <td className="px-5 py-3.5 text-xs text-[var(--text-secondary)] whitespace-nowrap">
                          {new Date(rec.createdAt).toLocaleString()}
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                              EVENT_BADGE[rec.event]
                            }`}
                          >
                            {rec.event}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="inline-flex items-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-0.5 text-xs font-mono text-[var(--text-primary)]">
                            {actionName}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs text-[var(--text-secondary)]">
                          {rec.userId ? `${rec.userId.slice(0, 8)}...` : "System"}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs text-[var(--text-secondary)]">
                          {rec.institutionId
                            ? `${rec.institutionId.slice(0, 8)}...`
                            : "Platform"}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedRecord(rec)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                          >
                            <Code2 className="h-3.5 w-3.5" />
                            View Metadata
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {hasNextPage && (
            <div className="text-center">
              <button
                type="button"
                disabled={isFetchingNextPage}
                onClick={() => fetchNextPage()}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-60 cursor-pointer"
              >
                {isFetchingNextPage && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                Load More Audit Logs
              </button>
            </div>
          )}
        </div>
      )}

      {/* Metadata Drawer / Modal */}
      <Modal
        open={Boolean(selectedRecord)}
        onClose={() => setSelectedRecord(null)}
        title="Audit Event Metadata"
        description={
          selectedRecord
            ? `${selectedRecord.event} • ${new Date(
                selectedRecord.createdAt
              ).toLocaleString()}`
            : undefined
        }
      >
        {selectedRecord && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-xs">
              <div>
                <span className="font-semibold text-[var(--text-secondary)]">Record ID: </span>
                <span className="font-mono text-[var(--text-primary)]">
                  {selectedRecord.id}
                </span>
              </div>
              <div>
                <span className="font-semibold text-[var(--text-secondary)]">Actor ID: </span>
                <span className="font-mono text-[var(--text-primary)]">
                  {selectedRecord.userId || "System / Unauthenticated"}
                </span>
              </div>
              <div>
                <span className="font-semibold text-[var(--text-secondary)]">
                  Institution ID:{" "}
                </span>
                <span className="font-mono text-[var(--text-primary)]">
                  {selectedRecord.institutionId || "Platform Scope"}
                </span>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-2">
                JSON Payload
              </p>
              <pre className="max-h-72 overflow-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs text-[var(--text-primary)] font-mono">
                {JSON.stringify(selectedRecord.metadata, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
