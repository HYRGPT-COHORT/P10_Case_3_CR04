export interface Issue {
  issueId: number;
  summary: string;
  description: string;
  priority: string;
  status: string;
  type: string;
  projectId: number;
  assigneeId: number;
  createdBy: number;
  createdOn: string;
  lastUpdated: string;
  tags: string;
  storypoint: number;
  sprint: number;
}
