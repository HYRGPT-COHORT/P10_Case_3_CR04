import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { IssueService } from '../../core/services/issue';
import { ProjectService } from '../../core/services/project';
import { UserService } from '../../core/services/user';
import { Project } from '../../models/project';
import { User } from '../../models/user';
import { Sidebar, NavItem } from '../../shared/components/sidebar/sidebar';
import { Header } from '../../shared/components/header/header';
import { Breadcrumb, Crumb } from '../../shared/components/breadcrumb/breadcrumb';
import { APP_CONSTANTS } from '../../constants/app.constants';

//Summary: alphanumeric + - / | . only 
function summaryValidator(control: AbstractControl): ValidationErrors | null {
  const val: string = control.value || '';
  return /^[a-zA-Z0-9\s\-\/|.]*$/.test(val) ? null : { invalidChars: true };
}

//Validates that the value is a prime number
function primeValidator(control: AbstractControl): ValidationErrors | null {
  const n = Number(control.value);
  if (!control.value && control.value !== 0) return null; // optional field
  if (!Number.isInteger(n) || n < 2) return { notPrime: true };
  for (let i = 2; i <= Math.sqrt(n); i++) {
    if (n % i === 0) return { notPrime: true };
  }
  return null;
}

@Component({
  selector: 'app-create-issue',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, Sidebar, Header, Breadcrumb],
  templateUrl: './create-issue.html',
  styleUrl: './create-issue.css',
})
export class CreateIssue implements OnInit {

  form!: FormGroup;
  projects: Project[] = [];
  users: User[] = [];
  loggedInUser?: User;
  submitting = false;
  serverError = '';
  ownerId = 0;

  readonly issueTypes = APP_CONSTANTS.ISSUE_TYPES as string[];
  readonly priorities = APP_CONSTANTS.PRIORITIES  as string[];

  navItems: NavItem[] = [
    { label: 'Project Dashboard', route: '/owner-dashboard' },
    { label: 'Create Project',    route: '/create-project' },
    { label: 'Create Issue',      route: '/create-issue', active: true }
  ];

  breadcrumbs: Crumb[] = [
    { label: 'Dashboard', route: '/owner-dashboard' },
    { label: 'Create Issue' }
  ];

  constructor(
    private fb: FormBuilder,
    private issueService: IssueService,
    private projectService: ProjectService,
    private userService: UserService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      summary:     ['', [Validators.required, Validators.maxLength(150), summaryValidator]],
      type:        ['', Validators.required],
      projectId:   ['', Validators.required],
      description: ['', Validators.maxLength(500)],
      priority:    ['', Validators.required],
      assigneeId:  ['', Validators.required],
      tags:        ['', Validators.maxLength(100)],
      storypoint:  ['', primeValidator],
      sprint:      ['', [Validators.min(1), Validators.pattern('^[0-9]+$')]]
    });

    let ownerId = 1;
    try {
      const u = localStorage.getItem('user');
      if (u) {
        const parsed = JSON.parse(u);
        if (parsed?.userId) ownerId = Number(parsed.userId);
      }
    } catch { /* ignore */ }
    this.ownerId = ownerId;

    // Load owner's projects
    this.projectService.getAllProjects().subscribe({
      next: ps => {
        const all = Array.isArray(ps) ? ps : [];
        this.projects = all.filter(p => Number((p as any).projectOwner ?? (p as any).ownerId) === ownerId);
        this.cdr.detectChanges();
      },
      error: () => this.projects = []
    });
    this.userService.getAllUsers().subscribe({
      next: users => {
        this.users = users;
        this.loggedInUser = users.find(u => u.userId === ownerId);
        this.cdr.detectChanges();
      },
      error: () => this.users = []
    });
  }

  get f() { return this.form.controls; }

  //TO SHOW Only ASSIGNEE-role in the assignee dropdown 
  get assignees(): User[] { return this.users.filter(u => u.role === 'ASSIGNEE'); }

  onSubmit(): void {
    if (this.form.invalid || this.submitting) return;
    this.submitting = true;
    this.serverError = '';

    const v = this.form.value;
    const payload = {
      summary:     v.summary.trim(),
      type:        v.type,
      projectId:   Number(v.projectId),
      description: v.description || '',
      priority:    v.priority,
      assigneeId:  Number(v.assigneeId),
      createdBy:   this.ownerId,
      status:      'TO_DO',
      tags:        v.tags || '',
      storypoint:  v.storypoint ? Number(v.storypoint) : undefined,
      sprint:      v.sprint ? Number(v.sprint) : undefined
    };

    this.issueService.createIssue(payload).subscribe({
      next: () => {
        this.submitting = false;
        this.router.navigate(['/owner-dashboard']);
      },
      error: err => {
        this.serverError = err?.error?.message || err?.message || 'Failed to create issue.';
        this.submitting = false;
        this.cdr.detectChanges();
      }
    });
  }

  onReset(): void {
    this.form.reset();
    this.serverError = '';
  }

  logout(): void {
    localStorage.removeItem('user');
    window.location.href = '/';
  }
}
