import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { createSpyObj, SpyObj } from '../../../../testing/spy';
import { DialogService } from '../../../core/services/dialog.service';
import { PictureComponent } from './picture.component';

describe('PictureComponent', () => {
  let fixture: ComponentFixture<PictureComponent>;
  let component: PictureComponent;
  let dialogService: SpyObj<DialogService>;
  let selections: number;
  let deletions: number;

  /** Renders a picture of the album of the connected user. */
  function render(isMainPicture = false): void {
    fixture.componentRef.setInput('picture', {
      id: 1,
      url: '/picture/file/a.jpg',
      isMainPicture,
    });
    fixture.detectChanges();
  }

  beforeEach(async () => {
    dialogService = createSpyObj<DialogService>(['confirm']);
    await TestBed.configureTestingModule({
      imports: [PictureComponent],
      providers: [{ provide: DialogService, useValue: dialogService }],
    }).compileComponents();
    fixture = TestBed.createComponent(PictureComponent);
    component = fixture.componentInstance;
    selections = 0;
    deletions = 0;
    component.selectMainEvent.subscribe(() => selections++);
    component.deleteEvent.subscribe(() => deletions++);
  });

  it('shows the file served by the API', () => {
    render();

    expect(fixture.nativeElement.querySelector('img').src).toContain(
      '/picture/file/a.jpg',
    );
  });

  it('offers to promote a secondary picture only', () => {
    render(true);
    expect(fixture.nativeElement.textContent).toContain('Main');
    expect(
      fixture.nativeElement.querySelector('[title="Select as main"]'),
    ).toBeNull();

    render(false);
    fixture.nativeElement.querySelector('[title="Select as main"]').click();

    expect(selections).toBe(1);
  });

  it('asks for a confirmation before deleting a picture', () => {
    render();
    dialogService.confirm.mockReturnValue(of(true));

    component.openDialog();

    expect(dialogService.confirm).toHaveBeenCalledWith('delete this picture');
    expect(deletions).toBe(1);
  });

  it('keeps the picture when the deletion is not confirmed', () => {
    render();
    dialogService.confirm.mockReturnValue(of(false));

    component.openDialog();

    expect(deletions).toBe(0);
  });
});
