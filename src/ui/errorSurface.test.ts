import { afterEach, describe, expect, it, vi } from "vitest";
import { reportError } from "./errorSurface";

describe("reportError", () => {
  afterEach(() => { document.querySelectorAll(".notice").forEach((n) => n.remove()); vi.restoreAllMocks(); });

  it("shows the newest error even while an earlier notice is still open", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    reportError(new Error("first failure"));
    reportError(new Error("second failure"));
    const notices = document.querySelectorAll(".notice");
    expect(notices).toHaveLength(1);
    expect(notices[0].textContent).toContain("second failure");
  });
});
