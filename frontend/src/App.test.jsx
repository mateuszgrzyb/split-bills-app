import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import App from "./App";

beforeEach(() => {
  window.history.replaceState({}, "", "/");
});

afterEach(cleanup);

describe("App", () => {
  it("navigates from the landing page to sign in", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("link", { name: "Sign in" }));

    expect(
      screen.getByRole("heading", { name: "Let's get things sorted." }),
    ).toBeTruthy();
    expect(screen.getByPlaceholderText("Enter your password")).toBeTruthy();
  });
});
