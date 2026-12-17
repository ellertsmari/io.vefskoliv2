"use client";
import styled, { css } from "styled-components";
import { HiOutlineArrowLongRight } from "react-icons/hi2";
import { GalleryItemContainer, GalleryItemImage } from "app/components/gallery/styles";
import type { PortfolioNameStyle } from "types/portfolioTypes";

/* Shared look of the public portfolio page. Colours come from the
   --portfolio-* variables that themes.ts sets for the chosen theme. */

const BREAKPOINT = "768px";
const CV_WIDTH = "144px";
const LOGO_TEXT_OFFSET = "50px";

/* Queries the page's own width (set on Page below), so the builder's
   mobile preview gets the phone layout even in a wide window. */
const CONTAINER = "@container portfolio";

export const Page = styled.div`
  min-height: 100%;
  background: var(--portfolio-bg);
  color: var(--portfolio-text);
  font-family: var(--portfolio-sans), sans-serif;
  display: flex;
  flex-direction: column;
  container-type: inline-size;
  container-name: portfolio;
`;

export const Container = styled.div`
  width: 100%;
  max-width: 1280px;
  margin: 0 auto;
  /* 16px on phones, growing to 32px: the same edge spacing as the LMS pages. */
  padding: 0 clamp(16px, 2cqi, 32px);
`;

/* ---------- Header ---------- */

export const HeaderBar = styled.header`
  padding-top: 24px;
`;

export const HeaderRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  position: relative;
  gap: 16px;

  /* The header line starts after the logo mark, not under it. */
  &::after {
    content: "";
    position: absolute;
    left: ${LOGO_TEXT_OFFSET};
    right: 0;
    bottom: 0;
    /* A border, not a 1.5px-high background: browsers round borders the same
       way as the tab outlines, so the line matches their thickness. */
    border-bottom: 1.5px solid var(--portfolio-line);
  }

  ${CONTAINER} (max-width: ${BREAKPOINT}) {
    &::after {
      left: 0;
    }
  }
`;

export const LogoWrap = styled.div`
  padding-bottom: 12px;
  display: flex;
  align-items: center;
  filter: var(--portfolio-logo-filter);
  margin-bottom: -24px; /* the header line runs through the middle of the logo */

  ${CONTAINER} (max-width: ${BREAKPOINT}) {
    margin-bottom: 0; /* the logo sits on its own row above the tabs */
  }
`;

export const Tabs = styled.nav`
  display: flex;
  margin-right: ${CV_WIDTH}; /* the CV button hangs in this gap, below the line */

  ${CONTAINER} (max-width: ${BREAKPOINT}) {
    margin-right: 0;
    width: 100%;
  }
`;

/* Folder-style tabs: the active tab is filled black, the others white. */
export const Tab = styled.button<{ $active: boolean }>`
  min-height: 32px;
  min-width: ${CV_WIDTH};
  padding: 0 24px;
  border: 1.5px solid var(--portfolio-line);
  border-radius: 26px 26px 0 0;
  font: inherit;
  font-family: var(--portfolio-mono), monospace;
  font-size: var(--text-sm);
  letter-spacing: 0.02em;
  cursor: pointer;
  background: transparent;
  color: var(--portfolio-text);

  position: relative;

  & + & {
    margin-left: -1.5px; /* neighbouring tabs share one border line */
  }

  ${({ $active }) =>
    $active &&
    css`
      z-index: 1; /* the active tab's full outline sits above its neighbours */
      background: var(--portfolio-tab-active);
      color: var(--portfolio-tab-active-text);
    `}

  &:focus-visible {
    outline: 2px solid var(--theme-module3-100);
    outline-offset: 2px;
  }

  ${CONTAINER} (max-width: ${BREAKPOINT}) {
    flex: 1; /* three equal tabs across the screen */
    min-width: 0;
    padding: 0 14px;
  }
`;

export const MetaRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px;
  align-items: flex-start;
`;

export const Location = styled.span`
  padding-top: 10px;
  padding-left: ${LOGO_TEXT_OFFSET};
  font-size: var(--text-xs);
  font-family: var(--portfolio-mono), monospace;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--portfolio-muted);

  ${CONTAINER} (max-width: ${BREAKPOINT}) {
    padding-left: 0;
  }
`;

