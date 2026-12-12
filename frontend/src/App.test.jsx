import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";

beforeEach(() => {
  window.history.replaceState({}, "", "/");
  // the app checks the session on load; answer as a logged-out user
  vi.stubGlobal(
    "fetch",
    vi.fn(
      async () =>
        new Response(JSON.stringify({ detail: "Missing refresh token" }), {
          status: 401,
        }),
    ),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("App", () => {
  it("navigates from the landing page to sign in", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("link", { name: "Sign in" }));

    expect(screen.getByText("Welcome back")).toBeTruthy();
    expect(screen.getByLabelText("Username")).toBeTruthy();
    expect(screen.getByLabelText("Password")).toBeTruthy();
  });

  it("sends logged-out visitors from the dashboard to sign in", async () => {
    window.history.replaceState({}, "", "/dashboard");
    render(<App />);

    expect(await screen.findByText("Welcome back")).toBeTruthy();
    expect(window.location.pathname).toBe("/login");
  });
});
