import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { EmptyState } from "@/components/shared/empty-state";
import { Database } from "lucide-react";

describe("EmptyState", () => {
  it("renders title and description", () => {
    render(
      <EmptyState
        title="No violations found"
        description="Try adjusting your filters"
      />
    );
    expect(screen.getByText("No violations found")).toBeInTheDocument();
    expect(screen.getByText("Try adjusting your filters")).toBeInTheDocument();
  });

  it("renders icon when provided", () => {
    render(<EmptyState icon={Database} title="No data" />);
    expect(screen.getByText("No data")).toBeInTheDocument();
  });

  it("renders action button and fires onClick", async () => {
    const onClick = vi.fn();
    render(
      <EmptyState
        title="Empty"
        action={{ label: "Refresh", onClick }}
      />
    );
    const button = screen.getByRole("button", { name: "Refresh" });
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });
});
