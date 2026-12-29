export type UserRole = "student" | "admin";

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  role: UserRole;
  synapStars: number;
  createdAt?: string | number | { seconds?: number; _seconds?: number } | null;
  updatedAt?: string | number | { seconds?: number; _seconds?: number } | null;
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

export type EventCategory =
  | "college_hackathon"
  | "national_hackathon"
  | "club_event";

export interface ClubEvent {
  id: string;
  category: EventCategory;
  title: string;
  dateRange: string;
  locationMode: string;
  description: string;
  url?: string;
  createdBy?: string;
  createdAt?: string | number | { seconds?: number; _seconds?: number } | null;
  updatedAt?: string | number | { seconds?: number; _seconds?: number } | null;
}

export interface TeamMember {
  name: string;
  badges?: string[];
}
