import axios from "axios";

const rawApiUrl =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD
    ? "https://kanban-board-rgrk.onrender.com/api"
    : "http://localhost:8000/api");

export const API_URL = rawApiUrl.replace(/\/+$/, "");

let simulateNextFailure = false;

const failureListeners = new Set<(armed: boolean) => void>();

export const setSimulateNextFailure = (armed: boolean) => {
  simulateNextFailure = armed;
  failureListeners.forEach((listener) => listener(armed));
};

export const getSimulateNextFailure = () => simulateNextFailure;

export const subscribeSimulateFailure = (
  listener: (armed: boolean) => void,
) => {
  failureListeners.add(listener);

  return () => {
    failureListeners.delete(listener);
  };
};

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const method = config.method?.toUpperCase();

  if (
    simulateNextFailure &&
    method &&
    ["POST", "PATCH", "PUT", "DELETE"].includes(method)
  ) {
    config.headers.set("x-simulate-failure", "true");
    setSimulateNextFailure(false);
  }

  return config;
});

export default api;
