import { z } from "zod";
import { parseTinkercadUrl } from "@/lib/tinkercad";

const httpUrlSchema = z
  .string()
  .trim()
  .url("Please enter a valid URL (including https://)")
  .refine(
    (val) => {
      try {
        const u = new URL(val);
        return u.protocol === "https:" || u.protocol === "http:";
      } catch {
        return false;
      }
    },
    { message: "URL must start with http:// or https://" }
  );

export const RESEARCH_STATUS_OPTIONS = [
  "Idea / Proposal",
  "In Progress",
  "Completed",
  "Published / Under Review",
] as const;

export const unchartedSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Research title must be at least 3 characters")
    .max(180, "Title must be 180 characters or fewer"),
  author: z
    .string()
    .trim()
    .min(2, "Author name is required")
    .max(120, "Author name is too long"),
  coAuthors: z.string().trim().max(300, "Co-authors list is too long").optional().default(""),
  date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Please pick a valid date"),
  researchStatus: z.enum(RESEARCH_STATUS_OPTIONS),
  summary: z
    .string()
    .trim()
    .min(20, "Short summary must be at least 20 characters")
    .max(1000, "Short summary must be 1000 characters or fewer"),
  link: httpUrlSchema,
});

export const skunkworksSchema = z.object({
  ideaPitch: z
    .string()
    .trim()
    .min(3, "Idea pitch must be at least 3 characters")
    .max(160, "Idea pitch must be 160 characters or fewer"),
  problemStatement: z
    .string()
    .trim()
    .min(15, "Problem statement must be at least 15 characters")
    .max(1500, "Problem statement must be 1500 characters or fewer"),
  howItWorks: z
    .string()
    .trim()
    .min(15, "Please explain how it works (at least 15 characters)")
    .max(2000, "Explanation must be 2000 characters or fewer"),
  tinkercadUrl: z
    .string()
    .trim()
    .max(500, "URL is too long")
    .optional()
    .default("")
    .refine(
      (val) => {
        if (!val) return true;
        return parseTinkercadUrl(val).isValid;
      },
      { message: "Only valid tinkercad.com or www.tinkercad.com URLs are allowed" }
    ),
  roughHardware: z
    .string()
    .trim()
    .min(5, "List rough hardware components (at least 5 characters)")
    .max(1200, "Hardware list must be 1200 characters or fewer"),
  requiredFund: z.string().trim().max(500, "Keep fund/components note under 500 characters").optional().default(""),
});

export const submissionRequestSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("uncharted"),
    payload: unchartedSchema,
  }),
  z.object({
    type: z.literal("skunkworks"),
    payload: skunkworksSchema,
  }),
]);

export const adminReviewSchema = z.object({
  submissionId: z.string().trim().min(1, "Submission ID is required"),
  action: z.enum(["approve", "needs_revision"]),
  starsAwarded: z
    .number()
    .int("SynapStars must be a whole number")
    .min(0, "SynapStars cannot be negative")
    .max(500, "Maximum 500 SynapStars per submission"),
  published: z.boolean().default(false),
  feedback: z.string().trim().max(1000, "Feedback must be 1000 characters or fewer").optional().default(""),
});

export const manualStarSchema = z.object({
  userId: z.string().trim().min(1, "User ID is required"),
  delta: z
    .number()
    .int("Adjustment must be a whole number")
    .refine((v) => v !== 0, { message: "Adjustment cannot be zero" })
    .refine((v) => v >= -500 && v <= 500, {
      message: "Adjustment must be between -500 and +500",
    }),
  reason: z
    .string()
    .trim()
    .min(3, "Please provide a short reason (at least 3 characters)")
    .max(240, "Reason is too long"),
});

export const eventSchema = z.object({
  category: z.enum(["college_hackathon", "national_hackathon", "club_event"]),
  title: z.string().trim().min(3, "Title is required").max(140),
  dateRange: z.string().trim().min(2, "Date or range is required").max(100),
  locationMode: z.string().trim().min(2, "Location or mode is required").max(120),
  description: z.string().trim().min(10, "Short description is required").max(600),
  url: z
    .string()
    .trim()
    .optional()
    .default("")
    .refine(
      (val) => {
        if (!val) return true;
        try {
          const u = new URL(val);
          return u.protocol === "https:" || u.protocol === "http:";
        } catch {
          return false;
        }
      },
      { message: "URL must start with http:// or https://" }
    ),
});
