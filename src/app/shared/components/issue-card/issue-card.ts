import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Issue } from '../../../models/issue';
import { IssuePriority } from '../../../enums/issue-priority.enum';

@Component({
  selector: 'app-issue-card',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './issue-card.html',
  styleUrl: './issue-card.css',
})
export class IssueCard {
  @Input() issue!: Issue;
  @Input() assigneeName = '';
  @Input() assigneeImage = '';
  //Emit when the status dropdown changes — passes the new status string
  @Output() statusChange = new EventEmitter<string>();

  readonly IssuePriority = IssuePriority;

  priorityClass(): string {
    const map: Record<string, string> = {
      [IssuePriority.LOW]:    'p-low',
      [IssuePriority.MEDIUM]: 'p-medium',
      [IssuePriority.HIGH]:   'p-high'
    };
    return map[this.issue?.priority?.toUpperCase()] ?? 'p-low';
  }

  onStatusChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value;
    this.statusChange.emit(val);
  }
}
