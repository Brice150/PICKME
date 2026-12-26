import { Injectable } from '@angular/core';
import { toast } from 'ngx-sonner';

/** The notices shown at the bottom of the screen, behind one place so that it can be replaced. */
@Injectable({
  providedIn: 'root',
})
export class ToastService {
  success(message: string, title: string): void {
    toast.success(title, { description: message });
  }

  error(message: string, title: string): void {
    toast.error(title, { description: message });
  }

  /** For the good news worth more than a confirmation. */
  celebrate(message: string, title: string): void {
    toast(title, { description: message, class: 'toast-gold' });
  }
}
