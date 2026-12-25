import { vi } from "vitest";

export const redisMock = {
  set: vi.fn(),
  del: vi.fn(),
  get: vi.fn(),
  limit: vi.fn(),
};

export class RedisMock {
  set = redisMock.set;
  del = redisMock.del;
  get = redisMock.get;
}

export class RatelimitMock {
  static slidingWindow() {
    return {};
  }

  limit = redisMock.limit;
}
