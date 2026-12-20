
"use client";

import type {
  LocalDraft,
  PortfolioContent,
  PortfolioTextStyle,
} from "types/portfolioTypes";
import { getMyPortfolio } from "serverActions/portfolio/getMyPortfolio";
import { useCallback, useEffect, useState, useRef } from "react";
import { getPortfolioAvatar } from "serverActions/portfolio/getPortfolioAvatar";
import { getPortfolioStudentId } from "serverActions/portfolio/getPortfolioStudentId";
import { deletePortfolio } from "serverActions/portfolio/deletePortfolio";
import { publishPortfolio } from "serverActions/portfolio/publish";
import { failure, type ActionResult } from "utils/errors";
import { reorderItems } from "../../../utils/dragAndDrop/reorderItems";

const STORAGE_KEY = "portfolio-draft";

function slugFromName(name: string): string {
  return name
    .toLowerCase()
    .replace(/þ/g, "th")
    .replace(/æ/g, "ae")
    .replace(/ð/g, "d")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Starting portfolio for a new student
function createEmptyPortfolio(): PortfolioContent {
  return {
    profile: {
      name: "",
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
      availableFrom: new Date(),
      lookingFor: "",
    },

    projects: [],

    contact: {
      email: "",
      linkedinUrl: "",
      githubUrl: "",
      cvUrl: "",
    },
    theme: "minimal",
  };
}

export function useDraft() {
  // Current portfolio draft
  const [draft, setDraft] = useState<LocalDraft>(() => ({
    content: createEmptyPortfolio(),
    savedAt: "",
    basedOn: null,
  }));

  // Has localStorage been checked?
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [storageKey, setStorageKey] = useState<string | null>(null);
  // Does the student have unpublished changes?
  const [hasLocalChanges, setHasLocalChanges] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  // Error when loading or saving a local draft
  const [error, setError] = useState<string | null>(null);
  const [slugOverride, setSlugOverride] = useState<string | null>(null);
  const [publishedContent, setPublishedContent] = useState<string | null>(null);
  const [publishedVisibility, setPublishedVisibility] = useState<"public" | "hidden">("public");
  const [publishedSlug, setPublishedSlug] = useState<string | null>(null);
  const [visibility, setVisibility] = useState<"public" | "hidden">("public");
  const [notice, setNotice] = useState<string | null>(null);
  
  // Debounce timer for autosave (Issue 1)
  const debounceTimerRef = useRef<number | null>(null);
  
  const canPublish = isLoaded && !loadError;
  const slug = slugOverride ?? slugFromName(draft.content.profile.name);
  const setSlug = (value: string) => setSlugOverride(value);
  
  // Load the local draft and published portfolio metadata
  useEffect(() => {
    let active = true;

    async function loadDraft() {
      try {
        
        // Find out which student is logged in
        const studentId = await getPortfolioStudentId();

        if (!active) return;

        if (!studentId) {
            setError("Please sign in to edit your portfolio.");
            setLoadError(true);
            return;
        }

        // Create a different localStorage key for each student
        const key = `${STORAGE_KEY}:${studentId}`;

        setStorageKey(key);

        // Check only this student's saved draft
        const saved = localStorage.getItem(key);
        let hasLocalDraft = false;
        let loadedLocalDraft: LocalDraft | null = null;
        
        if (saved) {
        try {
            const localDraft = JSON.parse(saved) as LocalDraft;

            const availableFrom = new Date(
            localDraft.content.availability.availableFrom
            );

            if (Number.isNaN(availableFrom.getTime())) {
            throw new Error("Invalid availability date");
            }

            if (!active) return;

            setDraft({
            ...localDraft,
            content: {
                ...localDraft.content,
                availability: {
                ...localDraft.content.availability,
                availableFrom,
                },
            },
            });

            setHasLocalChanges(true);
            hasLocalDraft = true;
            loadedLocalDraft = localDraft;
        } catch (error) {
            console.warn("Removing invalid local portfolio draft:", error);
            localStorage.removeItem(key);
        }
        }

        // No local draft? Load the portfolio from the server
        const result = await getMyPortfolio();

        if (!active) return;

        if (!result.success) {
          setError("Could not load your published portfolio.");
          setLoadError(true);
          return;
        }

        if (!result.data) {
          if (hasLocalDraft) return;
          const avatar = await getPortfolioAvatar().catch(() => null);
          if (!active) return;
          if (avatar) setDraft(previous => ({
            ...previous,
            content: { ...previous.content, profile: { ...previous.content.profile, photoUrl: avatar } },
          }));
        }

        if (result.data) {
          setSlugOverride(result.data.slug);
          setPublishedSlug(result.data.slug);
          setPublishedContent(JSON.stringify(result.data.content));
          setPublishedVisibility(result.data.visibility);
          setVisibility(result.data.visibility);

          if (hasLocalDraft && loadedLocalDraft) {
            // Check if published portfolio is newer than local draft (Issue 2 fix)
            if (loadedLocalDraft.basedOn) {
              const draftTime = new Date(loadedLocalDraft.basedOn).getTime();
              const serverTime = new Date(result.data.updatedAt).getTime();
              
              if (serverTime > draftTime) {
                localStorage.removeItem(key);
                const availableFrom = new Date(
                  result.data.content.availability.availableFrom
                );

                if (Number.isNaN(availableFrom.getTime())) {
                  throw new Error("Invalid availability date");
                }

                setDraft({
                  content: {
                    ...result.data.content,
                    availability: {
                      ...result.data.content.availability,
                      availableFrom,
                    },
                  },
                  savedAt: "",
                  basedOn: result.data.updatedAt,
                });
                setHasLocalChanges(false);
                setNotice(
                  "A newer version was published on another device, so we loaded it."
                );
                return;
              }
            }
            setIsLoaded(true);
            return;
          }

          const availableFrom = new Date(
            result.data.content.availability.availableFrom
          );

          if (Number.isNaN(availableFrom.getTime())) {
            throw new Error("Invalid availability date");
          }

          setDraft({
            content: {
              ...result.data.content,
              availability: {
                ...result.data.content.availability,
                availableFrom,
              },
            },
            savedAt: "",
            basedOn: result.data.updatedAt,
          });
        }
      } catch (error) {
        if (active) {
          console.error("Could not load portfolio:", error);
          setError("Could not load your portfolio draft.");
          setLoadError(true);
        }
      } finally {
        if (active) {
          setIsLoaded(true);
        }
      }
    }

    void loadDraft();

    return () => {
      active = false;
    };
  }, []);

  // 1. Update profile
  const updateProfile = (
    changes: Partial<PortfolioContent["profile"]>
  ) => {
    setHasLocalChanges(true);

    setDraft((previous) => ({
      ...previous,
      savedAt: new Date().toISOString(),
      content: {
        ...previous.content,
        profile: {
          ...previous.content.profile,
          ...changes,
        },
      },
    }));
  };

  // 2. Update availability
  const updateAvailability = (
    changes: Partial<PortfolioContent["availability"]>
  ) => {
    setHasLocalChanges(true);

    setDraft((previous) => ({
      ...previous,
      savedAt: new Date().toISOString(),
      content: {
        ...previous.content,
        availability: {
          ...previous.content.availability,
          ...changes,
        },
      },
    }));
  };

  // 3. Add a project
  const addProject = (
    newProject: PortfolioContent["projects"][number] = {
      id: crypto.randomUUID(),
      source: "custom",
      title: "",
      description: "",
      imageUrl: null,
      technologies: [],
    }
  ) => {

    setHasLocalChanges(true);

    setDraft((previous) => ({
      ...previous,
      savedAt: new Date().toISOString(),
      content: {
        ...previous.content,
        projects: [...previous.content.projects, newProject],
      },
    }));
  };

  // 4. Update a project
  const updateProject = (
    id: string,
    updatedProject: PortfolioContent["projects"][number]
  ) => {
    setHasLocalChanges(true);

    setDraft((previous) => ({
      ...previous,
      savedAt: new Date().toISOString(),
      content: {
        ...previous.content,
        projects: previous.content.projects.map((project) =>
          project.id === id
            ? { ...updatedProject, id: project.id }
            : project
        ),
      },
    }));
  };

  // 5. Remove a project
  const removeProject = (id: string) => {
    setHasLocalChanges(true);

    setDraft((previous) => ({
      ...previous,
      savedAt: new Date().toISOString(),
      content: {
        ...previous.content,
        projects: previous.content.projects.filter(
          (project) => project.id !== id
        ),
      },
    }));
  };

  // Reorder portfolio projects
  const reorderProject = (draggedId: string, targetId: string) => {
    setHasLocalChanges(true);

    setDraft((previous) => ({
      ...previous,
      savedAt: new Date().toISOString(),
      content: {
        ...previous.content,
        projects: reorderItems(
          previous.content.projects,
          draggedId,
          targetId
        ),
      },
    }));
  };

  // 6. Update contact information
  const updateContact = (
    changes: Partial<PortfolioContent["contact"]>
  ) => {
    setHasLocalChanges(true);

    setDraft((previous) => ({
      ...previous,
      savedAt: new Date().toISOString(),
      content: {
        ...previous.content,
        contact: {
          ...previous.content.contact,
          ...changes,
        },
      },
    }));
  };

  // 7. Change portfolio theme
  const setTheme = (theme: PortfolioContent["theme"]) => {
    setHasLocalChanges(true);

    setDraft((previous) => ({
      ...previous,
      savedAt: new Date().toISOString(),
      content: {
        ...previous.content,
        theme,
      },
    }));
  };

  const setAccentColor = (accentColor: string) => {
    setHasLocalChanges(true);

    setDraft((previous) => ({
      ...previous,
      savedAt: new Date().toISOString(),
      content: {
        ...previous.content,
        accentColor,
      },
    }));
  };

  const markThemeVisited = () => {
    if (!isLoaded || draft.themeVisited) return;
    setHasLocalChanges(true);
    setDraft(previous => ({ ...previous, themeVisited: true }));
  };

  const updateTextStyle = (
    changes: Partial<PortfolioTextStyle>
  ) => {
    setHasLocalChanges(true);

    setDraft((previous) => ({
      ...previous,
      savedAt: new Date().toISOString(),
      content: {
        ...previous.content,
        ...changes,
      },
    }));
  };

  // 8. Save the draft to localStorage only
  const saveDraft = useCallback(() => {
    if (!isLoaded || !storageKey) return;

    try {
      // Save the draft immediately in the browser
      localStorage.setItem(storageKey, JSON.stringify(draft));

      // Clear an earlier storage error asynchronously
      queueMicrotask(() => {
        setError((current) =>
          current === "Could not save your draft in this browser."
            ? null
            : current
        );
      });
    } catch (error) {
      console.error("Could not save portfolio draft:", error);

      // Report the storage error asynchronously
      queueMicrotask(() => {
        setError("Could not save your draft in this browser.");
      });
    }
  }, [draft, isLoaded, storageKey]);

  const saveDraftRef = useRef(saveDraft);
  useEffect(() => {
    saveDraftRef.current = saveDraft;
  }, [saveDraft]);

  // Debounced autosave (Issue 1 fix - reduces write frequency)
  const debouncedSaveDraft = useCallback(() => {
    if (debounceTimerRef.current !== null) {
      clearTimeout(debounceTimerRef.current);
    }
    
    debounceTimerRef.current = window.setTimeout(() => {
      saveDraft();
      debounceTimerRef.current = null;
    }, 500);
  }, [saveDraft]);

  // Automatically save whenever the student makes changes (with debouncing)
  useEffect(() => {
    if (!isLoaded || !hasLocalChanges) return;

    debouncedSaveDraft();
  }, [draft, isLoaded, hasLocalChanges, debouncedSaveDraft]);

  // Listen for changes from other tabs (Issue 1 fix)
  useEffect(() => {
    if (!storageKey || !isLoaded) return;
    
    const handleStorageChange = (event: StorageEvent) => {
      // Only respond to changes from OTHER tabs
      if (event.key !== storageKey || event.newValue === null) return;
      
      try {
        if (debounceTimerRef.current !== null) return;

        const remoteVersion = JSON.parse(event.newValue) as LocalDraft;

        const remoteTime = Date.parse(remoteVersion.savedAt);
        const currentTime = Date.parse(draft.savedAt);
        if (
          Number.isFinite(remoteTime) &&
          Number.isFinite(currentTime) &&
          remoteTime < currentTime
        ) {
          return;
        }

        const availableFrom = new Date(
          remoteVersion.content.availability.availableFrom
        );

        if (Number.isNaN(availableFrom.getTime())) {
          throw new Error("Invalid availability date");
        }

        setDraft({
          ...remoteVersion,
          content: {
            ...remoteVersion.content,
            availability: {
              ...remoteVersion.content.availability,
              availableFrom,
            },
          },
        });
        setHasLocalChanges(false);
      } catch (error) {
        console.warn("Could not parse remote draft from other tab:", error);
      }
    };
    
    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, [storageKey, isLoaded, draft.savedAt]);

  useEffect(() => {
    const flushPendingSave = () => {
      if (debounceTimerRef.current !== null) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
        saveDraftRef.current();
      }
    };

    window.addEventListener("beforeunload", flushPendingSave);
    return () => {
      window.removeEventListener("beforeunload", flushPendingSave);
      flushPendingSave();
    };
  }, []);

  const publishDraftResult = async (): Promise<ActionResult<{ slug: string }>> => {
    setIsPublishing(true);
    setError(null);

    try {
      const result = await publishPortfolio({
        content: draft.content,
        slug,
        visibility,
      });

      if (!result.success) {
        return result;
      }

      if (debounceTimerRef.current !== null) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }

      setSlugOverride(result.data.slug);
      setPublishedSlug(result.data.slug);
          setPublishedContent(JSON.stringify(result.data.content));
          setPublishedVisibility(result.data.visibility);
      setVisibility(result.data.visibility);
      setDraft((current) => ({
        ...current,
        content: {
          ...result.data.content,
          availability: {
            ...result.data.content.availability,
            availableFrom: new Date(
              result.data.content.availability.availableFrom
            ),
          },
        },
        savedAt: "",
        basedOn: result.data.updatedAt,
      }));
      setHasLocalChanges(Boolean(draft.themeVisited));

      if (storageKey) {
        try {
          localStorage.removeItem(storageKey);
        } catch (storageError) {
          console.error("Could not clear published portfolio draft:", storageError);
          return {
            success: true,
            data: { slug: result.data.slug },
            message:
              "Portfolio published, but the saved browser draft could not be cleared.",
          };
        }
      }

      return { success: true, data: { slug: result.data.slug } };
    } catch (publishError) {
      console.error("Could not publish portfolio:", publishError);
      const message =
        publishError instanceof Error
          ? publishError.message
          : "Could not publish your portfolio.";
      return failure(message);
    } finally {
      setIsPublishing(false);
    }
  };
  const deletePublishedPortfolio = async (): Promise<ActionResult> => {
    if (!storageKey || !publishedSlug) return failure("No published portfolio to delete.");
    const retainedDraft = { ...draft, basedOn: null, savedAt: new Date().toISOString() };
    try {
      localStorage.setItem(storageKey, JSON.stringify(retainedDraft));
    } catch {
      return failure("Could not preserve your local draft. Your portfolio was not deleted.");
    }
    setIsPublishing(true);
    try {
      const result = await deletePortfolio();
      if (!result.success) return result;
      setPublishedSlug(null);
      setPublishedContent(null);
      setDraft(retainedDraft);
      setHasLocalChanges(true);
      return result;
    } catch {
      return failure("Could not delete your portfolio.");
    } finally {
      setIsPublishing(false);
    }
  };

  const publishDraft = async (): Promise<boolean> =>
    (await publishDraftResult()).success;

  return {
    draft,
    isLoaded,
    loadError,
    canPublish,
    hasLocalChanges,
    hasUnpublishedChanges: publishedContent !== null && (
      JSON.stringify(draft.content) !== publishedContent ||
      slug !== publishedSlug || visibility !== publishedVisibility
    ),
    error,
    updateProfile,
    updateAvailability,
    addProject,
    updateProject,
    removeProject,
    reorderProject,
    updateContact,
    setTheme,
    markThemeVisited,
    setAccentColor,
    updateTextStyle,
    saveDraft,
    isPublishing,
    publishDraft,
    publishDraftResult,
    deletePublishedPortfolio,
    slug,
    setSlug,
    publishedSlug,
    visibility,
    setVisibility,
    notice,
  };
}
