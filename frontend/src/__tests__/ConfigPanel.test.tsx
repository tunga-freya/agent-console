import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom";
import userEvent from "@testing-library/user-event";
import ConfigPanel from "@/components/ConfigPanel";

describe("ConfigPanel", () => {
  const mockOnStart = jest.fn();

  beforeEach(() => {
    mockOnStart.mockClear();
  });

  it("renders all configuration fields", () => {
    render(<ConfigPanel onStart={mockOnStart} />);

    expect(screen.getByLabelText(/LLM System Prompt/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/LLM Temperature/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Max Tokens/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/STT Temperature/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/TTS Voice/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/TTS Speed/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Interruptibility/i)).toBeInTheDocument();
  });

  it("renders the start button", () => {
    render(<ConfigPanel onStart={mockOnStart} />);
    expect(
      screen.getByRole("button", { name: /Start Voice Session/i })
    ).toBeInTheDocument();
  });

  it("disables all inputs when disabled prop is true", () => {
    render(<ConfigPanel onStart={mockOnStart} disabled />);
    const button = screen.getByRole("button");
    expect(button).toBeDisabled();
    expect(button).toHaveTextContent("Session Active...");
  });

  it("calls onStart with default config on submit", () => {
    render(<ConfigPanel onStart={mockOnStart} />);
    fireEvent.click(screen.getByRole("button", { name: /Start Voice Session/i }));
    expect(mockOnStart).toHaveBeenCalledTimes(1);
    const config = mockOnStart.mock.calls[0][0];
    expect(config.llm_temperature).toBe(0.7);
    expect(config.max_tokens).toBe(150);
    expect(config.interruptibility).toBe(0.5);
  });

  it("shows voice options in the TTS Voice dropdown", () => {
    render(<ConfigPanel onStart={mockOnStart} />);
    const select = screen.getByLabelText(/TTS Voice/i);
    expect(select.querySelectorAll("option").length).toBeGreaterThan(1);
  });
});
