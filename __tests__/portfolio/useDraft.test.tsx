
import { act, renderHook, waitFor } from "@testing-library/react";
import { useDraft } from "../../app/LMS/portfolio/builder/useDraft";
import { getMyPortfolio } from "serverActions/portfolio/getMyPortfolio";
import { getPortfolioStudentId } from "serverActions/portfolio/getPortfolioStudentId";
import { publishPortfolio } from "serverActions/portfolio/publish";
import { mockPortfolioContent } from "utils/portfolio/mockPortfolio";

// Replace real server calls with test versions

jest.mock("serverActions/portfolio/getMyPortfolio", () => ({
  getMyPortfolio: jest.fn(),
}));

jest.mock("serverActions/portfolio/getPortfolioStudentId", () => ({
  getPortfolioStudentId: jest.fn(),
}));

jest.mock("serverActions/portfolio/publish", () => ({
  publishPortfolio: jest.fn(),
}));

describe("useDraft", () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
 Object.defineProperty(globalThis.crypto, "randomUUID", {
    configurable: true,
    value: jest.fn(() => "test-project-id"),
    });
    jest.mocked(getPortfolioStudentId).mockResolvedValue("test-student");
    jest.mocked(getMyPortfolio).mockResolvedValue({
      success: true,
      data: null,
    });
  });

  test("automatically saves profile changes for the student", async () => {
    const { result } = renderHook(() => useDraft());

    // Wait for the hook to finish loading
    await waitFor(() => {
      expect(result.current.isLoaded).toBe(true);
    });

    // Simulate a student editing their name
    act(() => {
      result.current.updateProfile({ name: "Anna" });
    });

    // Check that the browser saved the new name
    await waitFor(() => {
      const saved = localStorage.getItem("portfolio-draft:test-student");

      expect(saved).not.toBeNull();
      expect(JSON.parse(saved!).content.profile.name).toBe("Anna");
    });
  });

  test("keeps local draft content and restores published URL metadata", async () => {
    // Pretend the student already has a draft in the browser
    const existingDraft = {
      content: {
        profile: {
          name: "Anna's unfinished portfolio",
          headline: "",
          tagline: "",
          about: "",
          photoUrl: null,
          location: "",
          skills: [],
          languages: [],
        },
        availability: {
          openToInternships: false,
          availableFrom: new Date("2026-12-01"),
          lookingFor: "",
        },
        projects: [],
        contact: {
          email: "",
          linkedinUrl: "",
          githubUrl: "",
          cvUrl: "",
        },
        theme: "editorial",
      },
      savedAt: "2026-11-23T10:00:00.000Z",
      basedOn: null,
    };

    localStorage.setItem(
      "portfolio-draft:test-student",
      JSON.stringify(existingDraft)
    );
    jest.mocked(getMyPortfolio).mockResolvedValue({
      success: true,
      data: {
        content: {
          ...mockPortfolioContent,
          availability: {
            ...mockPortfolioContent.availability,
            availableFrom:
              mockPortfolioContent.availability.availableFrom.toISOString(),
          },
        },
        slug: "anna-published",
        visibility: "hidden",
        publishedAt: "2026-11-20T10:00:00.000Z",
        updatedAt: "2026-11-21T10:00:00.000Z",
      },
    });

    // Start the hook
    const { result } = renderHook(() => useDraft());

    // Wait until loading is complete
    await waitFor(() => {
      expect(result.current.isLoaded).toBe(true);
    });

    // The local draft should appear
    expect(result.current.draft.content.profile.name).toBe(
      "Anna's unfinished portfolio"
    );

    // The server supplies published metadata without replacing local content.
    expect(getMyPortfolio).toHaveBeenCalled();
    expect(result.current.slug).toBe("anna-published");
    expect(result.current.visibility).toBe("hidden");

    // The hook should remember there are local changes
    expect(result.current.hasLocalChanges).toBe(true);
  });

  test("marks publishing unavailable when portfolio loading fails", async () => {
    jest.mocked(getMyPortfolio).mockResolvedValue({
      success: false,
      message: "Could not load portfolio",
    });

    const { result } = renderHook(() => useDraft());

    await waitFor(() => {
      expect(result.current.isLoaded).toBe(true);
    });

    expect(result.current.loadError).toBe(true);
    expect(result.current.canPublish).toBe(false);
    expect(result.current.error).toBe("Could not load your published portfolio.");
  });
  
  test("loads the server portfolio when no local draft exists", async () => {
    // Pretend the server already has a portfolio
    jest.mocked(getMyPortfolio).mockResolvedValue({
      success: true,
      data: {
        content: {
          profile: {
            name: "Anna's published portfolio",
            headline: "Frontend Developer",
            tagline: "",
            about: "",
            photoUrl: null,
            location: "",
            skills: [],
            languages: [],
          },
          availability: {
            openToInternships: true,
            availableFrom: "2026-12-01T00:00:00.000Z",
            lookingFor: "",
          },
          projects: [],
          contact: {
            email: "",
            linkedinUrl: "",
            githubUrl: "",
            cvUrl: "",
          },
          theme: "editorial",
        },
        slug: "anna",
        visibility: "public",
        publishedAt: "2026-11-20T10:00:00.000Z",
        updatedAt: "2026-11-21T10:00:00.000Z",
      },
    });

    // Start the hook with empty localStorage
    const { result } = renderHook(() => useDraft());

    await waitFor(() => {
      expect(result.current.isLoaded).toBe(true);
    });

    // The server portfolio should be loaded
    expect(result.current.draft.content.profile.name).toBe(
      "Anna's published portfolio"
    );

    // The server should have been called
    expect(getMyPortfolio).toHaveBeenCalled();

    // The date string should become a Date object
    expect(
      result.current.draft.content.availability.availableFrom
    ).toBeInstanceOf(Date);

    // Loading a portfolio is not a new local edit
    expect(result.current.hasLocalChanges).toBe(false);
  });

  test("shows an error when no student is logged in", async () => {
    // Pretend there is no logged-in student
    jest.mocked(getPortfolioStudentId).mockResolvedValue(null);

    const { result } = renderHook(() => useDraft());

    // Wait for the loading process to finish
    await waitFor(() => {
      expect(result.current.isLoaded).toBe(true);
    });

    // The hook should show an error
    expect(result.current.error).toBe(
      "Please sign in to edit your portfolio."
    );

    // It should not request portfolio data
    expect(getMyPortfolio).not.toHaveBeenCalled();

    // It should not report local changes
    expect(result.current.hasLocalChanges).toBe(false);
  });

  test("shows an error when localStorage cannot save", async () => {
    const { result } = renderHook(() => useDraft());

    // Wait until the draft has finished loading
    await waitFor(() => {
      expect(result.current.isLoaded).toBe(true);
    });

    // Pretend the browser cannot save anything
    const saveSpy = jest
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("Storage full");
      });

    try {
      // Simulate the student editing their name
      act(() => {
        result.current.updateProfile({ name: "Anna" });
      });

      // The hook should show a helpful error
      await waitFor(() => {
        expect(result.current.error).toBe(
          "Could not save your draft in this browser."
        );
      });
    } finally {
      // Restore normal browser storage behavior
      saveSpy.mockRestore();
    }
  });

  test("returns publish validation errors without hiding the editor", async () => {
    jest.mocked(publishPortfolio).mockResolvedValue({
      success: false,
      message: "Invalid input provided",
      errors: {
        "content.projects[0].liveUrl": [
          "Invalid link: javascript:alert(1)",
        ],
        slug: ["This portfolio URL is already in use."],
      },
    });

    const { result } = renderHook(() => useDraft());
    await waitFor(() => {
      expect(result.current.isLoaded).toBe(true);
    });

    act(() => {
      result.current.updateProfile({ name: "Þór Jónsson" });
    });

    let publishResult:
      | Awaited<ReturnType<typeof result.current.publishDraftResult>>
      | undefined;
    await act(async () => {
      publishResult = await result.current.publishDraftResult();
    });

    expect(publishResult).toMatchObject({
      success: false,
      errors: {
        "content.projects[0].liveUrl": [
          "Invalid link: javascript:alert(1)",
        ],
        slug: ["This portfolio URL is already in use."],
      },
    });
    expect(result.current.error).toBeNull();
    expect(result.current.loadError).toBe(false);
    expect(result.current.canPublish).toBe(true);
    expect(publishPortfolio).toHaveBeenCalledWith(
      expect.objectContaining({
        slug: "thor-jonsson",
        visibility: "public",
      })
    );
  });

  test("returns true and clears the local draft after publishing", async () => {
    const updatedAt = "2026-11-27T10:00:00.000Z";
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
        publishedAt: updatedAt,
        updatedAt,
      },
    }));

    const { result } = renderHook(() => useDraft());
    await waitFor(() => {
      expect(result.current.isLoaded).toBe(true);
    });

    act(() => {
      result.current.updateProfile({ name: "Anna Jónsdóttir" });
    });

    let publishSucceeded: boolean | undefined;
    await act(async () => {
      publishSucceeded = await result.current.publishDraft();
    });

    expect(publishSucceeded).toBe(true);
    expect(result.current.hasLocalChanges).toBe(false);
    expect(result.current.draft.basedOn).toBe(updatedAt);
    expect(result.current.draft.content.availability.availableFrom).toBeInstanceOf(
      Date
    );
    expect(localStorage.getItem("portfolio-draft:test-student")).toBeNull();
  });

  test("updates contact information and theme", async () => {
    const { result } = renderHook(() => useDraft());

    // Wait for the hook to finish loading
    await waitFor(() => {
      expect(result.current.isLoaded).toBe(true);
    });

    // Simulate the student making two changes
    act(() => {
      result.current.updateContact({
        email: "anna@example.com",
      });

      result.current.setTheme("minimal");
    });

    // Check the React state
    expect(result.current.draft.content.contact.email).toBe(
      "anna@example.com"
    );

    expect(result.current.draft.content.theme).toBe("minimal");

    // Check that localStorage saved both changes
    await waitFor(() => {
      const saved = localStorage.getItem(
        "portfolio-draft:test-student"
      );

      expect(saved).not.toBeNull();

      const savedDraft = JSON.parse(saved!);

      expect(savedDraft.content.contact.email).toBe(
        "anna@example.com"
      );

      expect(savedDraft.content.theme).toBe("minimal");
    });
  });


  test("adds, updates, and removes a project", async () => {
    const { result } = renderHook(() => useDraft());

    // Wait for the draft to finish loading
    await waitFor(() => {
      expect(result.current.isLoaded).toBe(true);
    });

    // 1. Add a project
    act(() => {
      result.current.addProject();
    });

    expect(result.current.draft.content.projects).toHaveLength(1);

    // Get the ID of the newly created project
    const addedProject = result.current.draft.content.projects[0];
    if (
      addedProject.source === "guideReturn" ||
      addedProject.source === "groupShowcase"
    ) {
      throw new Error("Expected a custom project");
    }
    const projectId = addedProject.id;

    // 2. Update the project's title
    act(() => {
      result.current.updateProject(projectId, {
        ...addedProject,
        title: "My Portfolio Website",
      });
    });

    const updatedProject = result.current.draft.content.projects[0];
    if (
      updatedProject.source === "guideReturn" ||
      updatedProject.source === "groupShowcase"
    ) {
      throw new Error("Expected a custom project");
    }
    expect(updatedProject.title).toBe("My Portfolio Website");

    // Check that the updated project was saved
    await waitFor(() => {
      const saved = localStorage.getItem(
        "portfolio-draft:test-student"
      );

      expect(saved).not.toBeNull();
      expect(JSON.parse(saved!).content.projects[0].title).toBe(
        "My Portfolio Website"
      );
    });

    // 3. Remove the project
    act(() => {
      result.current.removeProject(projectId);
    });

    expect(result.current.draft.content.projects).toHaveLength(0);

    // Check that removal was also saved
    await waitFor(() => {
      const saved = localStorage.getItem(
        "portfolio-draft:test-student"
      );

      expect(JSON.parse(saved!).content.projects).toHaveLength(0);
    });
  });

  test("appends submitted projects without changing the existing project order", async () => {
    const { result } = renderHook(() => useDraft());

    await waitFor(() => {
      expect(result.current.isLoaded).toBe(true);
    });

    act(() => {
      result.current.addProject({
        id: "own-first",
        source: "custom",
        title: "First own project",
        description: "",
        imageUrl: null,
        technologies: [],
      });
      result.current.addProject({
        id: "submission-first",
        source: "guideReturn",
        returnId: "return-first",
      });
      result.current.addProject({
        id: "own-second",
        source: "custom",
        title: "Second own project",
        description: "",
        imageUrl: null,
        technologies: [],
      });
      result.current.reorderProject("own-second", "submission-first");
      result.current.addProject({
        id: "submission-second",
        source: "guideReturn",
        returnId: "return-second",
      });
    });

    expect(result.current.draft.content.projects.map((project) => project.id)).toEqual([
      "own-first",
      "own-second",
      "submission-first",
      "submission-second",
    ]);
  });

  test("saves availability changes and restores the date", async () => {
    const { result, unmount } = renderHook(() => useDraft());

    await waitFor(() => {
      expect(result.current.isLoaded).toBe(true);
    });

    // Update the student's availability
    act(() => {
      result.current.updateAvailability({
        openToInternships: true,
        availableFrom: new Date("2027-01-15T00:00:00.000Z"),
        lookingFor: "Frontend internship",
      });
    });

    // Verify that the changes were saved
    await waitFor(() => {
      const saved = localStorage.getItem(
        "portfolio-draft:test-student"
      );

      expect(saved).not.toBeNull();

      const savedDraft = JSON.parse(saved!);

      expect(savedDraft.content.availability.openToInternships).toBe(true);
      expect(savedDraft.content.availability.lookingFor).toBe(
        "Frontend internship"
      );
    });

    // Simulate closing and reopening the builder
    unmount();

    const { result: reloaded } = renderHook(() => useDraft());

    await waitFor(() => {
      expect(reloaded.current.isLoaded).toBe(true);
    });

    // The restored value must be a JavaScript Date
    expect(
      reloaded.current.draft.content.availability.availableFrom
    ).toBeInstanceOf(Date);

    expect(
      reloaded.current.draft.content.availability.availableFrom.toISOString()
    ).toBe("2027-01-15T00:00:00.000Z");
  });

  it("removes an invalid local draft and falls back to the server", async () => {
  localStorage.setItem("portfolio-draft:test-student", "{ broken json");

  const { result } = renderHook(() => useDraft());

  await waitFor(() => {
    expect(result.current.isLoaded).toBe(true);
  });

  expect(localStorage.getItem("portfolio-draft:test-student")).toBeNull();
  expect(getMyPortfolio).toHaveBeenCalled();
  expect(result.current.error).toBeNull();
    });

});

