/**
 * @jest-environment jsdom
 */
import { fireEvent, render, screen, within } from "@testing-library/react";
import { PortfolioView } from "app/components/portfolio/view/PortfolioView";
import { mockPublicPortfolio } from "utils/portfolio/mockPortfolio";
import type { PublicPortfolio } from "types/portfolioTypes";

describe("PortfolioView", () => {
  beforeAll(() => {
    // jsdom has no layout, so scrolling is not implemented.
    Element.prototype.scrollIntoView = jest.fn();
  });

  it("opens on the works tab", () => {
    render(<PortfolioView portfolio={mockPublicPortfolio} />);

    expect(screen.getByRole("button", { name: "works" })).toHaveAttribute(
      "aria-current",
      "page"
    );
    expect(screen.getByRole("button", { name: "about me" })).not.toHaveAttribute(
      "aria-current"
    );
  });

  it("switches to the about tab", () => {
    render(<PortfolioView portfolio={mockPublicPortfolio} />);

    fireEvent.click(screen.getByRole("button", { name: "about me" }));

    expect(screen.getByRole("button", { name: "about me" })).toHaveAttribute(
      "aria-current",
      "page"
    );
    expect(screen.getByRole("button", { name: "works" })).not.toHaveAttribute(
      "aria-current"
    );
  });

  it("scrolls to the footer when contact is clicked", () => {
    render(<PortfolioView portfolio={mockPublicPortfolio} />);

    fireEvent.click(screen.getByRole("button", { name: "contact" }));

    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
  });

  it("shows the student's location and contact links", () => {
    render(<PortfolioView portfolio={mockPublicPortfolio} />);
    const { profile, contact } = mockPublicPortfolio.content;

    expect(screen.getByText(profile.location)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "download CV" })).toHaveAttribute(
      "href",
      contact.cvUrl
    );

    // Project cards have GitHub links too, so look inside the footer only.
    const footer = within(screen.getByRole("contentinfo"));
    expect(footer.getByRole("link", { name: "E-MAIL" })).toHaveAttribute(
      "href",
      `mailto:${contact.email}`
    );
    expect(footer.getByRole("link", { name: "LinkedIn" })).toBeInTheDocument();
    expect(footer.getByRole("link", { name: "GitHub" })).toBeInTheDocument();
    expect(footer.getByRole("link", { name: "CV" })).toHaveAttribute("href", contact.cvUrl);
  });

  it("hides contact links the student has not filled in", () => {
    const withoutLinks: PublicPortfolio = {
      content: { ...mockPublicPortfolio.content, contact: {} },
    };

    render(<PortfolioView portfolio={withoutLinks} />);

    expect(screen.queryByRole("link", { name: "download CV" })).not.toBeInTheDocument();
    // The header tab stays for the design, but it is not a link when empty.
    expect(screen.getByText("download CV")).toHaveAttribute("aria-disabled", "true");
    const footer = within(screen.getByRole("contentinfo"));
    // E-MAIL stays for the design, but it is not a link when empty.
    expect(footer.getByText("E-MAIL")).toHaveAttribute("aria-disabled", "true");
    // The optional buttons are not shown at all.
    for (const label of ["LinkedIn", "GitHub", "CV"]) {
      expect(footer.queryByText(label)).not.toBeInTheDocument();
    }
    // Project cards keep their own GitHub links; the footer has none left.
    expect(within(screen.getByRole("contentinfo")).queryAllByRole("link")).toHaveLength(0);
  });

  it("outlines only the last word of the name", () => {
    const portfolio: PublicPortfolio = {
      content: {
        ...mockPublicPortfolio.content,
        profile: { ...mockPublicPortfolio.content.profile, name: "Anna María Jónsdóttir" },
      },
    };

    render(<PortfolioView portfolio={portfolio} />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Anna María Jónsdóttir");
    // The outlined word is its own element; the rest is plain text in the h1.
    expect(screen.getByText("Jónsdóttir").tagName).toBe("SPAN");
  });

  it("leaves out the headline line when it is empty", () => {
    const { headline, tagline } = mockPublicPortfolio.content.profile;
    const portfolio: PublicPortfolio = {
      content: {
        ...mockPublicPortfolio.content,
        profile: { ...mockPublicPortfolio.content.profile, headline: "", tagline: "" },
      },
    };

    render(<PortfolioView portfolio={portfolio} />);

    expect(screen.queryByText(headline)).not.toBeInTheDocument();
    expect(screen.queryByText(tagline)).not.toBeInTheDocument();
  });

  it("shows a card for every project", () => {
    render(<PortfolioView portfolio={mockPublicPortfolio} />);

    const titles = screen
      .getAllByRole("heading", { level: 3 })
      .map((heading) => heading.textContent);
    expect(titles).toEqual(
      mockPublicPortfolio.content.projects.map((project) =>
        project.source === "guideReturn"
          ? "Submitted project unavailable"
          : project.source === "groupShowcase"
            ? "Group project unavailable"
            : project.title
      )
    );
  });

  it("renders a referenced guide submission from its resolved return data", () => {
    const portfolio: PublicPortfolio = {
      content: {
        ...mockPublicPortfolio.content,
        projects: [
          {
            id: "guide-project-card",
            source: "guideReturn",
          },
        ],
      },
      resolvedReturns: {
        "guide-project-card": {
          title: "Guide project title",
          description: "Submitted project description",
          imageUrl: "https://example.com/submission.png",
          projectUrl: "https://example.com/source",
          liveVersion: "https://example.com/live",
        },
      },
    };

    render(<PortfolioView portfolio={portfolio} />);

    expect(
      screen.getByRole("heading", { name: "Guide project title" })
    ).toBeInTheDocument();
    expect(screen.getByText("Submitted project description")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Screenshot of Guide project title" }))
      .toHaveAttribute("src", "https://example.com/submission.png");
    expect(screen.getByRole("link", { name: /Live version/ })).toHaveAttribute(
      "href",
      "https://example.com/live"
    );
    expect(screen.getByRole("link", { name: /Project link/ })).toHaveAttribute(
      "href",
      "https://example.com/source"
    );
  });

  it("renders a showcase group project badge and consented member names", () => {
    const portfolio: PublicPortfolio = {
      content: {
        ...mockPublicPortfolio.content,
        projects: [
          {
            id: "group-project-card",
            source: "groupShowcase",
          },
        ],
      },
      resolvedShowcaseProjects: {
        "group-project-card": {
          title: "Community Garden",
          description: "A place for neighbours to grow food.",
          imageUrl: null,
          liveUrl: "",
          githubUrl: "",
          figmaUrl: "",
          memberNames: ["Alex"],
          showcaseUrl: "/showcase/team-123",
        },
      },
    };

    render(<PortfolioView portfolio={portfolio} />);

    const badge = screen.getByText("Group project");
    const title = screen.getByRole("heading", { name: "Community Garden" });
    expect(title.parentElement).toContainElement(badge);
    expect(screen.getByText("Alex")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Vefskólinn showcase" })
    ).toHaveAttribute("href", "/showcase/team-123");
  });

  it("shows only the project links the student has filled in", () => {
    const [first] = mockPublicPortfolio.content.projects;
    if (
      first.source === "guideReturn" ||
      first.source === "groupShowcase"
    ) throw new Error("Expected a custom project");
    const portfolio: PublicPortfolio = {
      content: {
        ...mockPublicPortfolio.content,
        projects: [{ ...first, liveUrl: "https://example.com", githubUrl: undefined }],
      },
    };

    render(<PortfolioView portfolio={portfolio} />);

    expect(screen.getByRole("link", { name: /Live page/ })).toHaveAttribute(
      "href",
      "https://example.com"
    );
    // The header and footer have links too, so only count the ones in the works section.
    const works = screen.getByRole("region", { name: /Projects I'm proud of/ });
    expect(within(works).getAllByRole("link")).toHaveLength(1);
  });

  it("shows a Figma link alongside other project links", () => {
    const [first] = mockPublicPortfolio.content.projects;
    if (
      first.source === "guideReturn" ||
      first.source === "groupShowcase"
    ) throw new Error("Expected a custom project");
    render(
      <PortfolioView
        portfolio={{
          content: {
            ...mockPublicPortfolio.content,
            projects: [
              {
                ...first,
                figmaUrl: "https://www.figma.com/design/example",
              },
            ],
          },
        }}
      />
    );

    const works = screen.getByRole("region", { name: /Projects I'm proud of/ });
    const figma = within(works).getByRole("link", { name: "Figma" });
    expect(figma).toHaveAttribute("href", "https://www.figma.com/design/example");
    expect(figma).toHaveAttribute("target", "_blank");
    expect(figma).toHaveAttribute("rel", "noopener noreferrer");
    expect(within(works).getAllByRole("link")).toHaveLength(3);
  });

  it.each([undefined, ""])("hides an empty Figma link: %s", (figmaUrl) => {
    const [first] = mockPublicPortfolio.content.projects;
    if (
      first.source === "guideReturn" ||
      first.source === "groupShowcase"
    ) throw new Error("Expected a custom project");
    render(
      <PortfolioView
        portfolio={{
          content: {
            ...mockPublicPortfolio.content,
            projects: [{ ...first, figmaUrl }],
          },
        }}
      />
    );

    const works = screen.getByRole("region", { name: /Projects I'm proud of/ });
    expect(within(works).queryByRole("link", { name: "Figma" })).not.toBeInTheDocument();
  });

  it("shows a Figma link when it is the only project link", () => {
    const [first] = mockPublicPortfolio.content.projects;
    if (
      first.source === "guideReturn" ||
      first.source === "groupShowcase"
    ) throw new Error("Expected a custom project");
    render(
      <PortfolioView
        portfolio={{
          content: {
            ...mockPublicPortfolio.content,
            projects: [
              {
                ...first,
                liveUrl: "",
                githubUrl: "",
                figmaUrl: "https://www.figma.com/design/example",
              },
            ],
          },
        }}
      />
    );

    const works = screen.getByRole("region", { name: /Projects I'm proud of/ });
    expect(within(works).getAllByRole("link")).toHaveLength(1);
    expect(within(works).getByRole("link", { name: "Figma" })).toBeInTheDocument();
  });

  it("shortens a long project description and keeps the full text in a popover", () => {
    const [first] = mockPublicPortfolio.content.projects;
    if (
      first.source === "guideReturn" ||
      first.source === "groupShowcase"
    ) throw new Error("Expected a custom project");
    const longText = `${"A sentence about the project. ".repeat(8)}The end.`;
    const portfolio: PublicPortfolio = {
      content: {
        ...mockPublicPortfolio.content,
        projects: [{ ...first, description: longText }],
      },
    };

    render(<PortfolioView portfolio={portfolio} />);

    // The cut text ends on a whole word, and screen readers skip it.
    const cut = screen.getByText(/…$/);
    expect(cut).toHaveAttribute("aria-hidden", "true");
    expect(cut.textContent).toMatch(/project\.…$/);
    // The full text is in the popover (shown with CSS on hover or focus).
    expect(screen.getByText(longText)).toBeInTheDocument();
  });

  it("shows three technologies and hides the rest behind +N", () => {
    const [first] = mockPublicPortfolio.content.projects;
    if (
      first.source === "guideReturn" ||
      first.source === "groupShowcase"
    ) throw new Error("Expected a custom project");
    const portfolio: PublicPortfolio = {
      content: {
        ...mockPublicPortfolio.content,
        projects: [{ ...first, technologies: ["HTML", "CSS", "React", "Figma", "Next.js"] }],
      },
    };

    render(<PortfolioView portfolio={portfolio} />);

    expect(screen.getByText("React")).toBeInTheDocument();
    expect(screen.queryByText("#React")).not.toBeInTheDocument();
    expect(screen.getByText("+2")).toHaveAttribute(
      "aria-label",
      "2 more technologies: Figma, Next.js"
    );
  });

  it("shows when the student is open to an internship", () => {
    render(<PortfolioView portfolio={mockPublicPortfolio} />);

    expect(screen.getByText("Open for work/internship January 2027")).toBeInTheDocument();
  });

  it("hides the availability badge when the student is not looking", () => {
    const portfolio: PublicPortfolio = {
      content: {
        ...mockPublicPortfolio.content,
        availability: { ...mockPublicPortfolio.content.availability, openToInternships: false },
      },
    };

    render(<PortfolioView portfolio={portfolio} />);

    expect(screen.queryByText(/Open for work/)).not.toBeInTheDocument();
  });

  it("leaves out the works section when there are no projects", () => {
    const portfolio: PublicPortfolio = {
      content: { ...mockPublicPortfolio.content, projects: [] },
    };

    render(<PortfolioView portfolio={portfolio} />);

    expect(screen.queryByRole("heading", { name: /Projects I'm proud of/ })).not.toBeInTheDocument();
  });

  it("still shows the name and second line when a style value is unknown (old draft)", () => {
    const portfolio: PublicPortfolio = {
      content: {
        ...mockPublicPortfolio.content,
        nameFont: "robotoMono" as unknown as "inter",
        taglineFont: "comic" as unknown as "dmSerif",
      },
    };

    render(<PortfolioView portfolio={portfolio} />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      mockPublicPortfolio.content.profile.name
    );
    expect(screen.getByText(mockPublicPortfolio.content.profile.tagline)).toBeInTheDocument();
  });

  it("colours the page with the student's theme and accent colour", () => {
    const portfolio: PublicPortfolio = {
      content: { ...mockPublicPortfolio.content, theme: "studio", accentColor: "#3b82f6" },
    };

    const { container } = render(<PortfolioView portfolio={portfolio} />);
    const page = container.firstElementChild as HTMLElement;

    expect(page.style.getPropertyValue("--portfolio-bg")).toBe("#19181B");
    expect(page.style.getPropertyValue("--portfolio-accent")).toBe("#3b82f6");
  });

  describe("about tab", () => {
    const { profile, availability } = mockPublicPortfolio.content;

    const withProfile = (changes: Partial<typeof profile>): PublicPortfolio => ({
      content: { ...mockPublicPortfolio.content, profile: { ...profile, ...changes } },
    });

    const openAbout = (portfolio: PublicPortfolio = mockPublicPortfolio) => {
      render(<PortfolioView portfolio={portfolio} />);
      fireEvent.click(screen.getByRole("button", { name: "about me" }));
    };


    it("splits the bio into paragraphs at empty lines", () => {
      openAbout(withProfile({ about: "First paragraph.\n\nSecond paragraph." }));

      const about = within(screen.getByRole("region", { name: "About me" }));
      expect(about.getByText("First paragraph.").tagName).toBe("P");
      expect(about.getByText("Second paragraph.").tagName).toBe("P");
    });

    it("shows the quick facts", () => {
      openAbout();

      // Each label (dt) is followed by its value (dd).
      expect(screen.getByText("Looking for").nextElementSibling).toHaveTextContent(
        availability.lookingFor
      );
      expect(screen.getByText("Available").nextElementSibling).toHaveTextContent(
        "From January 2027"
      );
      expect(screen.getByText("Based in").nextElementSibling).toHaveTextContent(profile.location);
      expect(screen.getByText("Languages").nextElementSibling).toHaveTextContent(
        "Icelandic · English"
      );
    });

    it("hides the internship facts when the student is not looking", () => {
      openAbout({
        content: {
          ...mockPublicPortfolio.content,
          availability: { ...availability, openToInternships: false },
        },
      });

      expect(screen.queryByText("Looking for")).not.toBeInTheDocument();
      expect(screen.queryByText("Available")).not.toBeInTheDocument();
      expect(screen.getByText("Based in")).toBeInTheDocument();
    });

    it("groups skills into cards and puts unknown ones in Other", () => {
      openAbout(withProfile({ skills: ["HTML", "CSS", "React", "Figma", "Blender"] }));

      const card = (title: string) =>
        screen.getByRole("heading", { level: 3, name: title }).nextElementSibling;
      expect(card("Core Frontend")).toHaveTextContent("HTML, CSS");
      expect(card("Frameworks")).toHaveTextContent("React");
      expect(card("Tools & Design")).toHaveTextContent("Figma");
      expect(card("Other")).toHaveTextContent("Blender");
    });

    it("groups different spellings of a skill and shows them as the student wrote them", () => {
      openAbout(
        withProfile({
          skills: ["HTML5", "Tailwind CSS", "React.js", "Next.js", "Adobe Photoshop", "UI/UX", "Blender"],
        })
      );

      const card = (title: string) =>
        screen.getByRole("heading", { level: 3, name: title }).nextElementSibling;
      expect(card("Core Frontend")).toHaveTextContent("HTML5, Tailwind CSS");
      expect(card("Frameworks")).toHaveTextContent("React.js, Next.js");
      expect(card("Tools & Design")).toHaveTextContent("Adobe Photoshop, UI/UX");
      expect(card("Other")).toHaveTextContent("Blender");
    });

    it("leaves out empty skill groups", () => {
      openAbout(withProfile({ skills: ["React"] }));

      expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(1);
    });


    it("shows the student's photo", () => {
      openAbout(withProfile({ photoUrl: "https://example.com/anna.jpg" }));

      expect(screen.getByRole("img", { name: profile.name })).toHaveAttribute(
        "src",
        "https://example.com/anna.jpg"
      );
      expect(screen.queryByText("[ Photo ]")).not.toBeInTheDocument();
    });
  });

  describe("Copy portfolio link", () => {
    // jsdom has no clipboard, so a stand-in records what would be copied.
    const writeText = jest.fn().mockResolvedValue(undefined);

    beforeEach(() => {
      writeText.mockClear();
      Object.assign(navigator, { clipboard: { writeText } });
    });

    it("copies the canonical link and says so", async () => {
      render(<PortfolioView portfolio={mockPublicPortfolio} sharePath="/portfolio/anna-jonsdottir" />);

      fireEvent.click(screen.getByRole("button", { name: "Copy portfolio link" }));

      expect(writeText).toHaveBeenCalledWith("http://localhost/portfolio/anna-jonsdottir");
      expect(await screen.findByRole("button", { name: "Link copied!" })).toBeInTheDocument();
    });

    it("is not shown without a public link (builder preview)", () => {
      render(<PortfolioView portfolio={mockPublicPortfolio} />);

      expect(screen.queryByRole("button", { name: "Copy portfolio link" })).not.toBeInTheDocument();
    });
  });
});
