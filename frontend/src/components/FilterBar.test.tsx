import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { LocaleProvider } from "../i18n/LocaleContext";
import { FilterBar, type FilterBarProps } from "./FilterBar";

function buildProps(overrides: Partial<FilterBarProps> = {}): FilterBarProps {
  return {
    searchInput: "",
    onSearchChange: vi.fn(),
    profileFocus: "",
    availableFocuses: [],
    onProfileFocusChange: vi.fn(),
    source: "",
    availableSources: [],
    onSourceChange: vi.fn(),
    hasReminder: false,
    reminderCount: 0,
    onToggleReminder: vi.fn(),
    dateFrom: "",
    dateTo: "",
    onDateFromChange: vi.fn(),
    onDateToChange: vi.fn(),
    activeFilterSummaries: [],
    onClearFilters: vi.fn(),
    ...overrides,
  };
}

describe("FilterBar", () => {
  it("renders a single custom clear button without native search cancel duplication", async () => {
    const user = userEvent.setup();
    const onSearchChange = vi.fn();

    render(
      <LocaleProvider>
        <FilterBar {...buildProps({ searchInput: "react", onSearchChange })} />
      </LocaleProvider>,
    );

    const input = screen.getByRole("searchbox");
    expect(input).toHaveAttribute("type", "text");
    expect(input).toHaveValue("react");

    const clearButton = screen.getByRole("button", { name: /clear search/i });
    await user.click(clearButton);
    expect(onSearchChange).toHaveBeenCalledWith("");
  });

  it.each(["click", "keyboard"])("returns focus to the search field after clearing by %s", async (method) => {
    const user = userEvent.setup();

    function ControlledFilterBar() {
      const [searchInput, setSearchInput] = useState("react");
      return <FilterBar {...buildProps({ searchInput, onSearchChange: setSearchInput })} />;
    }

    render(
      <LocaleProvider defaultLocale="en">
        <ControlledFilterBar />
      </LocaleProvider>,
    );

    const clearButton = screen.getByRole("button", { name: "Clear search" });
    if (method === "click") {
      await user.click(clearButton);
    } else {
      clearButton.focus();
      await user.keyboard("{Enter}");
    }

    const input = screen.getByRole("searchbox", { name: "Search opportunities" });
    expect(input).toHaveValue("");
    expect(input).toHaveFocus();
  });
});