/* Hangs below the header line; its colour is the student's accent colour. */
export const CvLink = styled.a`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 32px;
  min-width: ${CV_WIDTH};
  padding: 0 24px;
  margin-left: auto;
  margin-top: -1.5px; /* tucks under the header line, like the tabs sit on it */
  border-radius: 0 0 26px 26px;
  background: var(--portfolio-accent);
  color: var(--primary-black-100);
  font-size: var(--text-sm);
  font-family: var(--portfolio-mono), monospace;
  text-decoration: none;
  letter-spacing: 0.02em;

  &:focus-visible {
    outline: 2px solid var(--theme-module3-100);
    outline-offset: 2px;
  }

  /* On phones the CV is only in the footer, as an accent button. */
  ${CONTAINER} (max-width: ${BREAKPOINT}) {
    display: none;
  }

  /* No CV uploaded: it looks and hovers the same, but is not a link. */
  &[aria-disabled="true"] {
    cursor: default;
  }
`;

/* ---------- Main ---------- */

export const Main = styled.main`
  flex: 1;
  padding: 64px 0 96px;

  ${CONTAINER} (max-width: ${BREAKPOINT}) {
    padding-bottom: 48px; /* 96px is half a phone screen of empty space */
  }
`;

/* ---------- Hero ---------- */

export const HeroSection = styled.section<{ $withPhoto?: boolean }>`
  margin-bottom: 48px;

  /* On the about tab the photo sits to the right of the name;
     on phones it moves under the text. */
  ${({ $withPhoto }) =>
    $withPhoto &&
    css`
      ${CONTAINER} (min-width: ${BREAKPOINT}) {
        display: grid;
        grid-template-columns: 1fr 25%; /* the photo grows with the page, the text keeps its room */
        gap: 32px;
        align-items: center;
      }
    `}
`;

export const HeroText = styled.div`
  min-width: 0; /* lets a long name wrap inside the grid column */
`;

export const HeroPhoto = styled.div`
  margin-top: 24px;
  aspect-ratio: 1 / 1; /* the builder asks for square photos */
  border-radius: var(--radius-lg);
  overflow: hidden;

  ${CONTAINER} (min-width: ${BREAKPOINT}) {
    margin-top: 0;
  }

  ${CONTAINER} (max-width: ${BREAKPOINT}) {
    width: 60%; /* at full width the photo would fill the whole phone screen */
  }

  img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

/* Neutral, like the project image placeholder. */
export const HeroPhotoPlaceholder = styled(HeroPhoto)`
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--portfolio-placeholder);
  color: var(--primary-black-60);
  font-family: var(--portfolio-mono), monospace;
  font-size: var(--text-xs);
  letter-spacing: 0.08em;
  text-transform: uppercase;
`;

export const HeroName = styled.h1<{ $font: string }>`
  margin: 0;
  font-family: ${({ $font }) => $font};
  font-size: clamp(3rem, 8cqi, 6rem);
  font-weight: 500;
  line-height: 1;
  letter-spacing: -0.04em;
  overflow-wrap: anywhere; /* a very long name wraps instead of widening the page */
`;

/* The last name: outlined (the default) or filled like the first name.
   Still real text, so screen readers and search engines read it. */
export const LastName = styled.span<{ $nameStyle: PortfolioNameStyle }>`
  ${({ $nameStyle }) =>
    $nameStyle === "outline" &&
    css`
      @supports (-webkit-text-stroke: 1px black) {
        color: transparent;
        -webkit-text-stroke: 1.5px var(--portfolio-text);
      }
    `}
`;

/* The headline and the tagline share one line; on phones the tagline wraps
   to its own line and sits on the right, so the two lines form a step. */
export const HeroLines = styled.p`
  margin: 8px 0 0;
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  column-gap: 16px;
  font-family: var(--portfolio-sans), sans-serif;
  line-height: 1.15;
`;

/* A bit smaller than Figma (64px and 50px), so the headline and the tagline
   still fit on one line next to the photo on the about tab: 52px and 40px
   at 1280px. Both tabs use the same sizes, so the hero doesn't jump when
   switching tabs. */
export const Headline = styled.span`
  font-size: clamp(1.75rem, 4cqi, 3.25rem);
  font-weight: 700;
