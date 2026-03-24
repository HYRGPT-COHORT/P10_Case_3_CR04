import { IssuePriority } from '../enums/issue-priority.enum';
import { IssueStatus }   from '../enums/issue-status.enum';
import { IssueType }     from '../enums/issue-type.enum';
import { Role }          from '../enums/role.enum';

export const APP_CONSTANTS = {
  PRIORITIES: Object.values(IssuePriority) as IssuePriority[],
  STATUSES:   Object.values(IssueStatus)   as IssueStatus[],
  ISSUE_TYPES: Object.values(IssueType)    as IssueType[],
  ROLES:      Object.values(Role)          as Role[]
};
