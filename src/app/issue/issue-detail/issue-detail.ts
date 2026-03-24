import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { timeout } from 'rxjs';
import { IssueService } from '../../core/services/issue';
import { ProjectService } from '../../core/services/project';
import { UserService } from '../../core/services/user';
import { Issue } from '../../models/issue';
import { Project } from '../../models/project';
import { User } from '../../models/user';
import { Sidebar, NavItem } from '../../shared/components/sidebar/sidebar';
import { Header } from '../../shared/components/header/header';
import { Breadcrumb, Crumb } from '../../shared/components/breadcrumb/breadcrumb';
import { IssuePriority } from '../../enums/issue-priority.enum';
import { IssueStatus } from '../../enums/issue-status.enum';
import { APP_CONSTANTS } from '../../constants/app.constants';

@Component({
  selector: 'app-issue-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, Sidebar, Header, Breadcrumb],
  templateUrl: './issue-detail.html',
  styleUrl: './issue-detail.css',
})
export class IssueDetail implements OnInit {
  issue?: Issue;
  project?: Project;
  assignee?: User;
  reporter?: User;
  loggedInUser?: User;
  loading = true;
  error = '';
  userRole = '';
  selectedStatus = '';
  savingStatus = false;
  successMessage = '';

  readonly statuses = APP_CONSTANTS.STATUSES as string[];

  get isOwner():    boolean { return this.userRole === 'PROJECT_OWNER'; }
  get isAssignee(): boolean { return this.userRole === 'ASSIGNEE'; }
  get statusChanged(): boolean { return this.selectedStatus !== this.issue?.status; }

  get navItems(): NavItem[] {
    if (this.isAssignee) return [{ label: 'My Dashboard', route: '/assignee-dashboard', active: false }];
    return [
      { label: 'Project Dashboard', route: '/owner-dashboard' },
      { label: 'Create Project',    route: '/create-project' },
      { label: 'Create Issue',      route: '/create-issue' }
    ];
  }

  get breadcrumbs(): Crumb[] {
    return [
      { label: 'Dashboard', route: this.isAssignee ? '/assignee-dashboard' : '/owner-dashboard' },
      { label: 'Issue Detail' }
    ];
  }

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private issueService: IssueService,
    private projectService: ProjectService,
    private userService: UserService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    // TO Load sidebar user from localStorage immediately
    let loggedInId = 0;
    try {
      const u = localStorage.getItem('user');
      if (u) {
        const parsed = JSON.parse(u);
        if (parsed?.userId) {
          loggedInId = Number(parsed.userId);
          this.userRole = parsed.role || '';
          this.loggedInUser = {
            userId: loggedInId,
            name:   parsed.name  || '',
            email:  parsed.email || '',
            role:   parsed.role  || ''
          };
        }
      }
    } catch { /* ignore */ }

    // Guard: if the id is not a valid number, bail out immediately
    if (!id || isNaN(id)) {
      this.error = 'Invalid issue ID.';
      this.loading = false;
      return;
    }

    this.issueService.getIssueById(id).pipe(timeout(20000)).subscribe({
      next: issue => {
        this.issue = issue;
        this.selectedStatus = issue.status;
        this.loading = false;
        this.cdr.detectChanges();
        this.projectService.getProjectById(issue.projectId).subscribe({
          next: p => this.project = p,
          error: () => {}
        });
        this.userService.getAllUsers().subscribe({
          next: users => {
            this.assignee = users.find(u => u.userId === issue.assigneeId);
            this.reporter = users.find(u => u.userId === issue.createdBy);
            const apiUser = users.find(u => u.userId === loggedInId);
            if (apiUser) {
              this.loggedInUser = { ...this.loggedInUser, ...apiUser };
            }
          },
          error: () => {}
        });
      },
      error: (err) => {
        this.error = err?.name === 'TimeoutError'
          ? 'Request timed out — please check the backend is running.'
          : 'Failed to load issue.';
        this.loading = false;
      }
    });
  }

  saveStatus(): void {
    if (!this.issue || !this.statusChanged || this.savingStatus) return;
    this.savingStatus = true;
    const payload: Partial<Issue> = { ...this.issue, status: this.selectedStatus };
    this.issueService.updateIssue(this.issue.issueId, payload).subscribe({
      next: () => {
        this.issue = { ...this.issue!, status: this.selectedStatus };
        this.savingStatus = false;
        this.successMessage = `Status updated to "${this.selectedStatus}" successfully!`;
        this.cdr.detectChanges();
        setTimeout(() => { this.successMessage = ''; this.cdr.detectChanges(); }, 3000);
      },
      error: err => {
        this.error = err?.error?.message || 'Failed to update status.';
        this.savingStatus = false;
        this.cdr.detectChanges();
      }
    });
  }

  editIssue(): void {
    this.router.navigate(['/edit-issue', this.issue?.issueId]);
  }

  goBack(): void {
    this.router.navigate([this.isAssignee ? '/assignee-dashboard' : '/owner-dashboard']);
  }

  logout(): void {
    localStorage.removeItem('user');
    window.location.href = '/';
  }

  priorityClass(priority: string): string {
    const map: Record<string, string> = {
      [IssuePriority.LOW]:    'badge-low',
      [IssuePriority.MEDIUM]: 'badge-medium',
      [IssuePriority.HIGH]:   'badge-high'
    };
    return map[priority?.toUpperCase()] ?? 'badge-low';
  }

  statusClass(status: string): string {
    const map: Record<string, string> = {
      [IssueStatus.TO_DO]:       'status-todo',
      [IssueStatus.DEVELOPMENT]: 'status-dev',
      [IssueStatus.TESTING]:     'status-test',
      [IssueStatus.COMPLETED]:   'status-done'
    };
    return map[status?.toUpperCase()] ?? 'status-todo';
  }
}
