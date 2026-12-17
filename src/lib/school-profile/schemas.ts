import { z } from "zod";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use at most ${max} characters.`)
    .transform((value) => (value === "" ? null : value));

export const schoolProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter the school name.")
    .max(200, "Use at most 200 characters."),
  address: optionalText(300),
  phone: optionalText(40).refine(
    (value) => value === null || /^[+0-9 ()-]{6,40}$/.test(value),
    "Use digits, spaces, brackets, + or - only.",
  ),
  email: optionalText(254).refine(
    (value) => value === null || z.string().email().safeParse(value).success,
    "Enter a valid email address.",
  ),
});

export type SchoolProfileInput = z.infer<typeof schoolProfileSchema>;
