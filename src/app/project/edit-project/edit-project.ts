import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ProjectService } from '../../core/services/project';
import { UserService } from '../../core/services/user';
import { User } from '../../models/user';
import { Sidebar, NavItem } from '../../shared/components/sidebar/sidebar';
import { Header } from '../../shared/components/header/header';
import { Breadcrumb, Crumb } from '../../shared/components/breadcrumb/breadcrumb';

function projectNameValidator(control: AbstractControl): ValidationErrors | null {
  const val: string = control.value || '';
  return /^[a-zA-Z0-9\s\-\/|.]*$/.test(val) ? null : { invalidChars: true };
}

function endDateValidator(group: AbstractControl): ValidationErrors | null {
  const start = group.get('startDate')?.value;
  const end   = group.get('endDate')?.value;
  if (start && end && new Date(end) < new Date(start)) return { endBeforeStart: true };
  return null;
}

@Component({
  selector: 'app-edit-project',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, Sidebar, Header, Breadcrumb],
  templateUrl: './edit-project.html',
  styleUrl: './edit-project.css',
})
export class EditProject implements OnInit {

  form!: FormGroup;
  owners: User[] = [];
  loggedInUser?: User;
  submitting = false;
  loading = true;
  serverError = '';
  projectId!: number;

  navItems: NavItem[] = [
    { label: 'Project Dashboard', route: '/owner-dashboard' },
    { label: 'Create Project',    route: '/create-project' },
    { label: 'Create Issue',      route: '/create-issue' }
  ];

  breadcrumbs: Crumb[] = [
    { label: 'Dashboard', route: '/owner-dashboard' },
    { label: 'Edit Project' }
  ];

  String = String;

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private projectService: ProjectService,
    private userService: UserService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.projectId = Number(this.route.snapshot.paramMap.get('id'));

    this.form = this.fb.group({
      projectName: ['', [Validators.required, Validators.maxLength(150), projectNameValidator]],
      ownerId:   ['', Validators.required],
      startDate: ['', Validators.required],
      endDate:   ['', Validators.required]
    }, { validators: endDateValidator });

    // Load users (PROJECT_OWNER only for the dropdown)
    this.userService.getAllUsers().subscribe({
      next: users => { this.owners = users.filter(u => u.role === 'PROJECT_OWNER'); this.cdr.detectChanges(); },
      error: () => {}
    });

    // Load logged-in user
    try {
      const u = localStorage.getItem('user');
      if (u) {
        const p = JSON.parse(u);
        if (p?.userId) {
          this.userService.getUserById(Number(p.userId)).subscribe({
            next: user => { this.loggedInUser = user; this.cdr.detectChanges(); },
            error: () => {}
          });
        }
      }
    } catch { /* ignore */ }

    // Load existing project data
    this.projectService.getProjectById(this.projectId).subscribe({
      next: project => {
        this.form.patchValue({
          projectName: project.projectName,
          ownerId:     String(project.projectOwner ?? project.ownerId),
          startDate:   project.startDate,
          endDate:     project.endDate
        });
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.serverError = 'Failed to load project.';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  get f() { return this.form.controls; }

  onSubmit(): void {
    if (this.form.invalid || this.submitting) return;
    this.submitting = true;
    this.serverError = '';

    const payload = {
      projectName:  this.form.value.projectName.trim(),
      projectOwner: Number(this.form.value.ownerId),
      startDate:    this.form.value.startDate,
      endDate:      this.form.value.endDate
    };

    this.projectService.updateProject(this.projectId, payload).subscribe({
      next: () => this.router.navigate(['/owner-dashboard']),
      error: err => {
        this.serverError = err?.error?.message || err?.message || 'Failed to update project.';
        this.submitting = false;
        this.cdr.detectChanges();
      }
    });
  }

  onReset(): void { this.form.reset(); this.serverError = ''; }

  logout(): void {
    localStorage.removeItem('user');
    window.location.href = '/';
  }
}
