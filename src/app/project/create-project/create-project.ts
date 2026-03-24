import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ProjectService } from '../../core/services/project';
import { UserService } from '../../core/services/user';
import { User } from '../../models/user';
import { Sidebar, NavItem } from '../../shared/components/sidebar/sidebar';
import { Header } from '../../shared/components/header/header';
import { Breadcrumb, Crumb } from '../../shared/components/breadcrumb/breadcrumb';

//Allow only alphanumeric and the permitted special chars: - / | . *
function projectNameValidator(control: AbstractControl): ValidationErrors | null {
  const val: string = control.value || '';
  return /^[a-zA-Z0-9\s\-\/|.]*$/.test(val) ? null : { invalidChars: true };
}

//End date must not be earlier than start date 
function endDateValidator(group: AbstractControl): ValidationErrors | null {
  const start = group.get('startDate')?.value;
  const end   = group.get('endDate')?.value;
  if (start && end && new Date(end) < new Date(start)) {
    return { endBeforeStart: true };
  }
  return null;
}

@Component({
  selector: 'app-create-project',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, Sidebar, Header, Breadcrumb],
  templateUrl: './create-project.html',
  styleUrl: './create-project.css',
})
export class CreateProject implements OnInit {

  form!: FormGroup;
  owners: User[] = [];
  loggedInUser?: User;
  submitting = false;
  serverError = '';

  navItems: NavItem[] = [
    { label: 'Project Dashboard', route: '/owner-dashboard' },
    { label: 'Create Project',    route: '/create-project', active: true },
    { label: 'Create Issue',      route: '/create-issue' }
  ];

  breadcrumbs: Crumb[] = [
    { label: 'Dashboard', route: '/owner-dashboard' },
    { label: 'Create Project' }
  ];

  constructor(
    private fb: FormBuilder,
    private projectService: ProjectService,
    private userService: UserService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      projectName: ['', [
        Validators.required,
        Validators.maxLength(150),
        projectNameValidator
      ]],
      ownerId:   ['', Validators.required],
      startDate: ['', Validators.required],
      endDate:   ['', Validators.required]
    }, { validators: endDateValidator });

    // Pre-select the logged-in owner
    try {
      const u = localStorage.getItem('user');
      if (u) {
        const parsed = JSON.parse(u);
        if (parsed?.userId) this.form.get('ownerId')?.setValue(String(parsed.userId));
      }
    } catch { /* ignore */ }

    // Load only PROJECT_OWNER users for the owner dropdown
    this.userService.getAllUsers().subscribe({
      next: users => { this.owners = users.filter(u => u.role === 'PROJECT_OWNER'); this.cdr.detectChanges(); },
      error: () => this.owners = []
    });

    // Load logged-in user profile for sidebar display
    try {
      const u = localStorage.getItem('user');
      if (u) {
        const parsed = JSON.parse(u);
        if (parsed?.userId) {
          this.userService.getUserById(Number(parsed.userId)).subscribe({
            next: user => { this.loggedInUser = user; this.cdr.detectChanges(); },
            error: () => {}
          });
        }
      }
    } catch { /* ignore */ }
  }

  //Convenience getter for template access 
  get f() { return this.form.controls; }

  //Expose String() to template for option value binding 
  String = String;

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

    this.projectService.createProject(payload).subscribe({
      next: () => this.router.navigate(['/owner-dashboard']),
      error: err => {
        this.serverError = err?.error?.message || err?.message || 'Failed to create project. Please try again.';
        this.submitting = false;
        this.cdr.detectChanges();
      }
    });
  }

  logout(): void {
    localStorage.removeItem('user');
    window.location.href = '/';
  }

  onReset(): void {
    this.form.reset();
    this.serverError = '';
  }
}
