import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import BrandBriefForm from "./BrandBriefForm";

describe("BrandBriefForm", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows validation errors for empty submit and focuses the first invalid field", async () => {
    render(<BrandBriefForm />);

    fireEvent.click(screen.getByRole("button", { name: /submit brand brief/i }));

    expect(await screen.findByText(/brand name is required/i)).toBeInTheDocument();
    expect(screen.getByText(/industry\/niche is required/i)).toBeInTheDocument();
    expect(screen.getByText(/one-sentence description is required/i)).toBeInTheDocument();
    expect(screen.getByText(/target audience is required/i)).toBeInTheDocument();
    expect(screen.getByText(/brand goals are required/i)).toBeInTheDocument();
    expect(screen.getByText(/pick at least 1 trait/i)).toBeInTheDocument();
    expect(screen.getByText(/enter exactly 3 keywords/i)).toBeInTheDocument();

    expect(screen.getByLabelText(/brand name/i)).toHaveFocus();
  });

  it("blocks submission when description exceeds max length", async () => {
    render(<BrandBriefForm />);

    fireEvent.change(screen.getByLabelText(/one-sentence description/i), {
      target: { value: "a".repeat(151) },
    });
    fireEvent.click(screen.getByRole("button", { name: /submit brand brief/i }));

    expect(await screen.findByText(/description must be 150 characters or less/i)).toBeInTheDocument();
  });

  it("shows an error when zero personality traits are selected", async () => {
    render(<BrandBriefForm />);

    fireEvent.click(screen.getByRole("button", { name: /submit brand brief/i }));

    const error = await screen.findByText(/pick at least 1 trait/i);
    expect(error).toBeInTheDocument();
    expect(screen.getByRole("group", { name: /personality traits/i })).toHaveAttribute("aria-invalid", "true");
  });

  it("shows an error when more than four personality traits are selected", async () => {
    render(<BrandBriefForm />);

    const options = screen.getAllByRole("checkbox");
    for (const option of options) {
      fireEvent.click(option);
    }

    fireEvent.click(screen.getByRole("button", { name: /submit brand brief/i }));

    expect(await screen.findByText(/pick between 1 and 4 traits/i)).toBeInTheDocument();
  });

  it("shows an error when keyword count is not exactly three", async () => {
    render(<BrandBriefForm />);

    fireEvent.change(screen.getByLabelText(/brand name/i), { target: { value: "Northstar" } });
    fireEvent.change(screen.getByLabelText(/industry\/niche/i), { target: { value: "Wellness" } });
    fireEvent.change(screen.getByLabelText(/one-sentence description/i), { target: { value: "A thoughtful brand for calm modern living." } });
    fireEvent.change(screen.getByLabelText(/target audience/i), { target: { value: "Young professionals" } });
    fireEvent.change(screen.getByLabelText(/brand goals/i), { target: { value: "Build trust and loyalty" } });
    fireEvent.click(screen.getByRole("checkbox", { name: /modern/i }));

    fireEvent.change(screen.getByLabelText(/keywords/i), { target: { value: "calm focus" } });
    fireEvent.click(screen.getByRole("button", { name: /submit brand brief/i }));

    expect(await screen.findByText(/enter exactly 3 keywords/i)).toBeInTheDocument();
  });

  it("submits successfully, logs parsed data, and saves to brief:last for a valid form", async () => {
    const consoleSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    render(<BrandBriefForm />);

    fireEvent.change(screen.getByLabelText(/brand name/i), { target: { value: "Northstar" } });
    fireEvent.change(screen.getByLabelText(/industry\/niche/i), { target: { value: "Wellness" } });
    fireEvent.change(screen.getByLabelText(/one-sentence description/i), { target: { value: "A thoughtful brand for calm modern living." } });
    fireEvent.change(screen.getByLabelText(/target audience/i), { target: { value: "Young professionals" } });
    fireEvent.change(screen.getByLabelText(/brand goals/i), { target: { value: "Build trust and loyalty" } });
    fireEvent.click(screen.getByRole("checkbox", { name: /modern/i }));
    fireEvent.click(screen.getByRole("checkbox", { name: /friendly/i }));
    fireEvent.change(screen.getByLabelText(/keywords/i), { target: { value: "calm focus clarity" } });

    fireEvent.click(screen.getByRole("button", { name: /submit brand brief/i }));

    await waitFor(() => expect(consoleSpy).toHaveBeenCalled());
    expect(screen.getByText(/brand brief submitted successfully/i)).toBeInTheDocument();

    const saved = JSON.parse(localStorage.getItem("brief:last") ?? "null");
    expect(saved).toMatchObject({
      brandName: "Northstar",
      industry: "Wellness",
      personalityTraits: ["modern", "friendly"],
      keywords: "calm focus clarity",
    });

    consoleSpy.mockRestore();
  });

  it("keeps a status region mounted before restore and populates it after restore", () => {
    const { unmount } = render(<BrandBriefForm />);

    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(screen.queryByText(/restored your last brief\./i)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /start fresh/i })).not.toBeInTheDocument();

    unmount();

    localStorage.setItem("brief:last", JSON.stringify({ brandName: "Northstar" }));
    render(<BrandBriefForm />);

    expect(screen.getByRole("status")).toHaveTextContent(/restored your last brief\./i);
    expect(screen.getByRole("button", { name: /start fresh/i })).toBeInTheDocument();
  });

  it("restores a saved brief into the fields and shows the restored notice", () => {
    localStorage.setItem(
      "brief:last",
      JSON.stringify({
        brandName: "Northstar",
        industry: "Wellness",
        description: "Calm modern living.",
        personalityTraits: ["modern", "not-a-trait"],
        unknownField: "should-be-dropped",
      }),
    );

    render(<BrandBriefForm />);

    const status = screen.getByRole("status");
    expect(status).toHaveTextContent(/restored your last brief\./i);
    const startFreshButton = screen.getByRole("button", { name: /start fresh/i });
    expect(startFreshButton).toHaveAttribute("type", "button");
    expect(status).not.toContainElement(startFreshButton);

    expect(screen.getByLabelText(/brand name/i)).toHaveValue("Northstar");
    expect(screen.getByLabelText(/industry\/niche/i)).toHaveValue("Wellness");
    expect(screen.getByLabelText(/one-sentence description/i)).toHaveValue("Calm modern living.");
    expect(screen.getByLabelText(/target audience/i)).toHaveValue("");
    expect(screen.getByRole("checkbox", { name: /modern/i })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: /friendly/i })).not.toBeChecked();
  });

  it("empties the fields, hides the notice, focuses brand name, and clears storage on Start fresh", () => {
    localStorage.setItem(
      "brief:last",
      JSON.stringify({
        brandName: "Northstar",
        industry: "Wellness",
        personalityTraits: ["modern"],
      }),
    );

    render(<BrandBriefForm />);

    expect(screen.getByLabelText(/brand name/i)).toHaveValue("Northstar");
    fireEvent.click(screen.getByRole("button", { name: /start fresh/i }));

    expect(localStorage.getItem("brief:last")).toBeNull();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(screen.queryByText(/restored your last brief\./i)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /start fresh/i })).not.toBeInTheDocument();
    expect(screen.getByLabelText(/brand name/i)).toHaveValue("");
    expect(screen.getByLabelText(/industry\/niche/i)).toHaveValue("");
    expect(screen.getByRole("checkbox", { name: /modern/i })).not.toBeChecked();
    expect(screen.getByLabelText(/brand name/i)).toHaveFocus();
  });

  it("ignores malformed stored values and keeps the form empty without a notice", () => {
    localStorage.setItem("brief:last", "{not valid json");

    const { unmount } = render(<BrandBriefForm />);

    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(screen.queryByText(/restored your last brief\./i)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /start fresh/i })).not.toBeInTheDocument();
    expect(screen.getByLabelText(/brand name/i)).toHaveValue("");
    expect(screen.getByRole("checkbox", { name: /modern/i })).not.toBeChecked();

    unmount();

    localStorage.setItem(
      "brief:last",
      JSON.stringify({
        brandName: 123,
        personalityTraits: ["invalid-trait"],
        extra: "ignored",
      }),
    );

    render(<BrandBriefForm />);

    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(screen.queryByText(/restored your last brief\./i)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /start fresh/i })).not.toBeInTheDocument();
    expect(screen.getByLabelText(/brand name/i)).toHaveValue("");
    expect(screen.getByRole("checkbox", { name: /modern/i })).not.toBeChecked();
  });

  it("autosaves while typing after debounce and clears storage when all fields are emptied", () => {
    vi.useFakeTimers();
    render(<BrandBriefForm />);

    fireEvent.change(screen.getByLabelText(/brand name/i), { target: { value: "Solstice" } });

    vi.advanceTimersByTime(499);
    expect(localStorage.getItem("brief:last")).toBeNull();

    vi.advanceTimersByTime(1);
    expect(JSON.parse(localStorage.getItem("brief:last") ?? "null")).toMatchObject({
      brandName: "Solstice",
    });

    fireEvent.change(screen.getByLabelText(/brand name/i), { target: { value: "" } });
    vi.advanceTimersByTime(500);
    expect(localStorage.getItem("brief:last")).toBeNull();
  });

  it("flushes pending autosave immediately on unmount", () => {
    vi.useFakeTimers();
    const { unmount } = render(<BrandBriefForm />);

    fireEvent.change(screen.getByLabelText(/brand name/i), { target: { value: "Solstice" } });
    expect(localStorage.getItem("brief:last")).toBeNull();

    unmount();
    expect(JSON.parse(localStorage.getItem("brief:last") ?? "null")).toMatchObject({
      brandName: "Solstice",
    });

    const { unmount: unmountCleared } = render(<BrandBriefForm />);
    fireEvent.change(screen.getByLabelText(/brand name/i), { target: { value: "" } });
    expect(localStorage.getItem("brief:last")).not.toBeNull();

    unmountCleared();
    expect(localStorage.getItem("brief:last")).toBeNull();
  });

  it("flushes pending autosave immediately on window pagehide", () => {
    vi.useFakeTimers();
    render(<BrandBriefForm />);

    fireEvent.change(screen.getByLabelText(/brand name/i), { target: { value: "Aurora" } });
    expect(localStorage.getItem("brief:last")).toBeNull();

    fireEvent(window, new Event("pagehide"));
    expect(JSON.parse(localStorage.getItem("brief:last") ?? "null")).toMatchObject({
      brandName: "Aurora",
    });
  });
});
