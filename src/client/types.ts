export interface PaginatedResponse<T> {
  data: T[];
  page: number;
  perPage: number;
  total: number;
}

export interface SingleResponse<T> {
  data: T;
}

export interface User {
  id: string;
  uniqueName: string;
  displayName: string;
  bio: string;
  joinedOn: string;
  country: string | null;
  notificationEmail?: string;
  socials?: Array<{ type: string; url: string }>;
}

export interface Organization {
  id: string;
  name: string;
  bio: string;
  bountyApproved: boolean;
  icon: string;
  links?: Array<{ type: string; url: string }>;
}

export interface OrgStats {
  reportsCreations: number;
  reportsClosed: number;
  reportsRewarded: number;
  reportsMessages: number;
  rewardsAmount: string;
}

export interface OrgMembership {
  id: string;
  roles: Array<{ id: string; name: string }>;
  user: User;
  organization: Organization;
  joinedAt: string;
}

export interface ProgramContent {
  language: string;
  guidelines: string;
  description: string;
}

export interface ScopeItem {
  id: string;
  criticality: string;
  vrtId: string | null;
}

export interface ScopeGroup {
  id: string;
  type: string[];
  identifier: string;
  description: string;
  scopes: ScopeItem[];
}

export interface Reward {
  from: string;
  to: string;
  criticality: string;
  vrtId: string | null;
}

export interface Program {
  id: string;
  slug: string;
  name: string;
  type: 'bounty' | 'vdp';
  visibility: 'public' | 'private';
  activated: boolean;
  frozen: boolean;
  deleted: boolean;
  reportTemplate?: string;
  replySpeed?: number;
  firstActivated?: string;
  cvssVersion?: string;
  newReportsNb?: string;
  creditSystem?: unknown;
  managers?: string[];
  organization?: Organization;
  contents?: ProgramContent[];
  scopeGroups?: ScopeGroup[];
  rewards?: Reward[];
}

export interface TriageProgram {
  id: string;
  name: string;
  type: 'bounty' | 'vdp';
  visibility: 'public' | 'private';
  organization: {
    id: string;
    name: string;
    icon: string;
  };
}

export interface ReportScope {
  type: string[];
  identifier: string;
  description: string;
  criticality: string;
  vrtId: string | null;
}

export interface ReportMetadata {
  title: string;
  priority: number;
  number: string;
  state: string;
  sentAt: string;
  scope: ReportScope;
  isImport: boolean;
}

export interface ReportAssessment {
  type: string;
  severity: string;
}

export interface ReportSender {
  id: string;
  displayName: string;
  uniqueName: string;
}

export interface ReportProgram {
  id: string;
  name: string;
  slug: string;
  activated?: boolean;
  type?: string;
  replySpeed?: number;
  cvssVersion?: string;
  organization?: Organization;
  rewards?: Reward[];
}

export interface ReportMessages {
  count: number;
  latest: {
    id: string;
    content: string;
    sentAt: string;
  } | null;
}

export interface Report {
  id: string;
  seen: boolean;
  assessment: ReportAssessment;
  metadata: ReportMetadata;
  sender: ReportSender;
  program: ReportProgram;
  messages: ReportMessages;
  disclosed: boolean;
}

export interface Message {
  id: string;
  deleted: boolean;
  report: string;
  sender: {
    id: string;
    displayName: string;
  };
  affiliation: 'hunter' | 'organization';
  content: string;
  sentAt: string;
  files: unknown[];
}

export interface Note {
  id: string;
  content: string;
  createdAt: string;
  author: {
    id: string;
    displayName: string;
  };
}

export interface Activity {
  id: string;
  event: string;
  info: unknown;
  date: string;
  program?: {
    id: string;
    name: string;
    slug: string;
    organization?: Organization;
  };
  user?: {
    id: string;
    displayName: string;
    uniqueName: string;
  };
  report?: {
    id: string;
    title: string;
    scopeSeverity: string;
  };
}

export type ReportState =
  | 'new'
  | 'checked'
  | 'resolved'
  | 'not_applicable'
  | 'duplicate'
  | 'out_of_scope'
  | 'informational'
  | 'not_reproducible'
  | 'unresolved';

export type ReportSeverity =
  | 'informational'
  | 'low'
  | 'medium'
  | 'high'
  | 'critical';

export interface ProgramBalance {
  id: string;
  budget: number;
  budgetSpent: number;
  amount: number;
  program: string;
}

export interface Reward {
  amount: number;
}

export interface OrgInvite {
  id: string;
  email: string;
  roles: Array<{ id: string; name: string }>;
  createdAt: string;
  expiresAt?: string;
}

export interface OrgRole {
  id: string;
  name: string;
  description?: string;
}

export interface Disclosure {
  id: string;
  report: string;
  status: string;
  requestedAt?: string;
  approvedAt?: string;
  disclosedAt?: string;
  requestedBy?: { id: string; displayName: string };
}

export interface DisclosureRequest {
  id: string;
  report: string;
  status: string;
  requestedAt: string;
  requestedBy?: { id: string; displayName: string };
}

export interface ProgramDisclosure {
  id: string;
  report: {
    id: string;
    title: string;
    number: string;
  };
  status: string;
  disclosedAt?: string;
}

export interface ProgramActivity {
  id: string;
  event: string;
  info: unknown;
  date: string;
  user?: { id: string; displayName: string; uniqueName: string };
  report?: { id: string; title: string };
}

export interface HallOfFameEntry {
  rank: number;
  user: {
    id: string;
    displayName: string;
    uniqueName: string;
  };
  reportsCount: number;
  rewardsAmount?: string;
}

export type TriageAction =
  | 'triage'
  | 'appraise'
  | 'certify'
  | 'reevaluate'
  | 'remediate'
  | 'suspend'
  | 'review.informative'
  | 'review.resolved';

export interface TriageReport {
  id: string;
  seen: boolean;
  assessment: ReportAssessment;
  metadata: ReportMetadata;
  sender: ReportSender;
  program: ReportProgram;
  messages: ReportMessages;
  disclosed: boolean;
  lastActionAt?: string;
  lastMessageAt?: string;
}

export interface TriageStats {
  [key: string]: unknown;
}

export interface TriageSummary {
  [key: string]: unknown;
}
