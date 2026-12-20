import { optionalUrl } from "serverActions/groups/optionalUrl";
import { isWebLink } from "utils/webLink";

export function isValidProjectLink(value: string): boolean {
  const parsed = optionalUrl.safeParse(value);
  return parsed.success && (parsed.data === "" || isWebLink(parsed.data));
}
