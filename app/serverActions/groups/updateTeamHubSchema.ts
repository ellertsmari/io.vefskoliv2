import { z } from "zod";
import { optionalStoredImageSchema } from "utils/imageUpload";
import { objectIdSchema } from "./helpers";
import { optionalUrl } from "./optionalUrl";

export const UpdateTeamHubSchema = z.object({
  teamId: objectIdSchema,
  name: z.string().trim().min(1, { message: "Team name is required" }).max(100),
  projectName: z.string().trim().max(200),
  tagline: z.string().trim().max(140),
  projectDescription: z.string().max(20000),
  links: z.object({
    github: optionalUrl,
    figma: optionalUrl,
    figjam: optionalUrl,
    website: optionalUrl,
    backend: optionalUrl,
  }),
  // Images save the moment they are picked (see setTeamImage), so the hub form
  // no longer sends them. Optional rather than removed: an older client that
  // still sends them keeps working.
  coverImage: optionalStoredImageSchema.optional(),
  teamPhoto: optionalStoredImageSchema.optional(),
  logo: optionalStoredImageSchema.optional(),
});

export type UpdateTeamHubData = z.input<typeof UpdateTeamHubSchema>;
