import { CommonModule } from '@angular/common';
import { Component, ChangeDetectorRef } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { timeout } from 'rxjs';
import { UserService } from '../../core/services/user';
import { Role } from '../../enums/role.enum';

@Component({
  selector: 'app-signup',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule],
  templateUrl: './signup.html',
  styleUrls: ['./signup.css']
})
export class Signup {

  form;
  submitting = false;
  serverError = '';

  readonly roles = Object.values(Role);

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private userService: UserService,
    private cdr: ChangeDetectorRef
  ) {
    this.form = this.fb.group({
      name:         ['', Validators.required],
      email:        ['', [Validators.required, Validators.email]],
      password:     ['', [Validators.required, Validators.minLength(6)]],
      profileImage: ['', Validators.pattern('https?://.+')],
      role:         ['', Validators.required]
    });
  }

  signup(): void {
    if (this.form.invalid || this.submitting) return;
    this.submitting = true;
    this.serverError = '';

    const v = this.form.value;
    const payload: any = {
      name:         v.name         ?? '',
      email:        v.email        ?? '',
      password:     v.password     ?? '',
      profileimage: v.profileImage ?? '',
      role:         v.role         ?? ''
    };
    this.userService.createUser(payload).pipe(timeout(20000)).subscribe({
      next: () => {
        this.submitting = false;
        this.cdr.detectChanges();
        alert('Account created successfully! Please login.');
        this.router.navigate(['/']);
      },
      error: err => {
        this.serverError = err?.name === 'TimeoutError'
          ? 'Request timed out — please check the backend is running.'
          : (err?.error?.message || err?.message || 'Signup failed. Please try again.');
        this.submitting = false;
      }
    });
  }

  goToLogin(): void {
    this.router.navigate(['/']);
  }
}
