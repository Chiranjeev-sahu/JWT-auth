import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";

type RetryConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
};

type QueueEntry = {
  resolve: () => void;
  reject: (error: unknown) => void;
};

const baseURL = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

let isRefreshing = false;
let queue: QueueEntry[] = [];

const notifyAuthExpired = () => {
  window.dispatchEvent(new Event("auth:expired"));
};

const flushQueue = (error: AxiosError | null) => {
  for (const entry of queue) {
    if (error) {
      entry.reject(error);
    } else {
      entry.resolve();
    }
  }

  queue = [];
};

const client = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

client.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const request = error.config as RetryConfig | undefined;
    const url = request?.url || "";

    if (
      !request ||
      url.includes("/auth/login") ||
      url.includes("/auth/signup") ||
      url.includes("/auth/refresh") ||
      url.includes("/auth/logout")
    ) {
      return Promise.reject(error);
    }

    if (error.response?.status !== 401) {
      return Promise.reject(error);
    }

    console.log("[client] 401 response for", url);
    if (request._retry) {
      notifyAuthExpired();
      return Promise.reject(error);
    }

    request._retry = true;

    if (isRefreshing) {
      await new Promise<void>((resolve, reject) => {
        queue.push({ resolve, reject });
      });

      return client(request);
    }

    isRefreshing = true;

    try {
      console.log("[client] attempting token refresh");
      await client.get("/auth/refresh");
      console.log("[client] token refresh successful");
      window.dispatchEvent(new Event("auth:refreshed"));
      flushQueue(null);
      return client(request);
    } catch (refreshError) {
      console.log("[client] token refresh failed", refreshError);
      flushQueue(refreshError as AxiosError);
      notifyAuthExpired();
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  },
);

export default client;
