import { afterEach, describe, expect, it, vi } from "vitest";
import { downloadBlob } from "./download";

describe("downloadBlob", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("no libera la URL antes de que el navegador empiece la descarga", () => {
    vi.useFakeTimers();
    const click = vi.fn();
    const revoke = vi.fn();
    vi.stubGlobal("URL", { createObjectURL: () => "blob:x", revokeObjectURL: revoke });
    vi.stubGlobal("document", {
      createElement: () => ({ click, set href(_: string) {}, set download(_: string) {} }),
      body: { appendChild: vi.fn(), removeChild: vi.fn() },
    });
    downloadBlob(new Blob(["{}"]), "a.json");
    expect(click).toHaveBeenCalled();
    expect(revoke).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(revoke).toHaveBeenCalledWith("blob:x");
    vi.useRealTimers();
  });
});
