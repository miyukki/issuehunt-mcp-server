import type {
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
} from '../client/types.js';

export function formatUser(user: User): string {
  const lines: string[] = [
    `# User: ${user.displayName}`,
    `- **ID:** ${user.id}`,
    `- **Username:** ${user.uniqueName}`,
    `- **Joined:** ${new Date(user.joinedOn).toLocaleDateString()}`,
  ];
  if (user.bio) lines.push(`- **Bio:** ${user.bio}`);
  if (user.country) lines.push(`- **Country:** ${user.country}`);
  if (user.notificationEmail) lines.push(`- **Email:** ${user.notificationEmail}`);
  return lines.join('\n');
}

export function formatOrganization(org: Organization, stats?: OrgStats): string {
  const lines: string[] = [
    `# Organization: ${org.name}`,
    `- **ID:** ${org.id}`,
    `- **Bounty Approved:** ${org.bountyApproved ? 'Yes' : 'No'}`,
  ];
  if (org.bio) lines.push(`- **Bio:** ${org.bio}`);

  if (stats) {
    lines.push('');
    lines.push('## Statistics');
    lines.push(`- **Reports Created:** ${stats.reportsCreations}`);
    lines.push(`- **Reports Closed:** ${stats.reportsClosed}`);
    lines.push(`- **Reports Rewarded:** ${stats.reportsRewarded}`);
    lines.push(`- **Total Messages:** ${stats.reportsMessages}`);
    lines.push(`- **Total Rewards:** ¥${Number(stats.rewardsAmount).toLocaleString()}`);
  }

  return lines.join('\n');
}

export function formatOrgStats(orgId: string, stats: OrgStats): string {
  return [
    `# Organization Stats`,
    `- **Org ID:** ${orgId}`,
    `- **Reports Created:** ${stats.reportsCreations}`,
    `- **Reports Closed:** ${stats.reportsClosed}`,
    `- **Reports Rewarded:** ${stats.reportsRewarded}`,
    `- **Total Messages:** ${stats.reportsMessages}`,
    `- **Total Rewards:** ¥${Number(stats.rewardsAmount).toLocaleString()}`,
  ].join('\n');
}

export function formatMembership(membership: OrgMembership): string {
  const roles = membership.roles.map((r) => r.name).join(', ');
  return [
    `# Membership`,
    `- **Member ID:** ${membership.id}`,
    `- **User:** ${membership.user.displayName} (${membership.user.uniqueName})`,
    `- **Organization:** ${membership.organization.name}`,
    `- **Roles:** ${roles}`,
    `- **Joined:** ${new Date(membership.joinedAt).toLocaleDateString()}`,
    membership.user.notificationEmail
      ? `- **Email:** ${membership.user.notificationEmail}`
      : '',
  ]
    .filter(Boolean)
    .join('\n');
}

export function formatMemberList(members: OrgMembership[]): string {
  if (members.length === 0) return 'No members found.';
  const lines = [`# Members (${members.length})`, ''];
  for (const m of members) {
    const roles = m.roles.map((r) => r.name).join(', ');
    lines.push(
      `- **${m.user.displayName}** (\`${m.user.uniqueName}\`) — ${roles} — joined ${new Date(m.joinedAt).toLocaleDateString()}`
    );
  }
  return lines.join('\n');
}

export function formatProgram(program: Program): string {
  const lines: string[] = [
    `# Program: ${program.name}`,
    `- **ID:** ${program.id}`,
    `- **Type:** ${program.type.toUpperCase()}`,
    `- **Visibility:** ${program.visibility}`,
    `- **Status:** ${program.activated ? (program.frozen ? 'Frozen' : 'Active') : 'Inactive'}`,
  ];

  if (program.newReportsNb !== undefined) {
    lines.push(`- **New Reports:** ${program.newReportsNb}`);
  }
  if (program.replySpeed) {
    const hours = Math.round(program.replySpeed / 3600);
    lines.push(`- **Reply Speed SLA:** ${hours} hours`);
  }
  if (program.cvssVersion) {
    lines.push(`- **CVSS Version:** ${program.cvssVersion}`);
  }

  if (program.rewards && program.rewards.length > 0) {
    lines.push('');
    lines.push('## Reward Ranges');
    for (const r of program.rewards) {
      const from = Number(r.from).toLocaleString();
      const to = Number(r.to).toLocaleString();
      lines.push(`- **${r.criticality}:** ¥${from} – ¥${to}`);
    }
  }

  if (program.scopeGroups && program.scopeGroups.length > 0) {
    lines.push('');
    lines.push('## Scope');
    for (const sg of program.scopeGroups) {
      const types = sg.type.join(', ');
      lines.push(`### ${sg.identifier}`);
      lines.push(`- **Types:** ${types}`);
      if (sg.description) lines.push(`- **Description:** ${sg.description}`);
      if (sg.scopes.length > 0) {
        const scopeList = sg.scopes
          .map((s) => `  - criticality: ${s.criticality}${s.vrtId ? `, vrtId: ${s.vrtId}` : ''}`)
          .join('\n');
        lines.push(`- **Scopes:**\n${scopeList}`);
      }
    }
  }

  if (program.contents && program.contents.length > 0) {
    for (const content of program.contents) {
      if (content.description) {
        lines.push('');
        lines.push(`## Description (${content.language})`);
        lines.push(content.description);
      }
      if (content.guidelines) {
        lines.push('');
        lines.push(`## Guidelines (${content.language})`);
        lines.push(content.guidelines);
      }
    }
  }

  return lines.join('\n');
}

