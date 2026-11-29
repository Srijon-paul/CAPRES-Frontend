import axios, {
  AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from "axios";
import type { ApiErrorIssue, ApiErrorResponse, ApiResponse, AuthSessionData } from "@/types/api";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api/v1";

const MUTATION_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const AUTH_SKIP_REFRESH_PATHS = ["/auth/login", "/auth/refresh", "/auth/logout"];

export class ApiClientError extends Error {
  statusCode: number;
  errors: ApiErrorIssue[] | null;

  constructor(
    statusCode: number,
    message: string,
    errors: ApiErrorIssue[] | null = null
  ) {
    super(message);
    this.name = "ApiClientError";
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

let accessTokenMemory: string | null = null;
let csrfTokenMemory: string | null = null;
let unauthorizedHandler: (() => void) | null = null;
let refreshInFlight: Promise<AuthSessionData> | null = null;

export function setAccessToken(token: string | null): void {
  accessTokenMemory = token;
}

export function getAccessToken(): string | null {
  return accessTokenMemory;
}

export function setCsrfToken(token: string | null): void {
  csrfTokenMemory = token;
}

export function clearAuthTokens(): void {
  accessTokenMemory = null;
  csrfTokenMemory = null;
}

export function setOnUnauthorized(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

function readCsrfCookie(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith("csrfToken="));
  if (!match) return null;
  return decodeURIComponent(match.slice("csrfToken=".length));
}

function getEffectiveCsrfToken(): string | null {
  return csrfTokenMemory || readCsrfCookie();
}

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

const rawClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

rawClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (accessTokenMemory) {
    config.headers.set("Authorization", `Bearer ${accessTokenMemory}`);
  }

  const method = config.method?.toUpperCase() || "GET";
  if (MUTATION_METHODS.has(method)) {
    const csrf = getEffectiveCsrfToken();
    if (csrf) {
      config.headers.set("X-CSRF-Token", csrf);
    }
  }

  return config;
});

async function performTokenRefresh(): Promise<AuthSessionData> {
  if (!refreshInFlight) {
    const csrf = getEffectiveCsrfToken();
    refreshInFlight = axios
      .post<ApiResponse<AuthSessionData>>(
        `${API_BASE_URL}/auth/refresh`,
        {},
        {
          withCredentials: true,
          headers: {
            "Content-Type": "application/json",
            ...(csrf ? { "X-CSRF-Token": csrf } : {}),
          },
        }
      )
      .then((res) => {
        const session = res.data.data;
        setAccessToken(session.accessToken);
        setCsrfToken(session.csrfToken);
        return session;
      })
      .finally(() => {
        refreshInFlight = null;
      });
  }

  return refreshInFlight;
}

rawClient.interceptors.response.use(
  (response) => {
    const payload = response.data as ApiResponse<unknown> | undefined;
    if (payload && typeof payload === "object" && "data" in payload) {
      return payload.data as never;
    }
    return response.data as never;
  },
  async (error: AxiosError<ApiErrorResponse>) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;
    const status = error.response?.status;
    const requestUrl = originalRequest?.url || "";

    const shouldSkipRefresh =
      !originalRequest ||
      originalRequest._retry ||
      status !== 401 ||
      AUTH_SKIP_REFRESH_PATHS.some((path) => requestUrl.includes(path));

    if (!shouldSkipRefresh && originalRequest) {
      originalRequest._retry = true;
      try {
        const session = await performTokenRefresh();
        originalRequest.headers.set(
          "Authorization",
          `Bearer ${session.accessToken}`
        );
        return rawClient.request(originalRequest);
      } catch (refreshError) {
        clearAuthTokens();
        unauthorizedHandler?.();
        if (axios.isAxiosError(refreshError)) {
          const data = refreshError.response?.data as
            | ApiErrorResponse
            | undefined;
          return Promise.reject(
            new ApiClientError(
              refreshError.response?.status || 401,
              data?.message || "Session expired. Please sign in again.",
              data?.errors || null
            )
          );
        }
        return Promise.reject(
          new ApiClientError(401, "Session expired. Please sign in again.")
        );
      }
    }

    const errData = error.response?.data;
    return Promise.reject(
      new ApiClientError(
        status || 500,
        errData?.message || error.message || "An unexpected error occurred",
        errData?.errors || null
      )
    );
  }
);

export const apiClient = {
  get: <T>(url: string, config?: AxiosRequestConfig): Promise<T> =>
    rawClient.get(url, config) as Promise<T>,
  post: <T>(
    url: string,
    data?: unknown,
    config?: AxiosRequestConfig
  ): Promise<T> => rawClient.post(url, data, config) as Promise<T>,
  put: <T>(
    url: string,
    data?: unknown,
    config?: AxiosRequestConfig
  ): Promise<T> => rawClient.put(url, data, config) as Promise<T>,
  patch: <T>(
    url: string,
    data?: unknown,
    config?: AxiosRequestConfig
  ): Promise<T> => rawClient.patch(url, data, config) as Promise<T>,
  delete: <T>(url: string, config?: AxiosRequestConfig): Promise<T> =>
    rawClient.delete(url, config) as Promise<T>,
};
