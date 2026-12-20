import { Injectable, signal } from '@angular/core';
import { StatusVariant, ToastMessage } from '../models/ui.models';

@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly messagesSignal = signal<readonly ToastMessage[]>([]);
  readonly messages = this.messagesSignal.asReadonly();

  show(title: string, variant: StatusVariant = 'info', detail?: string, durationMs = 4500): void {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const next: ToastMessage = { id, title, variant, detail };
    this.messagesSignal.update((current) => [...current, next]);

    if (durationMs > 0) {
      window.setTimeout(() => {
        this.dismiss(id);
      }, durationMs);
    }
  }

  dismiss(id: string): void {
    this.messagesSignal.update((current) => current.filter((item) => item.id !== id));
  }
}