`;

export const Tagline = styled.span<{ $font: string; $italic: boolean }>`
  color: var(--portfolio-accent);
  font-family: ${({ $font }) => $font};
  font-style: ${({ $italic }) => ($italic ? "italic" : "normal")};
  font-size: clamp(1.5rem, 3.1cqi, 2.5rem);
  /* Italic letters already lean into each other, so no extra space */
  letter-spacing: ${({ $italic }) => ($italic ? "0" : "0.02em")};

  ${CONTAINER} (max-width: ${BREAKPOINT}) {
    margin-left: auto;
  }
`;

/* Shown only while the student is open to an internship. */
export const Availability = styled.p`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin: 16px 0 0;
  padding: 4px 10px; /* 10px, not 12px: the badge fits one line in the 375px preview */
  border-radius: var(--radius-pill);
  background: var(--portfolio-badge);
  color: var(--portfolio-badge-text);
  font-family: var(--portfolio-mono), monospace;
  font-size: var(--text-xs);
`;

/* A long, thin arrow that matches the mono text. The → character isn't in
   our Roboto Mono subset, so the browser took one from another font. */
export const AvailabilityArrow = styled(HiOutlineArrowLongRight)`
  width: 16px;
  height: 16px;
  vertical-align: -4px;
`;

export const AvailabilityDot = styled.span`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--portfolio-badge-dot);
`;

/* ---------- Works ---------- */

export const WorksSection = styled.section`
  margin-top: 48px;
`;

export const WorksHeading = styled.h2`
  margin: 0 0 24px;
  font-family: var(--portfolio-sans), sans-serif;
  font-size: var(--text-2xl);
  font-weight: 600;
`;

/* The number of columns depends on how many projects there are (see
   Works.tsx). The Gallery's grid keeps adding columns on a wide screen, so it
   is not reused here; the cards themselves are. */
export const WorksGrid = styled.div<{ $columns: 1 | 2 | 3 }>`
  display: grid;
  grid-template-columns: repeat(${({ $columns }) => $columns}, 1fr);
  gap: 24px;

  /* A single project: one wide card with the image on the left. */
  ${({ $columns }) =>
    $columns === 1 &&
    css`
      ${CONTAINER} (min-width: ${BREAKPOINT}) {
        & > * {
          flex-direction: row;
        }

        & > * > :first-child {
          flex: none;
          width: 50%;
        }
      }
    `}

  /* Three columns get too narrow on a tablet. */
  ${({ $columns }) =>
    $columns === 3 &&
    css`
      ${CONTAINER} (max-width: 1100px) {
        grid-template-columns: repeat(2, 1fr);
      }
    `}

  ${CONTAINER} (max-width: ${BREAKPOINT}) {
    grid-template-columns: 1fr; /* one card per row on phones */
  }
`;

/* The Gallery card with the theme's card colours. */
export const ProjectCardContainer = styled(GalleryItemContainer)`
  position: relative;
  background: var(--portfolio-surface);
  color: var(--portfolio-surface-text);
`;
export const ProjectDragHandle = styled.button`
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 2;

  display: grid;
  place-items: center;

  width: 36px;
  height: 36px;
  padding: 0;

  background: white;
  color: #242424;
  border: 1px solid #d5d5d5;
  border-radius: 8px;

  cursor: grab;
  touch-action: none;
  &:active {
    cursor: grabbing;
  }

  &:focus-visible {
    outline: 2px solid #242424;
    outline-offset: 2px;
  }
`;
/* The Gallery image box has a fixed height, which looks flat in a wide
   two-column card. Here it keeps a 16:10 shape at any width. */
export const ProjectImage = styled(GalleryItemImage)`
  height: auto;
  aspect-ratio: 16 / 10;
`;

/* Shown when a project has no image: neutral, like the photo frame in Figma,
   so it doesn't clash with the student's accent colour. */
export const ProjectPlaceholder = styled(ProjectImage)`
  background: var(--portfolio-project-placeholder);
  color: var(--primary-black-60);
  font-family: var(--portfolio-mono), monospace;
  font-size: var(--text-xs);
  letter-spacing: 0.08em;
  text-transform: uppercase;
`;

export const ProjectSourceBadge = styled.span`
  display: inline-flex;
  align-self: center;
  flex: none;
  white-space: nowrap;
  padding: 6px 12px;
  border-radius: var(--radius-pill);
  background: var(--portfolio-badge);
  color: var(--portfolio-badge-text);
  font-family: var(--portfolio-sans), sans-serif;
  font-size: var(--text-xs);
  font-weight: 400;
