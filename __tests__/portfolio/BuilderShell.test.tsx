import { upload } from "@vercel/blob/client";
import { mockLocalDraft } from "utils/portfolio/mockPortfolio";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import PortfolioBuilderPage from "../../app/LMS/portfolio/page";
import { publishPortfolio } from "serverActions/portfolio/publish";
import { getPortfolioAvatar } from "serverActions/portfolio/getPortfolioAvatar";
import { getPortfolioUser } from "serverActions/portfolio/getPortfolioUser";
import ProjectsStep from "../../app/LMS/portfolio/steps/ProjectsStep";
import type { PortfolioProject } from "../../types/portfolioTypes";

jest.mock("serverActions/portfolio/getMyPortfolio", () => ({
  getMyPortfolio: jest.fn().mockResolvedValue({
    success: true,
    data: null,
  }),
}));

jest.mock("serverActions/portfolio/getPortfolioStudentId", () => ({
  getPortfolioStudentId: jest.fn().mockResolvedValue("test-student"),
}));

jest.mock("serverActions/portfolio/getPortfolioAvatar", () => ({
  getPortfolioAvatar: jest.fn().mockResolvedValue(null),
}));

jest.mock("serverActions/portfolio/getPortfolioUser", () => ({
  getPortfolioUser: jest.fn().mockResolvedValue({ name: "Anna Jónsdóttir", avatarUrl: null }),
}));

jest.mock("serverActions/portfolio/getMyGuideReturns", () => ({
  getMyGuideReturns: jest.fn().mockResolvedValue({
    success: true,
    data: [
      {
        id: "return-1",
        projectName: "Guide project",
        guideTitle: "Web design",
        moduleNumber: 2,
        description: "",
        imageUrl: null,
        projectUrl: "https://example.com/source",
        liveVersion: "https://example.com/live",
      },
    ],
  }),
}));

jest.mock("serverActions/portfolio/getMyShowcaseTeams", () => ({
  getMyShowcaseTeams: jest.fn().mockResolvedValue({
    success: true,
    data: [],
  }),
}));

jest.mock("@vercel/blob/client", () => ({ upload: jest.fn() }));

jest.mock("serverActions/portfolio/publish", () => ({
  publishPortfolio: jest.fn(),
}));

