import { Component, ElementRef, OnDestroy, ViewChild, inject } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'er-portal-entry',
  standalone: true,
  template: `
    <iframe
      class="er-portal-frame"
      #portalFrame
      [src]="portalUrl"
      title="National Board of Revenue taxpayer services and eReturn access"
      sandbox="allow-forms allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
    ></iframe>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        min-height: 100vh;
        min-height: 100dvh;
        background: #f9fbfa;
      }

      .er-portal-frame {
        display: block;
        width: 100%;
        height: 100vh;
        height: 100dvh;
        border: 0;
        background: #f9fbfa;
      }
    `,
  ],
})
export class PortalEntryComponent implements OnDestroy {
  @ViewChild('portalFrame') private portalFrame?: ElementRef<HTMLIFrameElement>;
  private readonly router = inject(Router);
  private readonly onPortalMessage = (event: MessageEvent): void => {
    if (
      event.source !== this.portalFrame?.nativeElement.contentWindow ||
      event.origin !== window.location.origin ||
      event.data?.type !== 'corporate-ereturn-entry-complete'
    ) {
      return;
    }

    void this.router.navigateByUrl('/home');
  };

  protected readonly portalUrl = this.getPortalUrl();

  constructor() {
    window.addEventListener('message', this.onPortalMessage);
  }

  ngOnDestroy(): void {
    window.removeEventListener('message', this.onPortalMessage);
  }

  private getPortalUrl(): string {
    const baseHref = document.querySelector('base')?.getAttribute('href') ?? '/';
    return `${baseHref.endsWith('/') ? baseHref : `${baseHref}/`}portal/index.html`;
  }
}