jest.mock("serverActions/portfolio/getPortfolioAvatar", () => ({ getPortfolioAvatar: jest.fn().mockResolvedValue(null) }));

 test("compares edits with the published content", async () => {
   jest.mocked(getPortfolioStudentId).mockResolvedValue("status-student");
   jest.mocked(getMyPortfolio).mockResolvedValue({ success: true, data: { content: { ...mockPortfolioContent, availability: { ...mockPortfolioContent.availability, availableFrom: mockPortfolioContent.availability.availableFrom.toISOString() } }, slug: "anna", visibility: "public", publishedAt: "2026-12-01", updatedAt: "2026-12-01" } });
   const { result } = renderHook(() => useDraft());
   await waitFor(() => expect(result.current.isLoaded).toBe(true));
   expect(result.current.hasUnpublishedChanges).toBe(false);
   act(() => result.current.updateProfile({ name: "Changed name" }));
   expect(result.current.hasUnpublishedChanges).toBe(true);
   act(() => result.current.updateProfile({ name: mockPortfolioContent.profile.name }));
   expect(result.current.hasUnpublishedChanges).toBe(false);
 
});

 test("remembers a Theme visit after reload", async () => {
  localStorage.clear();
  jest.mocked(getPortfolioStudentId).mockResolvedValue("test-student");
  jest.mocked(getMyPortfolio).mockResolvedValue({ success: true, data: null });
  const first = renderHook(() => useDraft());
  await waitFor(() => expect(first.result.current.isLoaded).toBe(true));
  act(() => first.result.current.markThemeVisited());
  await waitFor(() => expect(JSON.parse(localStorage.getItem("portfolio-draft:test-student") || "{}").themeVisited).toBe(true));
  first.unmount();
  const second = renderHook(() => useDraft());
  await waitFor(() => expect(second.result.current.isLoaded).toBe(true));
  expect(second.result.current.draft.themeVisited).toBe(true);
});
