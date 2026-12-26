import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { createSpyObj, SpyObj } from '../../../testing/spy';
import { DialogService } from '../../core/services/dialog.service';
import { userFixture } from '../../core/testing/user.fixture';
import { DeleteAccountComponent } from './delete-account.component';

describe('DeleteAccountComponent', () => {
  let fixture: ComponentFixture<DeleteAccountComponent>;
  let component: DeleteAccountComponent;
  let dialogService: SpyObj<DialogService>;
  let deletions: number;

  beforeEach(async () => {
    dialogService = createSpyObj<DialogService>(['confirm']);
    await TestBed.configureTestingModule({
      imports: [DeleteAccountComponent],
      providers: [{ provide: DialogService, useValue: dialogService }],
    }).compileComponents();
    fixture = TestBed.createComponent(DeleteAccountComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('user', userFixture());
    fixture.detectChanges();
    deletions = 0;
    component.deleteEvent.subscribe(() => deletions++);
  });

  it('never deletes the account without asking first', () => {
    dialogService.confirm.mockReturnValue(of(false));

    component.openDialog();

    expect(dialogService.confirm).toHaveBeenCalledWith('delete your account');
    expect(deletions).toBe(0);
  });

  it('asks for the deletion once the user has confirmed', () => {
    dialogService.confirm.mockReturnValue(of(true));

    component.openDialog();

    expect(deletions).toBe(1);
  });
});
