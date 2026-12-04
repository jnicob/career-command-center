import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";

import { LOCALE_STORAGE_KEY, LocaleProvider, useLocale } from "./LocaleContext";

function LocaleProbe() {
  const { locale, setLocale, t } = useLocale();
  return (
    <div>
      <span data-testid="current-locale">{locale}</span>
      <span data-testid="app-title">{t("appTitle")}</span>
      <button type="button" onClick={() => setLocale("es")}>
        Switch ES
      </button>
      <button type="button" onClick={() => setLocale("en")}>
        Switch EN
      </button>
    </div>
  );
}

describe("LocaleProvider (FR-12)", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("switches immediately between EN and ES and persists to localStorage", async () => {
    const user = userEvent.setup();
    render(
      <LocaleProvider defaultLocale="en">
        <LocaleProbe />
      </LocaleProvider>,
    );

    expect(screen.getByTestId("current-locale")).toHaveTextContent("en");
    expect(document.documentElement.lang).toBe("en");

    await user.click(screen.getByRole("button", { name: "Switch ES" }));
    expect(screen.getByTestId("current-locale")).toHaveTextContent("es");
    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe("es");
    expect(document.documentElement.lang).toBe("es");
  });

  it("restores persisted locale and ignores invalid storage values", () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "es");
    const { unmount } = render(
      <LocaleProvider defaultLocale="en">
        <LocaleProbe />
      </LocaleProvider>,
    );
    expect(screen.getByTestId("current-locale")).toHaveTextContent("es");
    unmount();

    window.localStorage.setItem(LOCALE_STORAGE_KEY, "fr-invalid");
    render(
      <LocaleProvider defaultLocale="en">
        <LocaleProbe />
      </LocaleProvider>,
    );
    expect(screen.getByTestId("current-locale")).toHaveTextContent("en");
  });
});
