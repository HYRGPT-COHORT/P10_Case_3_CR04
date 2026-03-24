import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { User } from '../../../models/user';
import { Role } from '../../../enums/role.enum';

export interface NavItem {
  label: string;
  route: string;
  active?: boolean;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css',
})
export class Sidebar {
  @Input() user?: User;
  @Input() navItems: NavItem[] = [];
  @Output() logoutClick = new EventEmitter<void>();

  readonly Role = Role;
}
