import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { IssueService } from '../../core/services/issue';
import { ProjectService } from '../../core/services/project';
import { UserService } from '../../core/services/user';
import { Issue } from '../../models/issue';
import { Project } from '../../models/project';
import { User } from '../../models/user';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { timeout, catchError, of } from 'rxjs';
import { Sidebar, NavItem } from '../../shared/components/sidebar/sidebar';

import { IssueStatus } from '../../enums/issue-status.enum';
import { APP_CONSTANTS } from '../../constants/app.constants';

@Component({
  selector: 'app-owner-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, Sidebar],
  templateUrl: './owner-dashboard.html',
  styleUrls: ['./owner-dashboard.css']
})
export class OwnerDashboard implements OnInit {

  allIssues: Issue[] = [];
  loading = false;
  errorMsg = '';
  projects: Project[] = [];
  users: User[] = [];
  loggedInUser?: User;
  selectedProjectId?: number;
  searchText = '';
  filterAssigneeId = '';
  filterPriority = '';
  ownerId = 0;

  todo:        Issue[] = [];
  development: Issue[] = [];
  testing:     Issue[] = [];
  completed:   Issue[] = [];

  readonly priorities = APP_CONSTANTS.PRIORITIES as string[];

  navItems: NavItem[] = [
    { label: 'Project Dashboard', route: '/owner-dashboard', active: true },
    { label: 'Create Project',    route: '/create-project' },
    { label: 'Create Issue',      route: '/create-issue' }
  ];

  get selectedProject(): Project | undefined {
    return this.projects.find(p => p.projectId === this.selectedProjectId);
  }

  get ownerName(): string {
    return this.loggedInUser?.name?.toUpperCase() || '';
  }

  get assignees(): User[] {
    return this.users.filter(u => u.role === 'ASSIGNEE');
  }

  constructor(
    private issueService: IssueService,
    private projectService: ProjectService,
    private userService: UserService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    try {
      const u = localStorage.getItem('user');
      if (u) {
        const parsed = JSON.parse(u);
        if (parsed?.userId) {
          this.ownerId = Number(parsed.userId);
          this.loggedInUser = {
            userId: Number(parsed.userId),
            name:   parsed.name  || '',
            email:  parsed.email || '',
            role:   parsed.role  || ''
          };
        }
      }
    } catch (e) { console.warn('Failed to read user from localStorage', e); }
    this.loadAll();
  }

  loadAll(): void {
    this.loading  = true;
    this.errorMsg = '';
    let pending = 3;

    const done = () => { if (--pending === 0) { this.loading = false; this.applyFilters(); this.cdr.detectChanges(); } };

    // Use owner-specific endpoints — guaranteed to return only this owner's data
    this.projectService.getProjectsByOwner(this.ownerId).pipe(
      timeout(10000), catchError(() => of([] as Project[]))
    ).subscribe(ps => {
      this.projects = (Array.isArray(ps) ? ps : []).map(p => ({ ...p, projectOwner: (p as any).projectOwner ?? (p as any).ownerId }));
      // Spec: first project is selected by default
      if (this.projects.length > 0) this.selectedProjectId = this.projects[0].projectId;
      done();
    });

    this.issueService.getIssuesByOwner(this.ownerId).pipe(
      timeout(10000), catchError(() => of([] as Issue[]))
    ).subscribe(is => {
      this.allIssues = (Array.isArray(is) ? is : []).map(i => ({ ...i, issueId: (i as any).issueId ?? (i as any).id }));
      done();
    });

    this.userService.getAllUsers().pipe(
      timeout(10000), catchError(() => of([] as User[]))
    ).subscribe(us => {
      this.users = (Array.isArray(us) ? us : []).map(u => ({ ...u, profileImage: (u as any).profileImage || (u as any).profileimage || '' }));
      const apiUser = this.users.find(u => u.userId === this.ownerId);
      if (apiUser) this.loggedInUser = { ...this.loggedInUser, ...apiUser };
      done();
    });
  }

  getUserName(userId?: number): string {
    if (!userId) return 'Unassigned';
    return this.users.find(x => x.userId === userId)?.name || `User #${userId}`;
  }

  getUserImage(userId?: number): string {
    if (!userId) return '';
    return this.users.find(x => x.userId === userId)?.profileImage || '';
  }

  onAssigneeFilter(value: string): void {
    this.filterAssigneeId = value;
    this.applyFilters();
    this.cdr.detectChanges();
  }

  onPriorityFilter(value: string): void {
    this.filterPriority = value;
    this.applyFilters();
    this.cdr.detectChanges();
  }

  logout(): void {
    localStorage.removeItem('user');
    window.location.href = '/';
  }

  onProjectChange(projectId: any): void {
    // empty string means "All Projects" — clear the filter
    this.selectedProjectId = (projectId === '' || projectId === null || projectId === undefined) ? undefined : Number(projectId);
    this.applyFilters();
    this.cdr.detectChanges();
  }

  onSearchChange(value: string): void {
    this.searchText = value;
    this.applyFilters();
    this.cdr.detectChanges();
  }

  private applyFilters(): void {
    let filtered = this.allIssues.slice();

    if (this.selectedProjectId != null) {
      filtered = filtered.filter(i => Number(i.projectId) === Number(this.selectedProjectId));
    }
    const q = (this.searchText || '').trim();
    if (q) {
      let re: RegExp;
      try { re = new RegExp(q, 'i'); } catch { re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'); }
      filtered = filtered.filter(i => re.test(i.summary || '') || re.test(i.description || ''));
    }
    if (this.filterAssigneeId) {
      filtered = filtered.filter(i => String(i.assigneeId) === this.filterAssigneeId);
    }
    if (this.filterPriority) {
      filtered = filtered.filter(i => (i.priority || '').toUpperCase() === this.filterPriority.toUpperCase());
    }
    const mapStatus = (s?: string): string => {
      const u = (s || '').toUpperCase().replace(/[\s\-]/g, '_');
      if (['TODO', 'TO_DO', 'OPEN', 'NEW', 'BACKLOG'].includes(u))           return IssueStatus.TO_DO;
      if (['IN_PROGRESS', 'INPROGRESS', 'DEVELOPMENT', 'DEV'].includes(u))   return IssueStatus.DEVELOPMENT;
      if (['TESTING', 'TEST', 'QA', 'IN_TESTING', 'IN_REVIEW'].includes(u))  return IssueStatus.TESTING;
      if (['DONE', 'COMPLETED', 'CLOSED', 'RESOLVED', 'COMPLETE'].includes(u)) return IssueStatus.COMPLETED;
      return u;
    };
    this.todo        = filtered.filter(i => mapStatus(i.status) === IssueStatus.TO_DO);
    this.development = filtered.filter(i => mapStatus(i.status) === IssueStatus.DEVELOPMENT);
    this.testing     = filtered.filter(i => mapStatus(i.status) === IssueStatus.TESTING);
    this.completed   = filtered.filter(i => mapStatus(i.status) === IssueStatus.COMPLETED);
  }
}