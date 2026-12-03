import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { LandingPage } from "~/components/landing/LandingPage";

describe("LandingPage (v6 Warm Minimalist HomePage)", () => {
  it("renders 5 sections without legacy scroll-jacking classes and exposes single h1", () => {
    const { container } = render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    );

    expect(container.querySelector(".lp-showcase-list")).toBeNull();
    expect(container.querySelector(".lp-gallery-track")).toBeNull();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByTestId("home-hero-section")).toBeInTheDocument();
    expect(screen.getByTestId("home-services-section")).toBeInTheDocument();
    expect(screen.getByTestId("home-categories-section")).toBeInTheDocument();
    expect(screen.getByTestId("home-featured-section")).toBeInTheDocument();
    expect(screen.getByTestId("home-curated-showcase")).toBeInTheDocument();
    expect(container.querySelector("#curated-showcase")).not.toBeNull();
  });
});
