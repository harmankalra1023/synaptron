import { z } from "zod";
import { parseTinkercadUrl } from "@/lib/tinkercad";

const httpUrlSchema = z
  .string()
  .trim()
  .url("Please enter a valid link (starting with https://)")
  .refine(
    (val) => {
      try {
        const u = new URL(val);
        return u.protocol === "https:" || u.protocol === "http:";
      } catch {
        return false;
      }
    },
    { message: "Link must start with http:// or https://" }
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
    .min(3, "Please give your research a title (at least 3 characters)")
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
    .min(20, "Write a short summary (at least 20 characters)")
    .max(1000, "Short summary must be 1000 characters or fewer"),
  link: httpUrlSchema,
});

export const skunkworksSchema = z.object({
  ideaPitch: z
    .string()
    .trim()
    .min(3, "Give your idea a short name (at least 3 characters)")
    .max(160, "Idea pitch must be 160 characters or fewer"),
  problemStatement: z
    .string()
    .trim()
    .min(15, "Explain the problem in at least 15 characters")
    .max(1500, "Problem statement must be 1500 characters or fewer"),
  howItWorks: z
    .string()
    .trim()
    .min(15, "Explain how it works in at least 15 characters")
    .max(2000, "Explanation must be 2000 characters or fewer"),
  tinkercadUrl: z
    .string()
    .trim()
    .max(500, "Link is too long")
    .optional()
    .default("")
    .refine(
      (val) => {
        if (!val) return true;
        return parseTinkercadUrl(val).isValid;
      },
      { message: "Only links from tinkercad.com or www.tinkercad.com are allowed" }
    ),
  roughHardware: z
    .string()
    .trim()
    .min(5, "List rough hardware parts (at least 5 characters)")
    .max(1200, "Hardware list must be 1200 characters or fewer"),
  requiredFund: z.string().trim().max(500, "Keep budget/parts note under 500 characters").optional().default(""),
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
  feedback: z.string().trim().max(1000, "Note must be 1000 characters or fewer").optional().default(""),
});

export const manualStarSchema = z.object({
  userId: z.string().trim().min(1, "User ID is required"),
  delta: z
    .number()
    .int("Change must be a whole number")
    .refine((v) => v !== 0, { message: "Change cannot be zero" })
    .refine((v) => v >= -500 && v <= 500, {
      message: "Change must be between -500 and +500",
    }),
  reason: z
    .string()
    .trim()
    .min(3, "Please add a short reason (at least 3 characters)")
    .max(240, "Reason is too long"),
});

export const eventSchema = z.object({
  category: z.enum(["college_hackathon", "national_hackathon", "club_event"]),
  title: z.string().trim().min(3, "Title is required").max(140),
  dateRange: z.string().trim().min(2, "Date is required").max(100),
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
      { message: "Link must start with http:// or https://" }
    ),
});

export const mentorEventNotesSchema = z.object({
  eventId: z.string().trim().min(1, "Event ID is required"),
  mentorNotes: z.string().trim().max(1200).optional().default(""),
  resourceLinks: z
    .array(
      z.object({
        label: z.string().trim().min(1, "Label is required").max(80),
        url: httpUrlSchema,
      })
    )
    .max(10)
    .optional()
    .default([]),
});

export const mentorReviewSchema = z.object({
  submissionId: z.string().trim().min(1, "Submission ID is required"),
  comment: z.string().trim().max(1000).optional().default(""),
  flaggedForAdmin: z.boolean().optional(),
});

export const starNominationSchema = z.object({
  targetUserEmail: z.string().trim().email("Enter a valid member email"),
  suggestedStars: z
    .number()
    .int("Stars must be a whole number")
    .min(1, "Suggest at least 1 star")
    .max(200, "Maximum 200 stars per nomination"),
  reason: z
    .string()
    .trim()
    .min(5, "Add a short reason (at least 5 characters)")
    .max(300),
});

export const resolveNominationSchema = z.object({
  nominationId: z.string().trim().min(1),
  action: z.enum(["approve", "reject"]),
  awardedStars: z.number().int().min(0).max(500).optional(),
});

export const doubtCreateSchema = z.object({
  question: z
    .string()
    .trim()
    .min(6, "Write a bit more so a mentor can help (at least 6 characters)")
    .max(600, "Keep your question under 600 characters"),
  category: z
    .enum([
      "general",
      "workshop_suggestion",
      "uncharted",
      "skunkworks",
      "beacon",
      "synapstars",
      "other",
    ])
    .optional()
    .default("general"),
});

export const doubtAnswerSchema = z.object({
  doubtId: z.string().trim().min(1),
  answer: z
    .string()
    .trim()
    .min(5, "Write a clear answer (at least 5 characters)")
    .max(2000),
  publishAsFaq: z.boolean().optional().default(false),
  faqCategory: z.string().trim().max(60).optional().default("General"),
});

export const faqSchema = z.object({
  question: z.string().trim().min(5, "Question is required").max(260),
  answer: z.string().trim().min(5, "Answer is required").max(2000),
  category: z.string().trim().max(60).optional().default("General"),
  keywords: z.array(z.string().trim().min(1).max(40)).max(15).optional().default([]),
});

export const roleUpdateSchema = z.object({
  userId: z.string().trim().min(1, "User ID is required"),
  role: z.enum(["student", "mentor", "admin"]),
});

export const teamMemberSchema = z.object({
  name: z.string().trim().min(1, "Member name is required").max(100),
  badges: z.array(z.string().trim().min(1).max(40)).max(5).optional(),
});

export const rosterUpdateSchema = z.object({
  coreTeam: z.array(teamMemberSchema).min(1).max(60),
  buildboxTeam: z.array(teamMemberSchema).min(1).max(60),
});

export const chatRequestSchema = z.object({
  message: z.string().trim().min(1).max(500),
});
