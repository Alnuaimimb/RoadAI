import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { StatusPill } from "@/components/shared/status-pill";

describe("StatusPill", () => {
  it("renders pending status with amber styling", () => {
    render(<StatusPill status="pending" />);
    const badge = screen.getByText("قيد المراجعة");
    expect(badge).toBeInTheDocument();
    expect(badge.className).toContain("amber");
  });

  it("renders verified status with green styling", () => {
    render(<StatusPill status="verified" />);
    const badge = screen.getByText("تم التحقق");
    expect(badge).toBeInTheDocument();
    expect(badge.className).toContain("green");
  });

  it("renders rejected status with red styling", () => {
    render(<StatusPill status="rejected" />);
    const badge = screen.getByText("مرفوض");
    expect(badge).toBeInTheDocument();
    expect(badge.className).toContain("red");
  });

  it("uses custom label when provided", () => {
    render(<StatusPill status="pending" label="بانتظار المراجعة" />);
    expect(screen.getByText("بانتظار المراجعة")).toBeInTheDocument();
  });
});
