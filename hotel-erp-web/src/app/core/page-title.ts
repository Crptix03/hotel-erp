import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

// The browser tab reads "Reservations | Gezana Hospitality"
@Injectable({ providedIn: 'root' })
export class PageTitle extends TitleStrategy {
  private title = inject(Title);

  override updateTitle(snapshot: RouterStateSnapshot) {
    const page = this.buildTitle(snapshot);
    this.title.setTitle(page ? `${page} | Gezana Hospitality` : 'Gezana Hospitality');
  }
}