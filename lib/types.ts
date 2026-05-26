export type SupportedLanguage = "English" | "Korean" | "Japanese" | "Chinese";

export type ReportStatus = "draft" | "generating" | "completed" | "shared" | "deleted";

export type BookingRequestStatus =
  | "new"
  | "reviewed"
  | "contacted"
  | "scheduled"
  | "booked"
  | "visited"
  | "closed";

export type Clinic = {
  slug: string;
  name: string;
  area: string;
  languages: SupportedLanguage[];
  categories: string[];
  priceRange: string;
  contactChannel: string;
  notes: string;
};

export type BeautyReportPreferences = {
  style: string;
  budget: string;
  downtime: string;
  visitDate: string;
  area: string;
};

export type BeautyReport = {
  id: string;
  userName: string;
  language: SupportedLanguage;
  concerns: string[];
  preferences: BeautyReportPreferences;
  summary: string;
  discussionTopics: string[];
  staffSummary: string;
  status: ReportStatus;
};

export type MessageTemplate = {
  category: string;
  language: SupportedLanguage;
  text: string;
};
