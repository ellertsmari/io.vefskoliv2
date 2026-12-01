import { z } from "zod";

export const optionalUrl = z
  .string()
  .trim()
  .max(2000)
  .refine((value) => value === "" || /^https?:\/\//.test(value), {
    message: "Must be a link starting with http(s)://",
  });
