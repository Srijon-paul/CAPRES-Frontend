import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Edit3,
  FileText,
  Folder,
  FolderPlus,
  FilePlus2,
  Home,
  Loader2,
  Trash2,
} from "lucide-react";
import { apiClient, ApiClientError } from "@/lib/apiClient";
import { Modal } from "@/components/ui/Modal";
import type { FileItem, FolderItem } from "@/types/api";

interface ResourceExplorerProps {
  scope: { type: "repository"; id: string } | { type: "project"; id: string };
}

const folderSchema = z.object({
  name: z.string().trim().min(1, "Folder name is required").max(255),
});

const fileSchema = z.object({
  name: z.string().trim().min(1, "File name is required").max(255),
  type: z.string().trim().min(1, "File type / MIME type is required"),
  folderId: z.string().optional(),
});

type FolderFormValues = z.infer<typeof folderSchema>;
type FileFormValues = z.infer<typeof fileSchema>;

export function ResourceExplorer({ scope }: ResourceExplorerProps) {
  const queryClient = useQueryClient();
  const [breadcrumbs, setBreadcrumbs] = useState<
    Array<{ id: string | null; name: string }>
  >([{ id: null, name: "Root" }]);

  const currentFolder = breadcrumbs[breadcrumbs.length - 1];
  const currentFolderId = currentFolder?.id ?? null;

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [folderModal, setFolderModal] = useState<{
    open: boolean;
    editing: FolderItem | null;
  }>({ open: false, editing: null });

  const [fileModal, setFileModal] = useState<{
    open: boolean;
    editing: FileItem | null;
  }>({ open: false, editing: null });

  const [modalError, setModalError] = useState<string | null>(null);

  const scopeParamKey =
    scope.type === "repository" ? "repositoryId" : "projectId";

  const foldersQueryKey = ["folders", scope.type, scope.id, currentFolderId];
  const filesQueryKey = ["files", scope.type, scope.id, currentFolderId];

  const {
    data: folders,
    isLoading: foldersLoading,
    isError: foldersError,
    error: foldersErrObj,
  } = useQuery({
    queryKey: foldersQueryKey,
    queryFn: () => {
      const params = new URLSearchParams({ [scopeParamKey]: scope.id });
      if (currentFolderId) params.set("parentFolderId", currentFolderId);
      return apiClient.get<FolderItem[]>(`/folders?${params.toString()}`);
    },
  });

  const {
    data: files,
    isLoading: filesLoading,
    isError: filesError,
    error: filesErrObj,
  } = useQuery({
    queryKey: filesQueryKey,
    queryFn: () => {
      const params = new URLSearchParams({ [scopeParamKey]: scope.id });
      if (currentFolderId) params.set("folderId", currentFolderId);
      return apiClient.get<FileItem[]>(`/files?${params.toString()}`);
    },
  });

  const folderForm = useForm<FolderFormValues>({
    resolver: zodResolver(folderSchema),
    defaultValues: { name: "" },
  });

  const fileForm = useForm<FileFormValues>({
    resolver: zodResolver(fileSchema),
    defaultValues: { name: "", type: "", folderId: "" },
  });

  const createFolderMutation = useMutation({
    mutationFn: (values: FolderFormValues) =>
      apiClient.post<FolderItem>("/folders", {
        name: values.name,
        [scopeParamKey]: scope.id,
        ...(currentFolderId ? { parentFolderId: currentFolderId } : {}),
      }),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: foldersQueryKey });
      setFeedback({ type: "success", message: `Folder "${created.name}" created.` });
      setFolderModal({ open: false, editing: null });
    },
    onError: (err) => {
      setModalError(
        err instanceof ApiClientError ? err.message : "Failed to create folder."
      );
    },
  });

  const renameFolderMutation = useMutation({
    mutationFn: ({ folderId, name }: { folderId: string; name: string }) =>
      apiClient.patch<FolderItem>(`/folders/${folderId}`, { name }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: foldersQueryKey });
      setFeedback({ type: "success", message: `Renamed folder to "${updated.name}".` });
      setFolderModal({ open: false, editing: null });
    },
    onError: (err) => {
      setModalError(
        err instanceof ApiClientError ? err.message : "Failed to rename folder."
      );
    },
  });

  const deleteFolderMutation = useMutation({
    mutationFn: (folderId: string) => apiClient.delete(`/folders/${folderId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: foldersQueryKey });
      setFeedback({ type: "success", message: "Folder deleted." });
    },
    onError: (err) => {
      setFeedback({
        type: "error",
        message:
          err instanceof ApiClientError ? err.message : "Failed to delete folder.",
      });
    },
  });

  const createFileMutation = useMutation({
    mutationFn: (values: FileFormValues) =>
      apiClient.post<FileItem>("/files", {
        name: values.name,
        type: values.type,
        [scopeParamKey]: scope.id,
        ...(currentFolderId ? { folderId: currentFolderId } : {}),
      }),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: filesQueryKey });
      setFeedback({
        type: "success",
        message: `File metadata "${created.name}" added.`,
      });
      setFileModal({ open: false, editing: null });
    },
    onError: (err) => {
      setModalError(
        err instanceof ApiClientError ? err.message : "Failed to add file metadata."
      );
    },
  });

  const updateFileMutation = useMutation({
    mutationFn: ({
      fileId,
      values,
    }: {
      fileId: string;
      values: FileFormValues;
    }) => {
      const payload: Record<string, string | null> = {
        name: values.name,
        type: values.type,
      };
      if (values.folderId === "__ROOT__") {
        payload.folderId = null;
      } else if (values.folderId && values.folderId !== "__KEEP__") {
        payload.folderId = values.folderId;
      }
      return apiClient.patch<FileItem>(`/files/${fileId}`, payload);
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({
        queryKey: ["files", scope.type, scope.id],
      });
      setFeedback({
        type: "success",
        message: `File metadata "${updated.name}" updated.`,
      });
      setFileModal({ open: false, editing: null });
    },
    onError: (err) => {
      setModalError(
        err instanceof ApiClientError ? err.message : "Failed to update file."
      );
    },
  });

  const deleteFileMutation = useMutation({
    mutationFn: (fileId: string) => apiClient.delete(`/files/${fileId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: filesQueryKey });
      setFeedback({ type: "success", message: "File metadata deleted." });
    },
    onError: (err) => {
      setFeedback({
        type: "error",
        message:
          err instanceof ApiClientError ? err.message : "Failed to delete file.",
      });
    },
  });

  const enterFolder = (folder: FolderItem) => {
    setBreadcrumbs((prev) => [...prev, { id: folder.id, name: folder.name }]);
  };

  const navigateBreadcrumb = (index: number) => {
    setBreadcrumbs((prev) => prev.slice(0, index + 1));
  };

  const openCreateFolder = () => {
    setModalError(null);
    folderForm.reset({ name: "" });
    setFolderModal({ open: true, editing: null });
  };

  const openRenameFolder = (folder: FolderItem) => {
    setModalError(null);
    folderForm.reset({ name: folder.name });
    setFolderModal({ open: true, editing: folder });
  };

  const openCreateFile = () => {
    setModalError(null);
    fileForm.reset({ name: "", type: "application/pdf", folderId: "__KEEP__" });
    setFileModal({ open: true, editing: null });
  };

  const openEditFile = (file: FileItem) => {
    setModalError(null);
    fileForm.reset({
      name: file.name,
      type: file.type,
      folderId: "__KEEP__",
    });
    setFileModal({ open: true, editing: file });
  };

  const isLoading = foldersLoading || filesLoading;
  const hasError = foldersError || filesError;
  const errorMsg =
    (foldersErrObj instanceof ApiClientError && foldersErrObj.message) ||
    (filesErrObj instanceof ApiClientError && filesErrObj.message) ||
    "Unable to load workspace contents.";

  return (
    <div className="space-y-4">
      {/* Toolbar & Breadcrumbs */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <nav className="flex flex-wrap items-center gap-1 text-sm">
          {breadcrumbs.map((crumb, idx) => {
            const isLast = idx === breadcrumbs.length - 1;
            return (
              <div key={crumb.id ?? "root"} className="flex items-center gap-1">
                {idx > 0 && (
                  <ChevronRight className="h-4 w-4 text-[var(--text-secondary)] shrink-0" />
                )}
                <button
                  type="button"
                  onClick={() => navigateBreadcrumb(idx)}
                  disabled={isLast}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 font-medium transition-colors ${
                    isLast
                      ? "bg-[var(--accent-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/30"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                  }`}
                >
                  {idx === 0 && <Home className="h-3.5 w-3.5" />}
                  {crumb.name}
                </button>
              </div>
            );
          })}
        </nav>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openCreateFolder}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <FolderPlus className="h-4 w-4 text-[var(--accent-primary)]" />
            New Folder
          </button>
          <button
            type="button"
            onClick={openCreateFile}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] cursor-pointer"
          >
            <FilePlus2 className="h-4 w-4" />
            Add File Metadata
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 text-sm ${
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

      {isLoading && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-11 animate-pulse rounded-xl bg-[var(--bg-subtle)]" />
          ))}
        </div>
      )}

      {hasError && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm text-rose-700 dark:text-rose-300 flex items-center gap-2.5">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {!isLoading &&
        !hasError &&
        folders?.length === 0 &&
        files?.length === 0 && (
          <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              This folder is empty
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Create a subfolder or register file metadata to organize your
              workspace.
            </p>
          </div>
        )}

      {!isLoading &&
        !hasError &&
        ((folders && folders.length > 0) || (files && files.length > 0)) && (
          <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-[var(--border-subtle)] text-left text-sm">
                <thead className="bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  <tr>
                    <th className="px-5 py-3">Name</th>
                    <th className="px-5 py-3">Kind / Type</th>
                    <th className="px-5 py-3">Updated</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {folders?.map((folder) => (
                    <tr key={folder.id} className="hover:bg-[var(--bg-subtle)]/60 transition-colors">
                      <td className="px-5 py-3.5">
                        <button
                          type="button"
                          onClick={() => enterFolder(folder)}
                          className="inline-flex items-center gap-2.5 font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)] cursor-pointer"
                        >
                          <Folder className="h-4 w-4 text-amber-500 shrink-0" />
                          {folder.name}
                        </button>
                      </td>
                      <td className="px-5 py-3.5 text-xs font-medium text-[var(--text-secondary)]">
                        Folder
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[var(--text-secondary)]">
                        {new Date(folder.updatedAt).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openRenameFolder(folder)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                          >
                            <Edit3 className="h-3 w-3" />
                            Rename
                          </button>
                          <button
                            type="button"
                            disabled={deleteFolderMutation.isPending}
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Delete folder "${folder.name}"?`
                                )
                              ) {
                                deleteFolderMutation.mutate(folder.id);
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {files?.map((file) => (
                    <tr key={file.id} className="hover:bg-[var(--bg-subtle)]/60 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="inline-flex items-center gap-2.5 font-medium text-[var(--text-primary)]">
                          <FileText className="h-4 w-4 text-[var(--accent-primary)] shrink-0" />
                          {file.name}
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="inline-flex items-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-0.5 text-xs font-mono text-[var(--text-primary)]">
                          {file.type}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[var(--text-secondary)]">
                        {new Date(file.updatedAt).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditFile(file)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                          >
                            <Edit3 className="h-3 w-3" />
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={deleteFileMutation.isPending}
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Delete file metadata "${file.name}"?`
                                )
                              ) {
                                deleteFileMutation.mutate(file.id);
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      {/* Folder Modal */}
      <Modal
        open={folderModal.open}
        onClose={() => setFolderModal({ open: false, editing: null })}
        title={folderModal.editing ? "Rename Folder" : "Create Folder"}
        description={
          folderModal.editing
            ? undefined
            : `Inside: ${breadcrumbs.map((b) => b.name).join(" / ")}`
        }
      >
        <form
          onSubmit={folderForm.handleSubmit((values) => {
            setModalError(null);
            if (folderModal.editing) {
              renameFolderMutation.mutate({
                folderId: folderModal.editing.id,
                name: values.name,
              });
            } else {
              createFolderMutation.mutate(values);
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
              Folder Name *
            </label>
            <input
              type="text"
              placeholder="docs"
              {...folderForm.register("name")}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            />
            {folderForm.formState.errors.name && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {folderForm.formState.errors.name.message}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setFolderModal({ open: false, editing: null })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={
                createFolderMutation.isPending || renameFolderMutation.isPending
              }
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
            >
              {(createFolderMutation.isPending ||
                renameFolderMutation.isPending) && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              {folderModal.editing ? "Save Name" : "Create Folder"}
            </button>
          </div>
        </form>
      </Modal>

      {/* File Metadata Modal */}
      <Modal
        open={fileModal.open}
        onClose={() => setFileModal({ open: false, editing: null })}
        title={fileModal.editing ? "Edit File Metadata" : "Add File Metadata"}
        description="CAPRES V1 stores metadata records only (no binary upload)."
      >
        <form
          onSubmit={fileForm.handleSubmit((values) => {
            setModalError(null);
            if (fileModal.editing) {
              updateFileMutation.mutate({
                fileId: fileModal.editing.id,
                values,
              });
            } else {
              createFileMutation.mutate(values);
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
              File Name *
            </label>
            <input
              type="text"
              placeholder="final-report.pdf"
              {...fileForm.register("name")}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            />
            {fileForm.formState.errors.name && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {fileForm.formState.errors.name.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
              File Type / MIME Type *
            </label>
            <input
              type="text"
              placeholder="application/pdf"
              {...fileForm.register("type")}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm font-mono text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            />
            {fileForm.formState.errors.type && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {fileForm.formState.errors.type.message}
              </p>
            )}
          </div>

          {fileModal.editing && (
            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
                Location
              </label>
              <select
                {...fileForm.register("folderId")}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
              >
                <option value="__KEEP__">Keep current folder</option>
                <option value="__ROOT__">Move to Root</option>
                {folders?.map((f) => (
                  <option key={f.id} value={f.id}>
                    Move to subfolder: {f.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setFileModal({ open: false, editing: null })}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={
                createFileMutation.isPending || updateFileMutation.isPending
              }
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
            >
              {(createFileMutation.isPending ||
                updateFileMutation.isPending) && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              {fileModal.editing ? "Save Changes" : "Add Metadata"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
