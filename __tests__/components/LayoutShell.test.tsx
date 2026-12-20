/**
 * @jest-environment jsdom
 */
import { render, screen } from "@testing-library/react";
import { usePathname } from "next/navigation";
import { LayoutShell, isStandalonePath } from "app/components/navigation/LayoutShell";

jest.mock("next/navigation", () => ({
  usePathname: jest.fn(),
}));

const renderAt = (pathname: string, isLoggedIn = true) => {
  (usePathname as jest.Mock).mockReturnValue(pathname);
  return render(
    <LayoutShell
      isLoggedIn={isLoggedIn}
      standalone={<p>standalone page</p>}
      withLms={<p>LMS layout</p>}
    />
  );
};

describe("isStandalonePath", () => {
  it.each(["/LMS/portfolio", "/portfolio/anna", "/projects/first-website", "/showcase", "/judge/abc"])(
    "renders %s without the LMS layout",
    (pathname) => {
      expect(isStandalonePath(pathname, true)).toBe(true);
    }
  );

  it.each(["/LMS/dashboard", "/LMS/groups", "/guides"])("keeps the LMS layout on %s", (pathname) => {
    expect(isStandalonePath(pathname, true)).toBe(false);
  });

  it("shows the landing page on its own only when not logged in", () => {
    expect(isStandalonePath("/", false)).toBe(true);
    expect(isStandalonePath("/", true)).toBe(false);
  });
});

describe("LayoutShell", () => {
  it("shows the portfolio builder without the LMS header", () => {
    renderAt("/LMS/portfolio");

    expect(screen.getByText("standalone page")).toBeInTheDocument();
    expect(screen.queryByText("LMS layout")).not.toBeInTheDocument();
  });

  // The root layout is not rendered again on a link click, so the choice
  // must follow the new address (it used to keep the LMS header).
  it("drops the LMS header when you follow a link from the LMS to the builder", () => {
    const { rerender } = renderAt("/LMS/dashboard");
    expect(screen.getByText("LMS layout")).toBeInTheDocument();

    (usePathname as jest.Mock).mockReturnValue("/LMS/portfolio");
    rerender(
      <LayoutShell
        isLoggedIn
        standalone={<p>standalone page</p>}
        withLms={<p>LMS layout</p>}
      />
    );

    expect(screen.getByText("standalone page")).toBeInTheDocument();
    expect(screen.queryByText("LMS layout")).not.toBeInTheDocument();
  });
});
