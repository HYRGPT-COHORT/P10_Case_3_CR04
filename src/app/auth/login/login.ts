import { Component, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { switchMap, catchError, map } from 'rxjs/operators';
import { of } from 'rxjs';
import { Auth } from '../../core/services/auth';
import { UserService } from '../../core/services/user';
import { User } from '../../models/user';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './login.html',
  styleUrls: ['./login.css']
})
export class Login {

  email: string = '';
  password: string = '';
  role: string = '';
  loading = false;
  errorMsg = '';

  constructor(
    private router: Router,
    private authService: Auth,
    private userService: UserService,
    private cdr: ChangeDetectorRef
  ) {}

  login(): void {
    if (!this.email || !this.password) {
      alert('Please fill all fields');
      return;
    }

    this.loading = true;
    this.errorMsg = '';

    this.authService.login(this.email, this.password).pipe(
      // Login API only returns { userId, role, message } — no name/email.
      // Chain a user lookup so we can store the full profile (including name).
      switchMap(res => {
        const base = { userId: res.userId, role: res.role, email: this.email, name: '', profileImage: '' };
        return this.userService.getUserById(res.userId).pipe(
          map((user: User) => ({
            ...base,
            email:        user.email        || this.email,
            name:         user.name         || '',
            profileImage: (user as any).profileimage || user.profileImage || ''
          })),
          catchError(() => of(base))  // if the user lookup fails, continue with base data
        );
      })
    ).subscribe({
      next: userData => {
        this.loading = false;

        // Validate that selected role matches the account's actual role
        const selectedRole = this.role.toUpperCase();
        const actualRole   = (userData.role || '').toUpperCase();
        if (selectedRole && selectedRole !== actualRole) {
          this.errorMsg = `This account is registered as ${actualRole === 'PROJECT_OWNER' ? 'Project Owner' : 'Assignee'}. Please select the correct role.`;
          this.cdr.detectChanges();
          return;
        }

        localStorage.setItem('user', JSON.stringify(userData));
        this.cdr.detectChanges();
        if (actualRole === 'PROJECT_OWNER') {
          this.router.navigate(['/owner-dashboard']);
        } else {
          this.router.navigate(['/assignee-dashboard']);
        }
      },
      error: err => {
        this.loading = false;
        this.errorMsg = err?.error?.message || 'Invalid email or password.';
        this.cdr.detectChanges();
      }
    });
  }

  goToSignup(): void {
    this.router.navigate(['/signup']);
  }
}