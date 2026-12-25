import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OperationAbortedError, OperationTimeoutError, isAbortError, isTimeoutError, withAbortableTimeout } from "@/utils/timeout";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("withAbortableTimeout", () => {
  it("rejects with OperationTimeoutError after ms", async () => {
    const promise = withAbortableTimeout(new Promise(() => {}), 10);
    vi.advanceTimersByTime(10);
    await expect(promise).rejects.toBeInstanceOf(OperationTimeoutError);
  });

  it("rejects with OperationAbortedError on signal abort", async () => {
    const controller = new AbortController();
    const promise = withAbortableTimeout(new Promise(() => {}), 1000, controller.signal);
    controller.abort();
    await expect(promise).rejects.toBeInstanceOf(OperationAbortedError);
  });

  it("resolves when the operation completes before timeout", async () => {
    const promise = withAbortableTimeout(Promise.resolve("ok"), 1000);
    await expect(promise).resolves.toBe("ok");
  });

  it("recognizes abort and timeout errors", () => {
    expect(isAbortError(new OperationAbortedError())).toBe(true);
    expect(isAbortError(new Error("x"))).toBe(false);
    expect(isTimeoutError(new OperationTimeoutError())).toBe(true);
    expect(isTimeoutError(new Error("x"))).toBe(false);
  });
});