export function formatProgramList(programs: Array<Program | TriageProgram>): string {
  if (programs.length === 0) return 'No programs found.';
  const lines = [`# Programs (${programs.length})`, ''];
  for (const p of programs) {
    const status = 'activated' in p ? (p.activated ? (p.frozen ? ' [FROZEN]' : ' [ACTIVE]') : ' [INACTIVE]') : '';
    lines.push(`- **${p.name}**${status} — ${p.type.toUpperCase()} — ${p.visibility} — ID: \`${p.id}\``);
  }
  return lines.join('\n');
}

export function formatReport(report: Report): string {
  const meta = report.metadata;
  const lines: string[] = [
    `# Report #${meta.number}: ${meta.title}`,
    `- **ID:** ${report.id}`,
    `- **State:** ${meta.state}`,
    `- **Severity:** ${report.assessment.severity}`,
    `- **Program:** ${report.program.name}`,
    `- **Submitted By:** ${report.sender.displayName} (@${report.sender.uniqueName})`,
    `- **Submitted At:** ${new Date(meta.sentAt).toLocaleString()}`,
    `- **Seen:** ${report.seen ? 'Yes' : 'No'}`,
    `- **Disclosed:** ${report.disclosed ? 'Yes' : 'No'}`,
  ];

  if (meta.scope) {
    lines.push('');
    lines.push('## Scope');
    lines.push(`- **Identifier:** ${meta.scope.identifier}`);
    lines.push(`- **Types:** ${meta.scope.type.join(', ')}`);
    lines.push(`- **Criticality:** ${meta.scope.criticality}`);
    if (meta.scope.vrtId) lines.push(`- **VRT ID:** ${meta.scope.vrtId}`);
    if (meta.scope.description) lines.push(`- **Description:** ${meta.scope.description}`);
  }

  if (report.messages.count !== undefined) {
    lines.push('');
    lines.push(`## Messages (${report.messages.count} total)`);
    if (report.messages.latest) {
      lines.push('### Initial Report');
      lines.push(report.messages.latest.content);
    }
  }

  return lines.join('\n');
}

export function formatReportList(reports: Report[]): string {
  if (reports.length === 0) return 'No reports found.';
  const lines = [`# Reports (${reports.length})`, ''];
  for (const r of reports) {
    const seenMark = r.seen ? '' : ' [UNSEEN]';
    lines.push(
      `- **#${r.metadata.number}** — ${r.metadata.title}${seenMark}`
    );
    lines.push(
      `  State: \`${r.metadata.state}\` | Severity: \`${r.assessment.severity}\` | By: ${r.sender.displayName}`
    );
    lines.push(`  ID: \`${r.id}\` | Sent: ${new Date(r.metadata.sentAt).toLocaleString()}`);
    lines.push('');
  }
  return lines.join('\n').trimEnd();
}

export function formatMessages(messages: Message[]): string {
  if (messages.length === 0) return 'No messages found.';
  const lines = [`# Messages (${messages.length})`, ''];
  for (const m of messages) {
    if (m.deleted) {
      lines.push(`---\n*[Deleted message]*`);
      continue;
    }
    const ts = new Date(m.sentAt).toLocaleString();
    const affTag = m.affiliation === 'organization' ? '[ORG]' : '[HUNTER]';
    lines.push(`---\n**${m.sender.displayName}** ${affTag} — ${ts}\n`);
    lines.push(m.content);
    lines.push('');
  }
  return lines.join('\n');
}

export function formatNotes(notes: Note[]): string {
  if (notes.length === 0) return 'No internal notes found.';
  const lines = [`# Internal Notes (${notes.length})`, ''];
  for (const n of notes) {
    const ts = new Date(n.createdAt).toLocaleString();
    lines.push(`---\n**${n.author?.displayName || 'Unknown'}** — ${ts}\n`);
    lines.push(n.content);
    lines.push('');
  }
  return lines.join('\n');
}

export function formatActivities(activities: Activity[]): string {
  if (activities.length === 0) return 'No activities found.';
  const lines = [`# Activities (${activities.length})`, ''];
  for (const a of activities) {
    const ts = new Date(a.date).toLocaleString();
    const user = a.user ? `${a.user.displayName}` : 'System';
    const report = a.report ? ` on report "${a.report.title}" (${a.report.scopeSeverity})` : '';
    lines.push(`- **${a.event}** by ${user}${report} — ${ts}`);
  }
  return lines.join('\n');
}
