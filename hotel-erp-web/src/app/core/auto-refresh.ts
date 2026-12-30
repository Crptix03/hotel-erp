import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter, fromEvent, merge, timer } from 'rxjs';


export function autoRefresh(refresh: () => void, seconds = 30) {
  merge(timer(seconds * 1000, seconds * 1000), fromEvent(document, 'visibilitychange'))
    .pipe(
      filter(() => !document.hidden),
      takeUntilDestroyed()
    )
    .subscribe(refresh);
}