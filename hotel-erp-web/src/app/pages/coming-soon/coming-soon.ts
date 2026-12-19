import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-coming-soon',
  template: `
    <h1 class="text-2xl font-bold">{{ title }}</h1>
    <p class="text-muted mt-2">This screen is built in a later part of the frontend.</p>
  `,
})
export class ComingSoon {
  title = inject(ActivatedRoute).snapshot.data['title'] as string;
}