`;

export const ProjectTitleRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;

  & > h3 {
    flex: 1;
    min-width: 0;
  }
`;

export const ProjectMemberNames = styled.p`
  margin: 0;
  color: var(--portfolio-muted);
  font-family: var(--portfolio-mono), monospace;
  font-size: var(--text-xs);
`;

/* The full text of a long project description, shown over the cut one.
   It grows upwards over the image, so the card (overflow: hidden) never
   clips it. Hidden only visually: screen readers always read it. */
export const DescriptionPopover = styled.span`
  position: absolute;
  left: -10px;
  right: -10px;
  bottom: -10px;
  z-index: 2;
  padding: 10px;
  border: 1px solid var(--primary-black-10);
  border-radius: var(--radius-md);
  background: var(--primary-white);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
  color: var(--primary-black-100);
  font-family: "Source Sans 3", sans-serif;
  font-size: var(--text-sm);
  line-height: 1.5;
  opacity: 0;
  transform: translateY(4px);
  pointer-events: none;
  transition: opacity 0.15s ease, transform 0.15s ease;
`;

/* Wraps a long description: hover, keyboard focus or a tap shows the popover. */
export const DescriptionHover = styled.div`
  position: relative;
  flex: 1;
  cursor: default;

  &:hover ${DescriptionPopover},
  &:focus ${DescriptionPopover} {
    opacity: 1;
    transform: translateY(0);
  }

  &:focus-visible {
    outline: 2px solid var(--theme-module3-100);
    outline-offset: 4px;
    border-radius: 4px;
  }
`;

/* ---------- About ---------- */

export const AboutSection = styled.section`
  margin-bottom: 48px;
`;

export const AboutHeading = styled.h2`
  margin: 0 0 16px;
  font-family: var(--portfolio-sans), sans-serif;
  font-size: var(--text-3xl);
  font-weight: 700;
  letter-spacing: 0.06em;
`;

export const AboutText = styled.div`
  max-width: 65ch; /* comfortable line length for reading */
  font-family: var(--portfolio-sans), sans-serif;
  font-size: var(--text-base);
  line-height: 1.6;

  p {
    margin: 0 0 1em;
  }

  p:last-child {
    margin-bottom: 0;
  }
`;

/* One row of facts between two lines; 2 × 2 on phones. */
export const Facts = styled.dl`
  margin: 0 0 48px;
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: 1fr;
  border-top: 1.5px solid var(--portfolio-line);
  border-bottom: 1.5px solid var(--portfolio-line);

  /* On phones: 2 × 2 like a table without an outer border, with thin
     lines only between the cells (see Fact). */
  ${CONTAINER} (max-width: ${BREAKPOINT}) {
    grid-auto-flow: row;
    grid-template-columns: repeat(2, 1fr);
    border: none;
  }
`;

export const Fact = styled.div`
  padding: 20px 16px 20px 0;

  & + & {
    padding-left: 20px;
    border-left: 1px solid var(--portfolio-divider);
  }

  ${CONTAINER} (max-width: ${BREAKPOINT}) {
    padding: 12px 16px 12px 0;

    & + & {
      padding-left: 0;
      border-left: none;
    }

    /* The right column gets a line on its left… */
    &:nth-child(even) {
      padding: 12px 0 12px 16px;
      border-left: 1px solid var(--portfolio-divider);
    }

    /* …and the second row a line on top. */
    &:nth-child(n + 3) {
      border-top: 1px solid var(--portfolio-divider);
    }
  }
`;

export const FactLabel = styled.dt`
  margin: 0 0 6px;
  color: var(--portfolio-muted);
  font-family: var(--portfolio-mono), monospace;
  font-size: var(--text-xs);
  letter-spacing: 0.08em;
  text-transform: uppercase;
`;

export const FactValue = styled.dd`
  margin: 0;
  font-family: var(--portfolio-sans), sans-serif;
  font-size: var(--text-base);
  font-weight: 700;
`;

export const SkillsHeading = styled.h2`
  margin: 0 0 24px;
  font-family: var(--portfolio-sans), sans-serif;
  font-size: var(--text-3xl);
  font-weight: 600;
`;

