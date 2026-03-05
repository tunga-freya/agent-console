import React from "react";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import Dashboard from "@/components/Dashboard";

describe("Dashboard", () => {
  it("shows idle state when disconnected", () => {
    render(<Dashboard botState="idle" latency={null} isConnected={false} />);
    expect(screen.getByText("Idle")).toBeInTheDocument();
    expect(screen.getByText("Disconnected")).toBeInTheDocument();
  });

  it("shows listening state", () => {
    render(<Dashboard botState="listening" latency={null} isConnected={true} />);
    expect(screen.getByText("Listening")).toBeInTheDocument();
    expect(screen.getByText("Connected")).toBeInTheDocument();
  });

  it("shows thinking state", () => {
    render(<Dashboard botState="thinking" latency={null} isConnected={true} />);
    expect(screen.getByText("Thinking")).toBeInTheDocument();
  });

  it("shows speaking state", () => {
    render(<Dashboard botState="speaking" latency={null} isConnected={true} />);
    expect(screen.getByText("Speaking")).toBeInTheDocument();
  });

  it("displays latency in milliseconds when available", () => {
    render(<Dashboard botState="listening" latency={0.345} isConnected={true} />);
    expect(screen.getByText("345")).toBeInTheDocument();
    expect(screen.getByText("ms")).toBeInTheDocument();
  });

  it("shows dash when no latency data", () => {
    render(<Dashboard botState="listening" latency={null} isConnected={true} />);
    expect(screen.getByText("—")).toBeInTheDocument();
  });
});
