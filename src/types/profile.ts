export interface SearchProfile {
  id: number;
  name: string;
  requiredSkills?: string | null;
  optionalSkills?: string | null;
  minExperienceYears?: number | null;
  maxExperienceYears?: number | null;
  locations?: string | null;
  jobTitles?: string | null;
  platforms?: string | null; // e.g. LINKEDIN, NAUKRI
  searchIntervalMinutes?: number | null;
  maxJobsPerExecution?: number | null;
  active?: boolean;
  lastRunAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CandidateProfile {
  id: number;
  fullName: string;
  email: string;
  phone?: string | null;
  title?: string | null;
  summary?: string | null;
  skills?: string | null;
  totalExperienceYears?: number | null;
  location?: string | null;
  linkedinUrl?: string | null;
  githubUrl?: string | null;
  portfolioUrl?: string | null;
}
