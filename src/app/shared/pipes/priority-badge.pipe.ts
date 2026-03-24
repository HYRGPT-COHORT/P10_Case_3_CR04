import { Pipe, PipeTransform } from '@angular/core';
import { IssuePriority } from '../../enums/issue-priority.enum';

//Returns a CSS class name for a priority badge 
@Pipe({ name: 'priorityBadge', standalone: true })
export class PriorityBadgePipe implements PipeTransform {
  transform(priority: string): string {
    const map: Record<string, string> = {
      [IssuePriority.LOW]:    'p-low',
      [IssuePriority.MEDIUM]: 'p-medium',
      [IssuePriority.HIGH]:   'p-high'
    };
    return map[priority?.toUpperCase()] ?? 'p-low';
  }
}
