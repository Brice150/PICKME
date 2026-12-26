import { TestBed } from '@angular/core/testing';
import { toast } from 'ngx-sonner';
import { ToastService } from './toast.service';

describe('ToastService', () => {
  let service: ToastService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ToastService);
  });

  it('shows the title first, the message under it', () => {
    const success = vi.spyOn(toast, 'success');
    const error = vi.spyOn(toast, 'error');

    service.success('message', 'title');
    service.error('failure', 'Error');

    expect(success).toHaveBeenCalledWith('title', { description: 'message' });
    expect(error).toHaveBeenCalledWith('Error', { description: 'failure' });
  });

  it('marks the good news apart', () => {
    expect(() => service.celebrate('message', 'title')).not.toThrow();
  });
});
