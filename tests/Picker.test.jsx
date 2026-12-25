// @vitest-environment jsdom
import { test, expect, vi } from "vitest";
import { render, fireEvent, cleanup } from "@testing-library/react";
import Picker from "../src/garden/Picker";
import { LanguageProvider } from "../src/context/LanguageContext";
test("manual override remains usable after worker startup failure", () => {
  const change = vi.fn();
  localStorage.setItem("locale", "en");
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
  vi.stubGlobal(
    "Worker",
    class {
      constructor() {
        throw new Error("offline");
      }
    },
  );
  try {
    const ui = render(
      <LanguageProvider>
        <Picker
          note="I enjoyed my walk"
          emotion="neutral"
          kind="sprout"
          change={change}
          choose={vi.fn()}
        />
      </LanguageProvider>,
    );
    fireEvent.click(ui.getByText("Suggest feelings"));
    expect(ui.getByRole("status").textContent).toContain("Unavailable");
    fireEvent.change(ui.getAllByRole("combobox")[1], { target: { value: "rose" } });
    expect(change).toHaveBeenCalledWith("rose");
  } finally {
    cleanup();
    confirm.mockRestore();
    vi.unstubAllGlobals();
  }
});
