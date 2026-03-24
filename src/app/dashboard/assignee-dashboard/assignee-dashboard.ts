import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { IssueService } from '../../core/services/issue';
import { UserService } from '../../core/services/user';
import { ProjectService } from '../../core/services/project';
import { Issue } from '../../models/issue';
import { User } from '../../models/user';
import { Project } from '../../models/project';
import { timeout, catchError, of } from 'rxjs';
import { Sidebar, NavItem } from '../../shared/components/sidebar/sidebar';
import { IssueStatus } from '../../enums/issue-status.enum';
import { APP_CONSTANTS } from '../../constants/app.constants';

@Component({
  selector: 'app-assignee-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, Sidebar],
  templateUrl: './assignee-dashboard.html',
  styleUrl: './assignee-dashboard.css',
})
export class AssigneeDashboard implements OnInit {

  allIssues: Issue[] = [];
  users: User[] = [];
  projects: Project[] = [];           // all projects assignee belongs to
  selectedProjectId = '';             // bound to dropdown
  loggedInUser?: User;
  loading = true;
  error = '';
  assigneeId = 0;

  searchTerm = '';
  selectedPriority = '';

  readonly priorities = APP_CONSTANTS.PRIORITIES as string[];

  todo:        Issue[] = [];
  development: Issue[] = [];
  testing:     Issue[] = [];
  completed:   Issue[] = [];

  navItems: NavItem[] = [
    { label: 'My Dashboard', route: '/assignee-dashboard', active: true }
  ];

  constructor(
    private issueService: IssueService,
    private userService: UserService,
    private projectService: ProjectService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    try {
      const u = localStorage.getItem('user');
      if (u) {
        const parsed = JSON.parse(u);
        if (parsed?.userId) {
          this.assigneeId = Number(parsed.userId);
          this.loggedInUser = {
            userId: this.assigneeId,
            name:   parsed.name  || '',
            email:  parsed.email || '',
            role:   parsed.role  || ''
          };
        }
      }
    } catch { /* ignore */ }

    let pending = 3;
    const done = () => {
      if (--pending === 0) {
        this.loading = false;
        this.applyFilters();
        this.cdr.detectChanges();
      }
    };

    this.issueService.getAllIssues().pipe(
      timeout(10000), catchError(() => of([] as Issue[]))
    ).subscribe(issues => {
      const all = Array.isArray(issues) ? issues : [];
      this.allIssues = all
        .map((i: any) => ({ ...i, issueId: i.issueId ?? i.id }))
        .filter((i: any) => Number(i.assigneeId) === this.assigneeId);
      done();
    });

    this.userService.getAllUsers().pipe(
      timeout(10000), catchError(() => of([] as User[]))
    ).subscribe(users => {
      this.users = Array.isArray(users) ? users : [];
      const apiUser = this.users.find(u => u.userId === this.assigneeId);
      if (apiUser) this.loggedInUser = { ...this.loggedInUser, ...apiUser };
      done();
    });

    // load only projects the assignee has issues in
    this.projectService.getAllProjects().pipe(
      timeout(10000), catchError(() => of([] as Project[]))
    ).subscribe(projects => {
      this.projects = Array.isArray(projects) ? projects : [];
      done();
    });
  }

  //Projects that have at least one issue assigned to this user
  get assigneeProjects(): Project[] {
    const projectIds = new Set<number>(
      this.allIssues
        .map(i => i.projectId)
        .filter((id): id is number => id !== null && id !== undefined)
    );
    return this.projects.filter(p => p.projectId !== undefined && projectIds.has(p.projectId));
  }

  onProjectChange(): void { this.applyFilters(); this.cdr.detectChanges(); }

  applyFilters(): void {
    let filtered = [...this.allIssues];

    // filter by selected project
    if (this.selectedProjectId) {
      filtered = filtered.filter(i => String(i.projectId) === String(this.selectedProjectId));
    }

    const q = this.searchTerm.trim();
    if (q) {
      let re: RegExp;
      try { re = new RegExp(q, 'i'); } catch { re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'); }
      filtered = filtered.filter(i => re.test(i.summary) || re.test(i.description || ''));
    }

    if (this.selectedPriority) {
      filtered = filtered.filter(i => i.priority?.toUpperCase() === this.selectedPriority);
    }

    const mapStatus = (s?: string): string => {
      const u = (s || '').toUpperCase().replace(/[\s\-]/g, '_');
      if (['TODO', 'TO_DO', 'OPEN', 'NEW', 'BACKLOG'].includes(u))             return IssueStatus.TO_DO;
      if (['IN_PROGRESS', 'INPROGRESS', 'DEVELOPMENT', 'DEV'].includes(u))     return IssueStatus.DEVELOPMENT;
      if (['TESTING', 'TEST', 'QA', 'IN_TESTING', 'IN_REVIEW'].includes(u))    return IssueStatus.TESTING;
      if (['DONE', 'COMPLETED', 'CLOSED', 'RESOLVED', 'COMPLETE'].includes(u)) return IssueStatus.COMPLETED;
      return u;
    };

    this.todo        = filtered.filter(i => mapStatus(i.status) === IssueStatus.TO_DO);
    this.development = filtered.filter(i => mapStatus(i.status) === IssueStatus.DEVELOPMENT);
    this.testing     = filtered.filter(i => mapStatus(i.status) === IssueStatus.TESTING);
    this.completed   = filtered.filter(i => mapStatus(i.status) === IssueStatus.COMPLETED);
  }

  onSearchChange(): void { this.applyFilters(); this.cdr.detectChanges(); }
  onPriorityFilter(): void { this.applyFilters(); this.cdr.detectChanges(); }

  getUserName(userId?: number): string {
    if (!userId) return 'Unassigned';
    return this.users.find(u => u.userId === userId)?.name || '';
  }

  getUserImage(userId?: number): string {
    return this.users.find(u => u.userId === userId)?.profileImage ?? '';
  }

  logout(): void {
    localStorage.removeItem('user');
    window.location.href = '/';
  }

  priorityClass(priority: string): string {
    const map: Record<string, string> = { LOW: 'p-low', MEDIUM: 'p-medium', HIGH: 'p-high' };
    return map[priority?.toUpperCase()] ?? 'p-low';
  }
}
