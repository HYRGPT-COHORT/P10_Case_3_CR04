import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { IssueService } from '../../core/services/issue';
import { ProjectService } from '../../core/services/project';
import { UserService } from '../../core/services/user';
import { Issue } from '../../models/issue';
import { Project } from '../../models/project';
import { User } from '../../models/user';
import { Sidebar, NavItem } from '../../shared/components/sidebar/sidebar';
import { APP_CONSTANTS } from '../../constants/app.constants';

function summaryValidator(control: AbstractControl): ValidationErrors | null {
  const val: string = control.value || '';
  return /^[a-zA-Z0-9\s\-\/|.]*$/.test(val) ? null : { invalidChars: true };
}

@Component({
  selector: 'app-edit-issue',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, Sidebar],
  templateUrl: './edit-issue.html',
  styleUrl: './edit-issue.css',
})
export class EditIssue implements OnInit {

  form!: FormGroup;
  projects: Project[] = [];
  users: User[] = [];
  loggedInUser?: User;
  originalIssue?: Issue;
  submitting = false;
  loading = true;
  serverError = '';

  readonly issueTypes  = APP_CONSTANTS.ISSUE_TYPES as string[];
  readonly priorities  = APP_CONSTANTS.PRIORITIES  as string[];
  readonly statuses    = APP_CONSTANTS.STATUSES     as string[];

  navItems: NavItem[] = [
    { label: 'Project Dashboard', route: '/owner-dashboard' },
    { label: 'Create Project',    route: '/create-project' },
    { label: 'Create Issue',      route: '/create-issue' }
  ];

  get f() { return this.form.controls; }
  get assignees(): User[] { return this.users.filter(u => u.role === 'ASSIGNEE'); }

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private issueService: IssueService,
    private projectService: ProjectService,
    private userService: UserService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      summary:     ['', [Validators.required, Validators.minLength(5), Validators.maxLength(100), summaryValidator]],
      type:        ['', Validators.required],
      projectId:   ['', Validators.required],
      description: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(500)]],
      priority:    ['', Validators.required],
      assigneeId:  ['', Validators.required],
      sprint:      ['', [Validators.required, Validators.min(1), Validators.pattern('^[0-9]+$')]],
      status:      ['', Validators.required],
      tags:        [''],
      storypoint:  ['', [Validators.required, Validators.min(1), Validators.pattern('^[0-9]+$')]]
    });

    // Load logged-in user
    let ownerId = 0;
    try {
      const u = localStorage.getItem('user');
      if (u) {
        const parsed = JSON.parse(u);
        ownerId = Number(parsed.userId);
        this.loggedInUser = { userId: ownerId, name: parsed.name || '', email: parsed.email || '', role: parsed.role || '' };
      }
    } catch { /* ignore */ }

    const issueId = Number(this.route.snapshot.paramMap.get('id'));

    // Load projects, users, and the issue in parallel
    let pending = 3;
    const tryPatch = () => {
      if (--pending === 0) {
        this.loading = false;
        if (this.originalIssue) this.patchForm(this.originalIssue);
        const apiUser = this.users.find(u => u.userId === ownerId);
        if (apiUser) this.loggedInUser = { ...this.loggedInUser, ...apiUser };
        this.cdr.detectChanges();
      }
    };

    this.issueService.getIssueById(issueId).subscribe({
      next: issue => { this.originalIssue = issue; tryPatch(); },
      error: () => { this.serverError = 'Failed to load issue.'; tryPatch(); }
    });

    this.projectService.getAllProjects().subscribe({
      next: ps => {
        this.projects = Array.isArray(ps) ? ps : [];
        const filtered = this.projects.filter(p => Number((p as any).projectOwner ?? (p as any).ownerId) === ownerId);
        if (filtered.length) this.projects = filtered;
        tryPatch();
      },
      error: () => { this.projects = []; tryPatch(); }
    });

    this.userService.getAllUsers().subscribe({
      next: us => { this.users = Array.isArray(us) ? us : []; tryPatch(); },
      error: () => { this.users = []; tryPatch(); }
    });
  }

  private patchForm(issue: Issue): void {
    this.form.patchValue({
      summary:     issue.summary,
      type:        issue.type,
      projectId:   issue.projectId,
      description: issue.description,
      priority:    issue.priority,
      assigneeId:  issue.assigneeId,
      sprint:      issue.sprint,
      status:      issue.status,
      tags:        issue.tags || '',
      storypoint:  issue.storypoint
    });
  }

  onSubmit(): void {
    if (this.form.invalid || this.submitting || !this.originalIssue) return;
    this.submitting = true;
    this.serverError = '';

    const v = this.form.value;
    const payload = {
      summary:     v.summary.trim(),
      type:        v.type,
      projectId:   Number(v.projectId),
      description: v.description,
      priority:    v.priority,
      assigneeId:  Number(v.assigneeId),
      sprint:      Number(v.sprint),
      status:      v.status,
      tags:        v.tags || '',
      storypoint:  Number(v.storypoint)
    };

    this.issueService.updateIssue(this.originalIssue.issueId, payload).subscribe({
      next: () => this.router.navigate(['/owner-dashboard']),
      error: err => {
        this.serverError = err?.error?.message || err?.message || 'Failed to update issue.';
        this.submitting = false;
      }
    });
  }

  onReset(): void {
    if (this.originalIssue) this.patchForm(this.originalIssue);
    this.serverError = '';
  }

  logout(): void {
    localStorage.removeItem('user');
    window.location.href = '/';
  }
}

