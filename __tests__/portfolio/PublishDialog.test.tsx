import { fireEvent, render, screen } from "@testing-library/react";
import PublishDialog from "../../app/LMS/portfolio/publish/PublishDialog";
import styles from "../../app/LMS/portfolio/publish/PublishDialog.module.css";

describe("PublishDialog", () => {
  const deleteProps = {
    open: true,
    slug: "anna",
    onSlugChange: jest.fn(),
    publishedSlug: "anna",
    visibility: "public" as const,
    onVisibilityChange: jest.fn(),
    siteOrigin: "https://example.com",
    onClose: jest.fn(),
    onPublish: jest.fn(),
  };

  it("focuses Cancel during deletion confirmation and returns focus on cancel", () => {
    const onDelete = jest.fn();
    render(<PublishDialog {...deleteProps} onDelete={onDelete} />);

    fireEvent.click(screen.getByRole("button", { name: "Delete my portfolio" }));
    const cancel = screen.getByRole("button", { name: "Cancel" });
    expect(cancel).toHaveFocus();
    expect(screen.getByRole("button", { name: "Confirm deletion" })).toHaveClass(
      styles.destructiveButton
    );
    expect(screen.getByRole("button", { name: "Publish portfolio" })).toBeDisabled();

    fireEvent.click(cancel);
    expect(onDelete).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Delete my portfolio" })).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Confirm deletion" })).not.toBeInTheDocument();
  });

  it("focuses the success message after confirming deletion", async () => {
    const onDelete = jest.fn().mockResolvedValue({ success: true, data: undefined });
    const { rerender } = render(<PublishDialog {...deleteProps} onDelete={onDelete} />);

    fireEvent.click(screen.getByRole("button", { name: "Delete my portfolio" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm deletion" }));

    const message = await screen.findByText("Portfolio deleted. Your local draft is still saved.");
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(message).toHaveAttribute("role", "status");
    expect(message).toHaveAttribute("tabindex", "-1");
    expect(message).toHaveFocus();

    rerender(<PublishDialog {...deleteProps} publishedSlug={null} onDelete={onDelete} />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete my portfolio" })).not.toBeInTheDocument();
    expect(message).toHaveFocus();
  });

  it("keeps confirmation available when deletion fails", async () => {
    const onDelete = jest.fn().mockResolvedValue({ success: false, message: "Delete failed." });
    render(<PublishDialog {...deleteProps} onDelete={onDelete} />);

    fireEvent.click(screen.getByRole("button", { name: "Delete my portfolio" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm deletion" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Delete failed.");
    expect(screen.getByRole("button", { name: "Confirm deletion" })).toBeEnabled();
    expect(screen.queryByText("Portfolio deleted. Your local draft is still saved.")).not.toBeInTheDocument();
  });

  it("requires acknowledgement before publishing a changed slug and shows friendly server link errors", async () => {
    const onPublish = jest.fn().mockResolvedValue({
      success: false,
      message: "Invalid input provided",
      errors: {
        "content.projects[0].liveUrl": [
          "Project 1: the live link must start with http:// or https://.",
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
    expect(
      await screen.findByText(
        "Project 1: the live link must start with http:// or https://."
      )
    ).toBeInTheDocument();
    expect(screen.queryByText("content.projects[0].liveUrl")).toBeNull();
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

 test("announces success on every publish", async () => {
   const onPublish = jest.fn().mockResolvedValue({ success: true, data: { slug: "anna" } });
   render(<PublishDialog open slug="anna" onSlugChange={jest.fn()} publishedSlug="anna" visibility="public" onVisibilityChange={jest.fn()} siteOrigin="https://example.com" onClose={jest.fn()} onPublish={onPublish} />);
   expect(screen.queryByText(/Your portfolio is live!/i)).not.toBeInTheDocument();
   fireEvent.click(screen.getByRole("button", { name: "Publish portfolio" }));
   expect(await screen.findByRole("status")).toHaveTextContent("Your portfolio is live!");
   fireEvent.click(screen.getByRole("button", { name: "Publish portfolio" }));
   expect(await screen.findByRole("status")).toHaveTextContent("Your portfolio is live!");
   expect(onPublish).toHaveBeenCalledTimes(2);
 });
