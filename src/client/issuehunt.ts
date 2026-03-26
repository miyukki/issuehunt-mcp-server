import axios, { AxiosInstance, AxiosError } from 'axios';
import { config } from '../config.js';
import { mapHttpError } from '../utils/errors.js';
import type {
  PaginatedResponse,
  SingleResponse,
  User,
  Organization,
  OrgStats,
  OrgMembership,
  OrgInvite,
  OrgRole,
  Program,
  ProgramBalance,
  TriageProgram,
  ProgramActivity,
  ProgramDisclosure,
  HallOfFameEntry,
  Report,
  Reward,
  Disclosure,
  DisclosureRequest,
  Message,
  Note,
  Activity,
  ReportState,
  ReportSeverity,
  TriageReport,
  TriageAction,
  TriageStats,
  TriageSummary,
} from './types.js';

export class IssueHuntClient {
  private readonly http: AxiosInstance;

  constructor() {
    this.http = axios.create({
      baseURL: config.apiBaseUrl,
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.apiToken}`,
      },
      timeout: 30000,
    });

    this.http.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        throw mapHttpError(error);
      }
    );
  }

  // ---- User ----

  async getAuthenticatedUser(): Promise<User> {
    const res = await this.http.get<SingleResponse<User>>('/users/authenticated');
    return res.data.data;
  }

  // ---- Organizations ----

  async listOrganizations(isMember = true): Promise<PaginatedResponse<Organization>> {
    const res = await this.http.get<PaginatedResponse<Organization>>('/organizations', {
      params: { isMember: isMember ? 'true' : undefined },
    });
    return res.data;
  }

  async getOrganization(orgId: string): Promise<Organization> {
    const res = await this.http.get<SingleResponse<Organization>>(
      `/organizations/${orgId}`,
      { params: { strict: 'true' } }
    );
    return res.data.data;
  }

  async getOrgStats(orgId: string): Promise<OrgStats> {
    const res = await this.http.get<SingleResponse<OrgStats>>(
      `/organizations/${orgId}/stats`
    );
    return res.data.data;
  }

  async getMyMembership(orgId: string): Promise<OrgMembership> {
    const res = await this.http.get<SingleResponse<OrgMembership>>(
      `/organizations/${orgId}/members/authenticated`
    );
    return res.data.data;
  }

  async listMembers(orgId: string, perPage = 400): Promise<PaginatedResponse<OrgMembership>> {
    const res = await this.http.get<PaginatedResponse<OrgMembership>>(
      `/organizations/${orgId}/members`,
      { params: { perPage } }
    );
    return res.data;
  }

  async listOrgActivities(orgId: string, perPage = 300): Promise<PaginatedResponse<Activity>> {
    const res = await this.http.get<PaginatedResponse<Activity>>(
      `/organizations/${orgId}/activities`,
      { params: { perPage } }
    );
    return res.data;
  }

  async listOrgInvites(orgId: string, perPage = 100): Promise<PaginatedResponse<OrgInvite>> {
    const res = await this.http.get<PaginatedResponse<OrgInvite>>(
      `/organizations/${orgId}/invites`,
      { params: { perPage } }
    );
    return res.data;
  }

  async listOrgRoles(orgId: string, perPage = 200): Promise<PaginatedResponse<OrgRole>> {
    const res = await this.http.get<PaginatedResponse<OrgRole>>(
      `/organizations/${orgId}/roles`,
      { params: { perPage } }
    );
    return res.data;
  }

  // ---- Programs ----

  async listPrograms(orgId: string): Promise<PaginatedResponse<Program>> {
    const res = await this.http.get<PaginatedResponse<Program>>('/programs', {
      params: { organization: orgId },
    });
    return res.data;
  }

  async listTriagePrograms(orgId?: string): Promise<PaginatedResponse<TriageProgram>> {
    const res = await this.http.get<PaginatedResponse<TriageProgram>>('/triage/programs', {
      params: orgId ? { organization: orgId } : {},
    });
    return res.data;
  }

  async listProgramActivities(programId: string, perPage = 100): Promise<PaginatedResponse<ProgramActivity>> {
    const res = await this.http.get<PaginatedResponse<ProgramActivity>>(
      `/programs/${programId}/activities`,
      { params: { perPage } }
    );
    return res.data;
  }

  async getProgramHof(programId: string): Promise<PaginatedResponse<HallOfFameEntry>> {
    const res = await this.http.get<PaginatedResponse<HallOfFameEntry>>(
      `/programs/${programId}/hof`
    );
    return res.data;
  }

  async getProgramBalance(programId: string): Promise<ProgramBalance> {
    const res = await this.http.get<SingleResponse<ProgramBalance>>(
      `/programs/${programId}/balance`
    );
    return res.data.data;
  }

  async listProgramDisclosures(programId: string, page = 1, perPage = 20): Promise<PaginatedResponse<ProgramDisclosure>> {
    const res = await this.http.get<PaginatedResponse<ProgramDisclosure>>(
      `/programs/${programId}/disclosures`,
      { params: { page, perPage } }
    );
    return res.data;
  }

  async listTriageReports(programId: string, params: {
    action?: TriageAction;
    orderBy?: 'lastActionAt' | 'lastMessageAt';
    order?: 'asc' | 'desc';
    lastActionBefore?: string;
    page?: number;
    perPage?: number;
  } = {}): Promise<PaginatedResponse<TriageReport>> {
    const { action, orderBy, order, lastActionBefore, page = 1, perPage = 100 } = params;
    const res = await this.http.get<PaginatedResponse<TriageReport>>(
      `/triage/${programId}/reports`,
      {
        params: {
          page,
          perPage,
          ...(action ? { action } : {}),
          ...(orderBy ? { orderBy } : {}),
          ...(order ? { order } : {}),
          ...(lastActionBefore ? { lastActionBefore } : {}),
        },
      }
    );
    return res.data;
  }

  async getTriageStats(programId: string, rangeStart: string, rangeEnd: string): Promise<TriageStats> {
    const res = await this.http.get<SingleResponse<TriageStats>>(
      `/triage/${programId}/stats`,
      { params: { range: [rangeStart, rangeEnd] } }
    );
    return res.data.data;
  }

  async getTriageSummary(programId: string): Promise<TriageSummary> {
    const res = await this.http.get<SingleResponse<TriageSummary>>(
      `/triage/${programId}/summary`
    );
    return res.data.data;
  }

  // ---- Reports ----

  async listReports(params: {
    orgId: string;
    programId?: string;
    state?: ReportState;
    criticality?: ReportSeverity;
    search?: string;
    sort?: string;
    after?: string;
    before?: string;
    page?: number;
    perPage?: number;
  }): Promise<PaginatedResponse<Report>> {
    const { orgId, programId, state, criticality, search, sort, after, before, page = 1, perPage = 50 } = params;
    const res = await this.http.get<PaginatedResponse<Report>>('/reports', {
      params: {
        organization: orgId,
        view: 'org',
        ...(programId ? { program: programId } : {}),
        ...(state ? { state } : {}),
        ...(criticality ? { criticality } : {}),
        ...(search ? { s: search } : {}),
        ...(sort ? { sort } : {}),
        ...(after ? { after } : {}),
        ...(before ? { before } : {}),
        page,
        perPage,
      },
    });
    return res.data;
  }

  async getReport(reportId: string): Promise<Report> {
    const res = await this.http.get<SingleResponse<Report>>(
      `/reports/${reportId}`,
      { params: { view: 'org' } }
    );
    return res.data.data;
  }

  async getReportActivities(reportId: string): Promise<PaginatedResponse<Activity>> {
    const res = await this.http.get<PaginatedResponse<Activity>>(
      `/reports/${reportId}/activities`
    );
    return res.data;
  }

  async getReportNotes(reportId: string, perPage = 400): Promise<PaginatedResponse<Note>> {
    const res = await this.http.get<PaginatedResponse<Note>>(
      `/reports/${reportId}/notes`,
      { params: { perPage } }
    );
    return res.data;
  }

  async getReportDisclosure(reportId: string): Promise<Disclosure | null> {
    try {
      const res = await this.http.get<SingleResponse<Disclosure>>(
        `/reports/${reportId}/disclosure`
      );
      return res.data.data;
    } catch {
      return null;
    }
  }

  async getReportDisclosureRequest(reportId: string): Promise<DisclosureRequest | null> {
    try {
      const res = await this.http.get<SingleResponse<DisclosureRequest>>(
        `/reports/${reportId}/disclosure-request`
      );
      return res.data.data;
    } catch {
      return null;
    }
  }

  // ---- Messages ----

  async getReportMessages(reportId: string, perPage = 300): Promise<PaginatedResponse<Message>> {
    const res = await this.http.get<PaginatedResponse<Message>>('/messages', {
      params: { report: reportId, perPage },
    });
    return res.data;
  }

  // ---- Write Operations ----

  async updateReportState(reportId: string, state: ReportState): Promise<Report> {
    const res = await this.http.patch<SingleResponse<Report>>(
      `/reports/${reportId}`,
      { state }
    );
    return res.data.data;
  }

  async updateReportSeverity(reportId: string, severity: ReportSeverity): Promise<Report> {
    const res = await this.http.patch<SingleResponse<Report>>(
      `/reports/${reportId}`,
      { assessment: { severity } }
    );
    return res.data.data;
  }

  async postMessage(reportId: string, content: string): Promise<Message> {
    const res = await this.http.post<SingleResponse<Message>>('/messages', {
      from: 'org',
      report: reportId,
      content,
    });
    return res.data.data;
  }

  async awardReward(reportId: string, amount: number, description: string): Promise<Reward> {
    const res = await this.http.post<SingleResponse<Reward>>(
      `/reports/${reportId}/rewards`,
      { amount, description }
    );
    return res.data.data;
  }

  async editMessage(messageId: string, content: string): Promise<Message> {
    const res = await this.http.put<SingleResponse<Message>>(
      `/messages/${messageId}`,
      { content }
    );
    return res.data.data;
  }

  async addInternalNote(reportId: string, content: string): Promise<Note> {
    const res = await this.http.post<SingleResponse<Note>>(
      `/reports/${reportId}/notes`,
      { content }
    );
    return res.data.data;
  }
}

export const issueHuntClient = new IssueHuntClient();