describe("Portfolio Builder shell", () => {
  beforeEach(() => {
    window.localStorage.clear();
    jest.clearAllMocks();
    jest.useFakeTimers();
    jest.mocked(publishPortfolio).mockReset();

    // Provide a project ID generator in the Jest environment.
    Object.defineProperty(window.crypto, "randomUUID", {
      configurable: true,
      value: jest.fn(() => "test-project-id"),
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test("saves a Figma link in the project draft and shows it in the preview", async () => {
    render(<PortfolioBuilderPage />);
    await screen.findByText("Not published yet");
    fireEvent.click(screen.getByRole("button", { name: /^Projects(, done)?$/ }));
    fireEvent.click(screen.getByRole("button", { name: /Add your own project/i }));

    const figmaUrl = "https://www.figma.com/design/example";
    fireEvent.change(screen.getByRole("textbox", { name: "Figma link" }), {
      target: { value: figmaUrl },
    });

    expect(screen.getByRole("link", { name: "Figma" })).toHaveAttribute("href", figmaUrl);

    // Advance timers to allow debounced autosave to complete
    act(() => {
      jest.advanceTimersByTime(2000);
    });

    // Check localStorage was updated
    const saved = JSON.parse(localStorage.getItem("portfolio-draft:test-student") || "{}");
    expect(saved.content?.projects[0].figmaUrl).toBe(figmaUrl);
  });

  test.each([
    ["Live URL", "Live page"],
    ["GitHub link", "GitHub"],
    ["Figma link", "Figma"],
  ])("validates the %s before showing its link", async (label, linkName) => {
    render(<PortfolioBuilderPage />);
    await screen.findByText("Not published yet");
    fireEvent.click(screen.getByRole("button", { name: /^Projects(, done)?$/ }));
    fireEvent.click(screen.getByRole("button", { name: /Add your own project/i }));

    const input = screen.getByRole("textbox", { name: label });
    const preview = within(screen.getByLabelText("Portfolio preview"));
    fireEvent.change(input, { target: { value: "not a link" } });
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Enter a valid link starting with http:// or https://.");
    expect(preview.queryByRole("link", { name: linkName })).not.toBeInTheDocument();

    fireEvent.change(input, { target: { value: "https://example.com/project" } });
    expect(input).toHaveAttribute("aria-invalid", "false");
    expect(preview.getByRole("link", { name: linkName })).toHaveAttribute(
      "href",
      "https://example.com/project"
    );
    fireEvent.change(input, { target: { value: "" } });
    expect(input).toHaveAttribute("aria-invalid", "false");
    expect(preview.queryByRole("link", { name: linkName })).not.toBeInTheDocument();
  });

  test("updates the live preview and retains profile edits across steps", async () => {
    localStorage.clear();
    render(<PortfolioBuilderPage />);
    await screen.findByText("Not published yet");
    fireEvent.change(screen.getByLabelText("Role / headline"), { target: { value: "My live headline" } });
    expect(screen.getByText("My live headline")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^Projects(, done)?$/ }));
    await screen.findByText("Guide project");
    fireEvent.click(screen.getByRole("button", { name: /^Profile(, done)?$/ }));
    expect(screen.getByLabelText("Role / headline")).toHaveValue("My live headline");
  });

  test("styles the name and the second line from the Theme step", async () => {
    localStorage.clear();
    render(<PortfolioBuilderPage />);
    await screen.findByText("Not published yet");
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "Anna Jónsdóttir" },
    });
    fireEvent.change(screen.getByLabelText("Second line"), {
      target: { value: "Creative thinker." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Theme" }));

    // Today's look is the default
    const nameStyle = screen.getByRole("group", { name: "Last name style" });
    const taglineStyle = screen.getByRole("group", { name: "Second line style" });
    expect(within(nameStyle).getByRole("button", { name: "Outline" })).toHaveAttribute("aria-pressed", "true");
    expect(within(taglineStyle).getByRole("button", { name: "Regular" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByLabelText("Name font")).toHaveValue("inter");
    expect(screen.getByLabelText("Second line font")).toHaveValue("dmSerif");

    fireEvent.click(within(nameStyle).getByRole("button", { name: "Filled" }));
    fireEvent.change(screen.getByLabelText("Name font"), {
      target: { value: "spaceGrotesk" },
    });
    fireEvent.click(within(taglineStyle).getByRole("button", { name: "Italic" }));
    fireEvent.change(screen.getByLabelText("Second line font"), {
      target: { value: "instrumentSerif" },
    });

    expect(within(nameStyle).getByRole("button", { name: "Filled" })).toHaveAttribute("aria-pressed", "true");

    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem("portfolio-draft:test-student") || "{}");
      expect(saved.content).toMatchObject({
        nameStyle: "filled",
        nameFont: "spaceGrotesk",
        taglineStyle: "italic",
        taglineFont: "instrumentSerif",
      });
    });
  });

  test("updates the accent color from HEX input or the color picker", async () => {
    localStorage.clear();
    render(<PortfolioBuilderPage />);
    await screen.findByText("Not published yet");
    fireEvent.change(screen.getByLabelText("Role / headline"), {
      target: { value: "Designer" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^Theme(, done)?$/ }));
    const trigger = screen.getByRole("button", { name: /accent colour picker/i });
    fireEvent.click(trigger);

    const dialog = screen.getByRole("dialog", { name: "Accent colour picker" });
    const hexInput = screen.getByRole("textbox", { name: "Accent color HEX value" });
    const preview = screen.getByLabelText("Portfolio preview");
    const portfolioPreview = preview.querySelector<HTMLElement>("[style]");
    expect(within(dialog).getByText(/Accent on white/)).toBeInTheDocument();
    expect(within(dialog).getByText(/Accent on black/)).toBeInTheDocument();
    expect(within(dialog).getByText(/Black text on accent.*normal text/)).toBeInTheDocument();
    expect(within(dialog).getByText(/Accent on Minimal background/)).toBeInTheDocument();

    await act(async () => {
      fireEvent.change(hexInput, { target: { value: "#12AB34" } });
      jest.advanceTimersByTime(2000);
      await Promise.resolve();
    });
    expect(portfolioPreview?.style.getPropertyValue("--portfolio-accent")).toBe("#12ab34");
    
    // Check localStorage was updated
    const saved = JSON.parse(localStorage.getItem("portfolio-draft:test-student") || "{}");
    expect(saved.content?.accentColor).toBe("#12ab34");

    fireEvent.change(hexInput, { target: { value: "#12AB3" } });
    expect(screen.getByRole("alert")).toHaveTextContent("Use a valid 6-digit HEX color.");
    expect(portfolioPreview?.style.getPropertyValue("--portfolio-accent")).toBe("#12ab34");

    fireEvent.click(within(dialog).getByRole("button", { name: "Use #6558eb" }));
    expect(hexInput).toHaveValue("#6558eb");
    expect(portfolioPreview?.style.getPropertyValue("--portfolio-accent")).toBe("#6558eb");

    fireEvent.change(within(dialog).getByRole("slider", { name: "Hue" }), {
      target: { value: "120" },
    });
    const hueAdjustedColor = (hexInput as HTMLInputElement).value;
    expect(hueAdjustedColor).not.toBe("#6558eb");
    expect(portfolioPreview?.style.getPropertyValue("--portfolio-accent")).toBe(hueAdjustedColor);
    
    // Advance timers for the hue adjustment autosave
    act(() => {
      jest.advanceTimersByTime(2000);
    });

    // Check localStorage was updated with the hue-adjusted color
    const savedAfterHue = JSON.parse(localStorage.getItem("portfolio-draft:test-student") || "{}");
    expect(savedAfterHue.content?.accentColor).toBe(hueAdjustedColor);

    fireEvent.click(within(dialog).getByRole("button", { name: "Close colour picker" }));
    expect(screen.queryByRole("dialog", { name: "Accent colour picker" })).toBeNull();
    expect(trigger).toHaveFocus();
  });

  test("returns focus to the accent button when the picker closes with Escape or outside click", async () => {
    localStorage.clear();
    render(<PortfolioBuilderPage />);
    await screen.findByText("Not published yet");
    fireEvent.click(screen.getByRole("button", { name: /^Theme(, done)?$/ }));
    const trigger = screen.getByRole("button", { name: /accent colour picker/i });

    fireEvent.click(trigger);
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Accent color HEX value" }), {
      key: "Escape",
    });
    expect(screen.queryByRole("dialog", { name: "Accent colour picker" })).toBeNull();
    expect(trigger).toHaveFocus();

    fireEvent.click(trigger);
    const studioRadio = screen.getByRole("radio", { name: /studio/i });
    studioRadio.focus();
    fireEvent.click(studioRadio);
    expect(screen.queryByRole("dialog", { name: "Accent colour picker" })).toBeNull();
    expect(studioRadio).toHaveFocus();
  });

  test("checks black text at 4.5:1 and accent text on the selected theme background", async () => {
    localStorage.clear();
    render(<PortfolioBuilderPage />);
    await screen.findByText("Not published yet");
    fireEvent.click(screen.getByRole("button", { name: /^Theme(, done)?$/ }));
    fireEvent.click(screen.getByRole("radio", { name: /editorial/i }));
    const trigger = screen.getByRole("button", { name: /accent colour picker/i });
    fireEvent.click(trigger);

    const dialog = screen.getByRole("dialog", { name: "Accent colour picker" });
    const hexInput = screen.getByRole("textbox", { name: "Accent color HEX value" });
    await act(async () => {
      fireEvent.change(hexInput, { target: { value: "#E7E7E4" } });
      await Promise.resolve();
    });
    expect(
      within(dialog).getByText(/Accent on Editorial background 1\.0:1 — Needs stronger contrast/)
    ).toBeInTheDocument();

    await act(async () => {
      fireEvent.change(hexInput, { target: { value: "#737373" } });
      await Promise.resolve();
    });
    expect(
      within(dialog).getByText(/Black text on accent 4\.4:1 — Needs stronger contrast for normal text/)
    ).toBeInTheDocument();

    const studioRadio = screen.getByRole("radio", { name: /studio/i });
    studioRadio.focus();
    fireEvent.click(studioRadio);
    expect(studioRadio).toHaveFocus();
    fireEvent.click(trigger);
    await act(async () => {
      fireEvent.change(screen.getByRole("textbox", { name: "Accent color HEX value" }), {
        target: { value: "#19181B" },
      });
      await Promise.resolve();
    });
    expect(
      screen.getByText(/Accent on Studio background 1\.0:1 — Needs stronger contrast/)
    ).toBeInTheDocument();
  });

  test("saves uploaded CV in the draft and restores it after reopening", async () => {
    // Temporarily use real timers for this test since it relies on async upload promise
    jest.useRealTimers();

    const url = "https://blob.example/student-cv.pdf";
    (upload as jest.Mock).mockResolvedValue({ url });
    const first = render(<PortfolioBuilderPage />);
    await screen.findByText("Not published yet");
    fireEvent.click(screen.getByRole("button", { name: /^Contact(, done)?$/ }));
    fireEvent.change(screen.getByLabelText("Upload CV"), {
      target: { files: [new File(["pdf"], "cv.pdf", { type: "application/pdf" })] },
    });
    
    // With real timers, the debounce should still work naturally
    await waitFor(
      () => {
        const saved = JSON.parse(localStorage.getItem("portfolio-draft:test-student") || "{}");
        expect(saved.content?.contact.cvUrl).toBe(url);
      },
      { timeout: 5000 }
    );
    
    first.unmount();
    render(<PortfolioBuilderPage />);
    await screen.findByText("Not published yet");
    fireEvent.click(screen.getByRole("button", { name: /^Contact(, done)?$/ }));
    expect(await screen.findByRole("link", { name: "View uploaded CV" })).toHaveAttribute("href", url);
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    
    await waitFor(
      () => {
        const saved = JSON.parse(localStorage.getItem("portfolio-draft:test-student") || "{}");
        expect(saved.content?.contact.cvUrl).toBe("");
      },
      { timeout: 5000 }
    );

    // Restore fake timers for other tests
    jest.useFakeTimers();
  });

  test("each project keeps its own technology input when another project is removed", async () => {
    function TestProjects() {
      const [projects, setProjects] = useState<PortfolioProject[]>([
        { id: "first", title: "First", description: "", imageUrl: null, technologies: [] },
        { id: "second", title: "Second", description: "", imageUrl: null, technologies: [] },
      ]);

      return (
        <ProjectsStep
          projects={projects}
          addProject={() => {}}
          updateProject={(id, updatedProject) =>
            setProjects((current) =>
              current.map((project) =>
                project.id === id ? updatedProject : project
              )
            )
          }
          removeProject={(id) =>
            setProjects((current) => current.filter((project) => project.id !== id))
          }
          reorderProject={jest.fn()}
        />
      );
    }

    render(<TestProjects />);
    await waitFor(() => expect(screen.queryByRole("status")).not.toBeInTheDocument());
    const [first, second] = screen.getAllByRole("textbox", { name: "New technology" });
    fireEvent.change(first, { target: { value: "React" } });
    fireEvent.change(second, { target: { value: "TypeScript" } });
    expect(first).toHaveValue("React");
    expect(second).toHaveValue("TypeScript");

    fireEvent.keyDown(first, { key: "Enter" });
    expect(screen.getByRole("button", { name: "Remove React" })).toBeInTheDocument();
    expect(first).toHaveValue("");
    expect(second).toHaveValue("TypeScript");

    fireEvent.click(screen.getByRole("button", { name: "Remove First" }));
    expect(screen.getByRole("textbox", { name: "New technology" })).toHaveValue("TypeScript");
    fireEvent.keyDown(screen.getByRole("textbox", { name: "New technology" }), { key: "Enter" });
    expect(screen.getByRole("button", { name: "Remove TypeScript" })).toBeInTheDocument();
  });

  test("selects course submissions as compact portfolio cards and keeps custom projects available", async () => {
    function TestProjects() {
      const [projects, setProjects] = useState<PortfolioProject[]>([
      ]);

      return (
        <ProjectsStep
          projects={projects}
          addProject={(newProject) =>
            setProjects((current) => [
              ...current,
              newProject ?? {
                id: `custom-${current.length}`,
                source: "custom",
                title: "",
                description: "",
                imageUrl: null,
                technologies: [],
              },
            ])
          }
          updateProject={(id, updatedProject) =>
            setProjects((current) =>
              current.map((project) =>
                project.id === id ? updatedProject : project
              )
            )
          }
          removeProject={(id) =>
            setProjects((current) =>
              current.filter((project) => project.id !== id)
            )
          }
          reorderProject={() => {}}
        />
      );
    }

    render(<TestProjects />);
    const addSubmission = await screen.findByRole("button", {
      name: "Add Guide project to portfolio",
    });
    expect(screen.getByText("Web design · Module 2")).toBeInTheDocument();
    fireEvent.click(addSubmission);

    expect(screen.getByText("1/6 selected")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Guide project" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Drag Guide project to reorder" })
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Project title")).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Remove Guide project" })
    );
    expect(screen.getByText("0/6 selected")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "+ Add your own project" }));
    expect(screen.getByLabelText("Project title")).toBeInTheDocument();
  });

  test("shows four steps and starts on Profile", async () => {
    render(<PortfolioBuilderPage />);

    await screen.findByText("Not published yet");
    expect(screen.getByRole("navigation", { name: "Portfolio builder steps" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Tell your story" })).toBeInTheDocument();
    expect(screen.getByText("Step 1 of 4")).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toBeInTheDocument();
  });

  test("switches to each portfolio step", async () => {
    render(<PortfolioBuilderPage />);
    await screen.findByText("Not published yet");

    fireEvent.click(screen.getByRole("button", { name: /^Projects(, done)?$/ }));
    expect(screen.getByRole("heading", { name: "Choose your best work" })).toBeInTheDocument();
    await screen.findByText("Guide project");
    expect(
      screen.getByRole("button", { name: /Add your own project/i })
    ).toBeInTheDocument();
    expect(screen.getByText("Step 2 of 4")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^Theme(, done)?$/ }));
    expect(screen.getByRole("heading", { name: "Pick a look" })).toBeInTheDocument();
    expect(screen.getByRole("radiogroup", { name: "Portfolio theme" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /minimal/i })).toBeChecked();
    expect(screen.getByRole("radio", { name: /editorial/i })).not.toBeChecked();
    expect(screen.getByRole("radio", { name: /studio/i })).not.toBeChecked();
    expect(screen.getByText("White, high contrast")).toBeInTheDocument();
    expect(screen.getByText("Soft grey")).toBeInTheDocument();
    expect(screen.getByText("Dark, high contrast")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: /studio/i }));
    expect(screen.getByRole("radio", { name: /studio/i })).toBeChecked();
    expect(screen.getByRole("button", { name: "Studio", pressed: true })).toBeInTheDocument();
    // The theme buttons under the preview change the theme too, and the Theme step follows.
    fireEvent.click(screen.getByRole("button", { name: "Editorial" }));
    expect(screen.getByRole("button", { name: "Editorial", pressed: true })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Studio", pressed: false })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /editorial/i })).toBeChecked();
    expect(screen.getByText("Step 3 of 4")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^Contact(, done)?$/ }));
    expect(screen.getByRole("heading", { name: "Help them reach you" })).toBeInTheDocument();
    expect(screen.getByLabelText(/Email \(optional\)/)).toBeInTheDocument();
    expect(screen.getByText("Step 4 of 4")).toBeInTheDocument();
  });

  test("Next goes through the steps, scrolls the panel up and focuses the new heading", async () => {
    // jsdom has no scrollIntoView.
    const scrollIntoView = jest.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    render(<PortfolioBuilderPage />);
    await screen.findByText("Not published yet");

    fireEvent.click(screen.getByRole("button", { name: "Next: Projects" }));
    expect(screen.getByRole("heading", { name: "Choose your best work" })).toHaveFocus();
    expect(scrollIntoView).toHaveBeenCalledWith({ block: "start" });

    fireEvent.click(screen.getByRole("button", { name: "Next: Theme" }));
    expect(screen.getByRole("heading", { name: "Pick a look" })).toHaveFocus();

    fireEvent.click(screen.getByRole("button", { name: "Next: Contact" }));
    expect(screen.getByRole("heading", { name: "Help them reach you" })).toHaveFocus();
    expect(screen.queryByRole("button", { name: /^Next:/ })).not.toBeInTheDocument();
  });

  test("the last step's Publish button opens the publish dialog", async () => {
    Element.prototype.scrollIntoView = jest.fn();
    render(<PortfolioBuilderPage />);
    await screen.findByText("Not published yet");
    fireEvent.click(screen.getByRole("button", { name: /^Contact(, done)?$/ }));

    const panel = screen.getByRole("region", { name: "Portfolio step settings" });
    fireEvent.click(within(panel).getByRole("button", { name: "Publish portfolio" }));

    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  test("renders the real PortfolioView and switches device widths", async () => {
    const savedDraft = {
      ...mockLocalDraft,
      basedOn: null,
      content: {
        ...mockLocalDraft.content,
        theme: "minimal",
        projects: [{ ...mockLocalDraft.content.projects[0], title: "My saved project" }],
      },
    };
    localStorage.setItem("portfolio-draft:test-student", JSON.stringify(savedDraft));
    const { container } = render(<PortfolioBuilderPage />);
    await screen.findByText("Not published yet");

    expect(screen.getByText("My saved project")).toBeInTheDocument();
    expect(screen.queryByText("Sample data until your draft is connected")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^Projects(, done)?$/ }));
    await waitFor(() => expect(screen.queryByRole("status")).not.toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: /Add your own project/i }));

    const titles = screen.getAllByRole("textbox", { name: "Project title" });
    fireEvent.change(titles[titles.length - 1], { target: { value: "My Test Project" } });

    expect(await screen.findByText("My Test Project")).toBeInTheDocument();

    const desktop = screen.getByRole("button", { name: "Desktop" });
    const mobile = screen.getByRole("button", { name: "Mobile" });

    expect(desktop).toHaveAttribute("aria-pressed", "true");
    expect(mobile).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(mobile);
    expect(mobile).toHaveAttribute("aria-pressed", "true");
    expect(container.querySelector('[data-device="mobile"]')).toBeInTheDocument();

    fireEvent.click(desktop);
    expect(desktop).toHaveAttribute("aria-pressed", "true");
    expect(container.querySelector('[data-device="desktop"]')).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Minimal", pressed: true })).toBeInTheDocument();
  });

  test("shows the signed-in student's initials in the top bar", async () => {
    render(<PortfolioBuilderPage />);
    await screen.findByText("Not published yet");
    const avatar = screen.getByTestId("builder-avatar");
    await waitFor(() => expect(avatar).toHaveTextContent("AJ"));
  });

  test("shows the signed-in student's picture in the top bar", async () => {
    (getPortfolioUser as jest.Mock).mockResolvedValueOnce({
      name: "Anna Jónsdóttir",
      avatarUrl: "https://example.com/anna.png",
    });
    render(<PortfolioBuilderPage />);
    expect(await screen.findByAltText("Anna Jónsdóttir's picture")).toBeInTheDocument();
  });

  test("the logo and the back link lead to the LMS start page", async () => {
    render(<PortfolioBuilderPage />);
    await screen.findByText("Not published yet");

    expect(screen.getByRole("link", { name: "Back to Vefskólinn" })).toHaveAttribute(
      "href",
      "/LMS/dashboard"
    );
    expect(screen.getByRole("link", { name: "Back to Home" })).toHaveAttribute(
      "href",
      "/LMS/dashboard"
    );
  });

  test("shows Not published yet when no portfolio exists", async () => {
    render(<PortfolioBuilderPage />);
    expect(await screen.findByText("Not published yet")).toBeInTheDocument();
  });

  test("starts profile editing from the empty state and focuses the name field", async () => {
    let resolveAvatar!: (avatar: string) => void;
    const avatarResponse = new Promise<string>((resolve) => {
      resolveAvatar = resolve;
    });
    jest.mocked(getPortfolioAvatar).mockClear().mockReturnValueOnce(avatarResponse);
    render(<PortfolioBuilderPage />);
    await waitFor(() => expect(getPortfolioAvatar).toHaveBeenCalled());
    await act(async () => {
      resolveAvatar("https://example.com/lms-avatar.png");
      await avatarResponse;
    });
    await screen.findByText("Not published yet");
    expect(
      screen.getByRole("heading", {
        name: "Welcome! Your portfolio is empty.",
      })
    ).toBeInTheDocument();
    expect(screen.queryByText("+")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^Projects(, done)?$/ }));
    expect(screen.getByRole("heading", { name: "Choose your best work" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Start with your profile" }));
    expect(await screen.findByRole("heading", { name: "Tell your story" })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText("Name")).toHaveFocus());
  });

  test("Preview opens the draft preview in a new tab", async () => {
    render(<PortfolioBuilderPage />);
    await screen.findByText("Not published yet");
    const preview = screen.getByRole("link", { name: "Preview" });
    expect(preview).toHaveAttribute("href", "/LMS/portfolio/preview");
    expect(preview).toHaveAttribute("target", "_blank");
    expect(preview).toHaveAttribute("rel", "noopener");
  });

  test("opens the publish dialog and publishes with the selected visibility", async () => {
    jest.mocked(publishPortfolio).mockImplementation(async (input) => ({
      success: true,
      data: {
        content: {
          ...input.content,
          availability: {
            ...input.content.availability,
            availableFrom:
              input.content.availability.availableFrom.toISOString(),
          },
        },
        slug: input.slug,
        visibility: input.visibility,
        publishedAt: "2026-11-27T10:00:00.000Z",
        updatedAt: "2026-11-27T10:00:00.000Z",
      },
    }));

    render(<PortfolioBuilderPage />);
    await screen.findByText("Not published yet");

    fireEvent.click(screen.getByRole("button", { name: "Publish portfolio" }));

    const dialog = screen.getByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Portfolio address"), {
      target: { value: "anna-jonsdottir" },
    });
    fireEvent.change(within(dialog).getByLabelText("Visibility"), {
      target: { value: "hidden" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Publish portfolio" })
    );

    expect(await within(dialog).findByText("Published URL")).toBeInTheDocument();
    expect(
      within(dialog).getByRole("link", {
        name: "http://localhost/portfolio/anna-jonsdottir",
      })
    ).toBeInTheDocument();
    expect(publishPortfolio).toHaveBeenCalledWith(
      expect.objectContaining({
        slug: "anna-jonsdottir",
        visibility: "hidden",
      })
    );
  });

  test("Show example shows the sample portfolio without changing the draft", async () => {
    render(<PortfolioBuilderPage />);
    await screen.findByText("Not published yet");
    expect(screen.queryByText("Nordic Trails")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Show example" }));
    expect(screen.getByText("Nordic Trails")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Back to my draft" }));
    expect(screen.queryByText("Nordic Trails")).not.toBeInTheDocument();
    const saved = JSON.parse(localStorage.getItem("portfolio-draft:test-student") || "{}");
    expect(saved.content?.projects ?? []).toHaveLength(0);
  });
});

 jest.mock("serverActions/portfolio/deletePortfolio", () => ({ deletePortfolio: jest.fn() }));
