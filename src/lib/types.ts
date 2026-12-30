export type UserRole = "student" | "mentor" | "admin" | "owner";
export type SynapStarLevel = "Explorer" | "Builder" | "Innovator" | "Luminary";

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  role: UserRole;
  synapStars: number;
  level?: SynapStarLevel;
  isPrimaryOwner?: boolean;
  createdAt?: string | number | { seconds?: number; _seconds?: number } | null;
  updatedAt?: string | number | { seconds?: number; _seconds?: number } | null;
  lastLoginAt?: string | number | { seconds?: number; _seconds?: number } | null;
  submissionCount?: number;
}

export type SubmissionType = "uncharted" | "skunkworks";
export type SubmissionStatus = "pending" | "approved" | "needs_revision";

export type ResearchStatusOption =
  | "Idea / Proposal"
  | "In Progress"
  | "Completed"
  | "Published / Under Review";

export interface UnchartedPayload {
  title: string;
  author: string;
  coAuthors?: string;
  date: string;
  researchStatus: ResearchStatusOption;
  summary: string;
  link: string;
}

export interface SkunkworksPayload {
  ideaPitch: string;
  problemStatement: string;
  howItWorks: string;
  tinkercadUrl?: string;
  roughHardware: string;
  requiredFund?: string;
}

export interface MentorComment {
  id: string;
  authorEmail: string;
  authorName: string;
  authorRole: "mentor" | "admin";
  text: string;
  createdAt: string;
}

export interface SubmissionDoc<TPayload = UnchartedPayload | SkunkworksPayload> {
  id: string;
  type: SubmissionType;
  status: SubmissionStatus;
  starsAwarded: number;
  published: boolean;
  userId: string;
  userEmail: string;
  userName: string;
  payload: TPayload;
  feedback?: string;
  mentorComments?: MentorComment[];
  flaggedForAdmin?: boolean;
  reviewedBy?: string;
  createdAt?: string | number | { seconds?: number; _seconds?: number } | null;
  reviewedAt?: string | number | { seconds?: number; _seconds?: number } | null;
}

export interface StarTransaction {
  id: string;
  userId: string;
  submissionId: string | null;
  delta: number;
  reason: string;
  awardedBy: string;
  createdAt?: string | number | { seconds?: number; _seconds?: number } | null;
}

export interface StarNomination {
  id: string;
  targetUserId: string;
  targetUserEmail: string;
  targetUserName: string;
  suggestedStars: number;
  reason: string;
  nominatedByEmail: string;
  nominatedByName: string;
  status: "pending" | "approved" | "rejected";
  resolvedBy?: string | null;
  createdAt?: string | number | { seconds?: number; _seconds?: number } | null;
  resolvedAt?: string | number | { seconds?: number; _seconds?: number } | null;
}

export type DoubtCategory =
  | "general"
  | "workshop_suggestion"
  | "uncharted"
  | "skunkworks"
  | "beacon"
  | "synapstars"
  | "other";

export interface DoubtDoc {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  question: string;
  category?: DoubtCategory;
  status: "pending" | "in_progress" | "answered";
  answer?: string;
  answeredBy?: string | null;
  answeredByName?: string | null;
  publishedFaqId?: string | null;
  createdAt?: string | number | { seconds?: number; _seconds?: number } | null;
  answeredAt?: string | number | { seconds?: number; _seconds?: number } | null;
  updatedAt?: string | number | { seconds?: number; _seconds?: number } | null;
}

export interface FaqDoc {
  id: string;
  question: string;
  answer: string;
  keywords?: string[];
  category?: string;
  createdBy?: string;
  createdAt?: string | number | { seconds?: number; _seconds?: number } | null;
}

export type EventCategory =
  | "college_hackathon"
  | "national_hackathon"
  | "club_event";

export interface EventResourceLink {
  label: string;
  url: string;
}

export interface ClubEvent {
  id: string;
  category: EventCategory;
  title: string;
  dateRange: string;
  locationMode: string;
  description: string;
  url?: string;
  mentorNotes?: string;
  resourceLinks?: EventResourceLink[];
  createdBy?: string;
  createdAt?: string | number | { seconds?: number; _seconds?: number } | null;
  updatedAt?: string | number | { seconds?: number; _seconds?: number } | null;
}

export interface TeamMember {
  name: string;
  badges?: string[];
}

export interface RosterDoc {
  coreTeam: TeamMember[];
  buildboxTeam: TeamMember[];
  updatedBy?: string;
  updatedAt?: string | number | { seconds?: number; _seconds?: number } | null;
}
