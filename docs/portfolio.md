# Student portfolio

Students build a personal portfolio in the LMS and publish it on a public page they can share with employers. This guide is for developers working on the feature.

## What the portfolio has

- **Profile:** name, headline, about, photo, skills, languages and availability
- **Projects:** up to six: the student's own, projects they handed in on a guide, or group projects from the showcase
- **Theme:** Minimal, Editorial or Studio, an accent colour, and styles for the name and the second line
- **Contact:** email, LinkedIn, GitHub and a CV (PDF)

The public page has three tabs: works, about me and contact.

## How it works

```
Builder (/LMS/portfolio)  →  draft in localStorage  →  Publish  →  public page /portfolio/<slug>
```

1. **Builder** (`/LMS/portfolio`): four steps, Profile → Projects → Theme → Contact, with a live preview next to them.
2. **Draft**: every change is saved in the browser's `localStorage` (key `portfolio-draft:<studentId>`), 0.5 s after the last edit and when the student leaves the page. Nothing is written to the server while editing.
3. **Publish** is the only server write. It validates the whole portfolio and saves it to the database. After that the local draft is cleared.
4. **Public page** (`/portfolio/<slug>`) shows the published version.

Other things to know:

- **Two tabs:** when one tab saves, the other tab loads that draft too, so both show the same thing.
- **Old draft:** if a newer version was published from another device, the builder loads the published version and shows a notice instead of the old draft.
- **Preview** (`/LMS/portfolio/preview`): the draft as a full page, visible only to the student. A banner says whether this version is published or has unpublished changes.
- **Status** in the top bar: *Not published yet*, *Unpublished changes* or *Published*.
- **Delete:** in the publish dialog the student can delete their published portfolio (with a confirmation). The public page then gives 404 and is removed from the sitemap. The local draft stays, so they can publish again later. Uploaded files (photo, project images, CV) stay in Blob storage.

## Where the code is

| What | Where |
| --- | --- |
| Builder page | `app/LMS/portfolio/page.tsx` |
| Builder parts (top bar, step rail, side panel, preview) | `app/LMS/portfolio/builder/` |
| Draft state, autosave, publish | `app/LMS/portfolio/builder/useDraft.tsx` |
| The four steps | `app/LMS/portfolio/steps/` |
| Publish dialog | `app/LMS/portfolio/publish/PublishDialog.tsx` |
| Draft preview page | `app/LMS/portfolio/preview/page.tsx` |
| Public page | `app/portfolio/[slug]/page.tsx` |
| Portfolio view (used by the public page **and** the builder preview) | `app/components/portfolio/view/` |
| Themes, accent colour, fonts | `app/components/portfolio/view/themes.ts`, `fonts.ts` |
| Server actions (publish, load, delete, public page, sitemap) | `app/serverActions/portfolio/` |
| Database model | `app/models/portfolio.ts` |
| Types | `types/portfolioTypes.ts` |
| Tests | `__tests__/portfolio/`, `__tests__/components/PortfolioView.test.tsx`, `__tests__/serverActions/publishPortfolio.test.ts` |

Because the builder preview and the public page use the same `PortfolioView`, a change there shows up in both places.

## Data

- **Collection:** `portfolios`, one document per student (`studentId` is unique).
- **Fields:** `content` (profile, availability, projects, contact, theme, accent colour, name and second line styles), `slug`, `visibility`, `publishedAt`, `updatedAt`.
- **Visibility:**
  - `public`: anyone can open the page, and it is in the sitemap.
  - `hidden`: only the owner can open it; everyone else gets 404. Not in the sitemap.
- **Slug** (the address): 3–60 characters, lowercase letters, numbers and single hyphens (`anna-jonsdottir`). It must be unique. The builder suggests one from the student's name, and the student can change it in the publish dialog. Changing it breaks the old link, and the dialog warns about that.
- **Projects** come in three kinds:
  - the student's own (`source: "custom"`): everything is stored in the portfolio;
  - a project they handed in on a guide (`source: "guideReturn"`): only the `returnId` is stored; the title, links and image are loaded from the hand-in when the page is shown, and publish checks that the hand-in belongs to the student;
  - a group project from the showcase (`source: "groupShowcase"`): only the `teamId` is stored; the details are loaded from the showcase and follow the team's showcase consent settings, and publish checks that the student is in the team.

### Adding a field

Keep new fields in `content` optional, and treat "empty" as today's look, so older portfolios don't change. Add the field in three places:

1. `types/portfolioTypes.ts`
2. `app/models/portfolio.ts`
3. the zod schema in `app/serverActions/portfolio/publish.ts`

If one is missing, publish drops or rejects the field.

## Environment variables

| Variable | What for |
| --- | --- |
| `MONGODB_CONNECTION` | The database (same as the rest of the LMS). |
| `BLOB_READ_WRITE_TOKEN` | Uploads to Vercel Blob: the profile photo and project images (`/api/blob/upload`) and the CV as a PDF (`/api/portfolio/cv`). Without it, everything else works but uploads fail. |

## How to test

- **Before a pull request:** `yarn verify` (build, typecheck, lint, tests). Uploads are mocked in the tests, so no Blob token is needed.
- **Only the portfolio tests:** `yarn test __tests__/portfolio __tests__/components/PortfolioView.test.tsx`
- **In the browser, safely:** `yarn e2e:dev` starts the app on [localhost:3999](http://localhost:3999) with its own throwaway database, so nothing touches real student data. The database is empty again every time you restart it.
  - The test students, the teacher and their password are in `e2e/users.ts`.
  - Two students can be signed in at once in two different browsers (or a normal and a private window), e.g. to check that one student can't see another's hidden portfolio.
- **On a Vercel preview:** check things that need the real setup there, like uploads. Ask the owner of the Vercel project which database previews use and which test account to sign in with.

Do **not** test with `.env.local` pointing at a shared database: signing in as a student and publishing writes real data.

## Gotchas

- **Restart the dev server after changing `app/models/portfolio.ts`.** Mongoose keeps the old schema in memory, so new fields are silently dropped when you save, and pages can hang. Stop `yarn dev` / `yarn e2e:dev` with Ctrl+C and start it again.
- **Fonts:** only fonts listed in `app/components/portfolio/view/fonts.ts` can be used. Extra fonts use `preload: false`, so a portfolio only downloads the fonts it actually uses. Keep the lists short.
