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
  Program,
  TriageProgram,
  Report,
  Message,
  Note,
  Activity,
  ReportState,
  ReportSeverity,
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

  // ---- Reports ----

  async listReports(params: {
    orgId: string;
    state?: ReportState;
    severity?: ReportSeverity;
    page?: number;
    perPage?: number;
  }): Promise<PaginatedResponse<Report>> {
    const { orgId, state, severity, page = 1, perPage = 50 } = params;
    const res = await this.http.get<PaginatedResponse<Report>>('/reports', {
      params: {
        organization: orgId,
        view: 'org',
        ...(state ? { state } : {}),
        ...(severity ? { severity } : {}),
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

  async addInternalNote(reportId: string, content: string): Promise<Note> {
    const res = await this.http.post<SingleResponse<Note>>(
      `/reports/${reportId}/notes`,
      { content }
    );
    return res.data.data;
  }
}

export const issueHuntClient = new IssueHuntClient();
