// @vitest-environment jsdom
/**
 * Component tests: what students and staff actually see and press.
 * Server actions are mocked, so these check rendering, ARIA state and wiring — and run axe on every render.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";

vi.mock("@/app/actions", () => ({
  setMealAction: vi.fn(async () => ({ ok: true, message: "Saved" })),
  complaintAction: vi.fn(async () => ({ ok: true, message: "Complaint logged" })),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { setMealAction, complaintAction } from "@/app/actions";
import { toast } from "sonner";
import { MealToggle } from "@/components/meal-pass";
import { NewComplaintButton } from "@/components/student-requests";
import { ScanResultCard, scanDetail } from "@/components/scanner";
import { CardHeader, StatCard } from "@/components/ui";
import { MobileMenu } from "@/components/mobile-menu";

/** Fails the test with a readable list if axe finds any WCAG 2.1 A/AA problem in the rendered markup. */
async function expectNoA11yViolations(root: Element = document.body) {
  const r = await axe.run(root, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    rules: { "color-contrast": { enabled: false } }, // jsdom has no layout or computed colours
  });
  expect(r.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

describe("MealToggle", () => {
  const props = { date: "2026-12-09", slot: "lunch" as const, rebate: 30, cutoffLabel: "10:00 AM" };

  it("shows the current choice with aria-pressed and the rebate on Skip", async () => {
    render(<MealToggle {...props} eating locked={false} />);
    expect(screen.getByRole("button", { name: /I'm Eating/ })).toHaveProperty("ariaPressed", "true");
    expect(screen.getByRole("button", { name: /Skip \(\+₹30\)/ })).toHaveProperty("ariaPressed", "false");
    expect(screen.getByText("Cutoff 10:00 AM")).toBeTruthy();
    await expectNoA11yViolations();
  });

  it("calls the server action with the slot and date when the student skips", async () => {
    render(<MealToggle {...props} eating locked={false} />);
    await userEvent.click(screen.getByRole("button", { name: /Skip/ }));
    await waitFor(() => expect(setMealAction).toHaveBeenCalledWith("2026-12-09", "lunch", false));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Saved"));
  });

  it("replaces the buttons with a locked label after the cutoff", async () => {
    render(<MealToggle {...props} eating={false} locked />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText(/Locked \(cutoff 10:00 AM\) • Skipped/)).toBeTruthy();
    await expectNoA11yViolations();
  });

  it("hides the rebate for pay-per-meal students", () => {
    render(<MealToggle {...props} rebate={0} eating locked={false} compact />);
    expect(screen.getByRole("button", { name: "Skip" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Eat" })).toBeTruthy();
  });
});

describe("New complaint dialog", () => {
  it("opens an accessible dialog, moves focus into it and closes on Escape", async () => {
    render(<NewComplaintButton />);
    await userEvent.click(screen.getByRole("button", { name: /New Complaint/ }));
    const dialog = screen.getByRole("dialog", { name: "Raise a complaint" });
    expect(dialog.contains(document.activeElement)).toBe(true);
    await expectNoA11yViolations();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("sends the chosen category, title and details", async () => {
    render(<NewComplaintButton />);
    await userEvent.click(screen.getByRole("button", { name: /New Complaint/ }));
    await userEvent.click(screen.getByRole("button", { name: "Hygiene" }));
    expect(screen.getByRole("button", { name: "Hygiene" })).toHaveProperty("ariaPressed", "true");
    await userEvent.type(screen.getByLabelText("Title"), "Dirty plates");
    await userEvent.type(screen.getByLabelText("Details"), "Plates at counter 2 had food stuck on them.");
    await userEvent.click(screen.getByRole("button", { name: /Submit/ }));
    await waitFor(() =>
      expect(complaintAction).toHaveBeenCalledWith("hygiene", "Dirty plates", "Plates at counter 2 had food stuck on them."),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

describe("Scanner result card", () => {
  const student = { name: "Aarav Sharma", rollNo: "CS21", hostel: "H1", room: "204", plan: "payg", wallet: 410 };

  it("announces results politely and starts empty", async () => {
    const { container } = render(<ScanResultCard result={null} />);
    expect(container.firstElementChild?.getAttribute("aria-live")).toBe("polite");
    expect(screen.getByText("Scan result appears here.")).toBeTruthy();
  });

  it("shows ALLOW with the student and the charge", async () => {
    render(<ScanResultCard result={{ ok: true, student, charge: 60, slot: "lunch" }} />);
    expect(screen.getByText("ALLOW")).toBeTruthy();
    expect(screen.getByText("Aarav Sharma")).toBeTruthy();
    expect(screen.getByText("₹60 charged from wallet • balance ₹410")).toBeTruthy();
    await expectNoA11yViolations();
  });

  it("shows DENY with the reason", () => {
    render(<ScanResultCard result={{ ok: false, reason: "Pass expired — ask the student to refresh." }} />);
    expect(screen.getByText("DENY")).toBeTruthy();
    expect(screen.getByText(/Pass expired/)).toBeTruthy();
  });

  it("describes plan-covered meals and guest notes", () => {
    expect(scanDetail({ ok: true, student, slot: "dinner" })).toBe("Covered by monthly plan • dinner");
    expect(scanDetail({ ok: true, note: "Prepaid guest meal" })).toBe("Prepaid guest meal");
  });
});

describe("Shared UI", () => {
  it("card titles are level-2 headings so page outlines stay in order", () => {
    render(<CardHeader title="Today's menu" subtitle="4 meals" />);
    expect(screen.getByRole("heading", { level: 2, name: "Today's menu" })).toBeTruthy();
  });

  it("stat cards render label, value and sub-text", async () => {
    render(<StatCard label="Meals this month" value={42} sub="Scanned at the counter" />);
    expect(screen.getByText("Meals this month")).toBeTruthy();
    expect(screen.getByText("42")).toBeTruthy();
    await expectNoA11yViolations();
  });
});

describe("Mobile menu", () => {
  it("is a labelled modal dialog that takes focus and closes on Escape", async () => {
    const onClose = vi.fn();
    render(
      <MobileMenu onClose={onClose}>
        <nav aria-label="Main">
          <a href="/student/dashboard">Dashboard</a>
        </nav>
      </MobileMenu>,
    );
    const dialog = screen.getByRole("dialog", { name: "Navigation menu" });
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "Dashboard" }));
    await expectNoA11yViolations();
    await userEvent.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalled();
  });
});

describe("axe helper", () => {
  it("really fails on an unlabelled field, so the checks above mean something", async () => {
    render(<input type="text" />);
    const r = await axe.run(document.body, { runOnly: { type: "tag", values: ["wcag2a"] } });
    expect(r.violations.map((v) => v.id)).toContain("label");
    await expect(expectNoA11yViolations()).rejects.toThrow();
  });
});
