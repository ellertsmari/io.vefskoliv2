import { fireEvent, render, screen } from "@testing-library/react";
import PublishDialog from "../../app/LMS/portfolio/publish/PublishDialog";

describe("PublishDialog", () => {
  it("requires acknowledgement before publishing a changed slug and lists server link errors", async () => {
    const onPublish = jest.fn().mockResolvedValue({
      success: false,
      message: "Invalid input provided",
      errors: {
        "content.projects[0].liveUrl": [
          "Invalid link: javascript:alert(1)",
        ],
      },
    });

    render(
      <PublishDialog
        open
        slug="new-address"
        onSlugChange={jest.fn()}
        publishedSlug="old-address"
        visibility="public"
        onVisibilityChange={jest.fn()}
        siteOrigin="https://example.com"
        onClose={jest.fn()}
        onPublish={onPublish}
      />
    );

    expect(
      screen.getByText(/old address stops working and shared links will break/i)
    ).toBeInTheDocument();

    const publishButton = screen.getByRole("button", {
      name: "Publish portfolio",
    });
    expect(publishButton).toBeDisabled();

    fireEvent.click(
      screen.getByRole("checkbox", {
        name: /changing the address breaks old links/i,
      })
    );
    expect(publishButton).toBeEnabled();

    fireEvent.click(publishButton);

    expect(onPublish).toHaveBeenCalledTimes(1);
    const invalidLink = await screen.findByText(
      "content.projects[0].liveUrl"
    );
    expect(invalidLink.closest("li")).toHaveTextContent(
      "Invalid link: javascript:alert(1)"
    );
  });

  it("copies the published URL and confirms the copy", async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    render(
      <PublishDialog
        open
        slug="anna"
        onSlugChange={jest.fn()}
        publishedSlug="anna"
        visibility="public"
        onVisibilityChange={jest.fn()}
        siteOrigin="https://example.com"
        onClose={jest.fn()}
        onPublish={jest.fn()}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Copy link" }));

    expect(writeText).toHaveBeenCalledWith(
      "https://example.com/portfolio/anna"
    );
    expect(await screen.findByRole("status")).toHaveTextContent("Link copied.");
  });

  it("shows a warning when publishing succeeded but the local draft could not be cleared", async () => {
    render(
      <PublishDialog
        open
        slug="anna"
        onSlugChange={jest.fn()}
        publishedSlug={null}
        visibility="public"
        onVisibilityChange={jest.fn()}
        siteOrigin="https://example.com"
        onClose={jest.fn()}
        onPublish={jest.fn().mockResolvedValue({
          success: true,
          data: { slug: "anna" },
          message:
            "Portfolio published, but the saved browser draft could not be cleared.",
        })}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Publish portfolio" }));

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Portfolio published, but the saved browser draft could not be cleared."
    );
  });
});