export const SkillGroups = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 24px 48px;
`;

export const SkillCard = styled.div`
  padding: 20px;
  border: 1.5px solid var(--portfolio-line);
  border-radius: var(--radius-lg);
  background: var(--portfolio-surface);
  color: var(--portfolio-surface-text);
`;

/* Styled like the facts row: a small grey label, the skills big and bold,
   because the skills are what a recruiter looks for. */
export const SkillCardTitle = styled.h3`
  margin: 0 0 8px;
  color: var(--primary-black-60);
  font-family: var(--portfolio-mono), monospace;
  font-size: var(--text-xs);
  font-weight: 400;
  letter-spacing: 0.08em;
  text-transform: uppercase;
`;

export const SkillCardList = styled.p`
  margin: 0;
  font-family: var(--portfolio-sans), sans-serif;
  font-size: var(--text-base);
  font-weight: 700;
  line-height: 1.5;
`;

/* ---------- Footer ---------- */

export const FooterBar = styled.footer`
  background: var(--portfolio-footer);
  color: var(--portfolio-footer-text);
  padding: 80px 0 24px;
`;

export const FooterHeading = styled.h2`
  margin: 0 0 24px;
  font-size: clamp(2rem, 3.75cqi, 3rem);
  line-height: 1.05;
  font-weight: 700;
`;

export const FooterLinks = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 24px;

  /* The white fill follows the pointer: while any link is hovered,
     the others (including E-MAIL) go back to the outline style. */
  @media (hover: hover) {
    &:hover > :not(:hover):not([data-accent]) {
      background: transparent;
      color: var(--portfolio-footer-text);
    }
  }

  ${CONTAINER} (max-width: ${BREAKPOINT}) {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
  }
`;

const accentFill = css`
  border-color: var(--portfolio-accent);
  background: var(--portfolio-accent);
  color: var(--primary-black-100);
`;

export const FooterLink = styled.a<{ $primary?: boolean }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 48px;
  min-width: 160px;
  padding: 0 24px;
  border-radius: var(--radius-md);
  border: 1.5px solid var(--portfolio-footer-text);
  color: var(--portfolio-footer-text);
  text-decoration: none;
  font-size: var(--text-sm);
  font-family: var(--portfolio-mono), monospace;
  letter-spacing: 0.04em;
  transition: background 0.2s, color 0.2s;

  ${({ $primary }) =>
    $primary &&
    css`
      background: var(--portfolio-footer-text);
      color: var(--portfolio-footer);
    `}

  @media (hover: hover) {
    &:hover {
      background: var(--portfolio-footer-text);
      color: var(--portfolio-footer);
    }
  }

  /* The CV fills with the student's accent colour on hover… */
  @media (hover: hover) {
    &[data-accent]:hover {
      ${accentFill}
    }
  }

  &:focus-visible {
    outline: 2px solid var(--theme-module3-60);
    outline-offset: 2px;
  }

  ${CONTAINER} (max-width: ${BREAKPOINT}) {
    min-width: 0;

    /* …and always on phones, where the header's download CV is hidden. */
    &[data-accent] {
      ${accentFill}
    }
  }

  /* An empty field: it looks and hovers the same, but is not a link. */
  &[aria-disabled="true"] {
    cursor: default;
  }
`;

export const FooterBottom = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
  margin-top: 40px;
  padding-top: 32px;
  border-top: 1px solid color-mix(in srgb, var(--portfolio-footer-text) 40%, transparent);
  font-size: var(--text-xs);
  font-family: var(--portfolio-mono), monospace;
  color: color-mix(in srgb, var(--portfolio-footer-text) 70%, transparent);
`;

/* The pill from the design: "Copy portfolio link" next to "Portfolio made with…". */
export const CopyLinkButton = styled.button`
  min-height: 40px;
  min-width: 180px; /* the same width for "Link copied!", so the button doesn't jump */
  padding: 0 18px;
  border: 1px solid color-mix(in srgb, var(--portfolio-footer-text) 40%, transparent);
  border-radius: var(--radius-pill);
  background: none;
  color: var(--portfolio-footer-text);
  font: inherit;
  cursor: pointer;

  @media (hover: hover) {
    &:hover {
      border-color: var(--portfolio-footer-text);
    }
  }

  &:focus-visible {
    outline: 2px solid var(--portfolio-footer-text);
    outline-offset: 2px;
  }
`;
