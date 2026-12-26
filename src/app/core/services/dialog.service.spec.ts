import { Dialog } from '@angular/cdk/dialog';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { createSpyObj, SpyObj } from '../../../testing/spy';
import { ConfirmationDialogComponent } from '../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { ProfileDialogComponent } from '../../shared/components/profile-dialog/profile-dialog.component';
import { userFixture } from '../testing/user.fixture';
import { DialogService } from './dialog.service';

describe('DialogService', () => {
  let service: DialogService;
  let dialog: SpyObj<Dialog>;

  function closingWith(result: unknown): void {
    dialog.open.mockReturnValue({ closed: of(result) } as never);
  }

  beforeEach(() => {
    dialog = createSpyObj<Dialog>(['open']);
    TestBed.configureTestingModule({
      providers: [{ provide: Dialog, useValue: dialog }],
    });
    service = TestBed.inject(DialogService);
  });

  it('only reports an agreement given explicitly', () => {
    const answers: boolean[] = [];
    closingWith(true);
    service.confirm('delete').subscribe((answer) => answers.push(answer));
    // Closed from the backdrop or with Escape.
    closingWith(undefined);
    service.confirm('delete').subscribe((answer) => answers.push(answer));

    expect(answers).toEqual([true, false]);
    expect(dialog.open).toHaveBeenCalledWith(
      ConfirmationDialogComponent,
      expect.objectContaining({ data: 'delete' }),
    );
  });

  it('opens a profile and reports the decision', () => {
    closingWith('like');
    const data = {
      user: userFixture({ nickname: 'Alice' }),
      mode: 'select' as const,
    };
    let decision: string | undefined;

    service.openProfile(data).subscribe((action) => (decision = action));

    expect(dialog.open).toHaveBeenCalledWith(
      ProfileDialogComponent,
      expect.objectContaining({ data, ariaLabel: 'Profile of Alice' }),
    );
    expect(decision).toBe('like');
  });
});
