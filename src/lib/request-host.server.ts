import { AsyncLocalStorage } from "node:async_hooks";

const als = new AsyncLocalStorage<{ host: string }>();

const globalRef = globalThis as typeof globalThis & {
  __readStoreHost__?: () => string;
};

globalRef.__readStoreHost__ = () => als.getStore()?.host ?? "";

/** Keep the request host available to route head() during SSR. */
export function withRequestHost<T>(host: string, fn: () => Promise<T>): Promise<T> {
  return als.run({ host }, fn);
}
