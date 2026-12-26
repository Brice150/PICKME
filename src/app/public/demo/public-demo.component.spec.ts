import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { createSpyObj, SpyObj } from '../../../testing/spy';
import { DialogService } from '../../core/services/dialog.service';
import { SelectService } from '../../core/services/select.service';
import { PublicDemoComponent, REPLY_DELAY } from './public-demo.component';

describe('PublicDemoComponent', () => {
  let fixture: ComponentFixture<PublicDemoComponent>;
  let component: PublicDemoComponent;
  let dialogService: SpyObj<DialogService>;
  let selectService: SpyObj<SelectService>;

  beforeEach(() => {
    dialogService = createSpyObj<DialogService>(['openProfile']);
    selectService = createSpyObj<SelectService>(['getUserPictures']);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: DialogService, useValue: dialogService },
        { provide: SelectService, useValue: selectService },
      ],
    });
    fixture = TestBed.createComponent(PublicDemoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => vi.useRealTimers());

  function send(text: string): void {
    component.draft.set(text);
    component.send(new Event('submit'));
    fixture.detectChanges();
  }

  it('deals invented profiles without asking the server for anything', () => {
    expect(fixture.nativeElement.querySelectorAll('app-card')).toHaveLength(2);
    expect(selectService.getUserPictures).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('img').src).toContain(
      'woman-select-demo',
    );
  });

  it('matches on a like and answers the messages', () => {
    vi.useFakeTimers();
    component.like(component.users()[0]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      "It's a match with Alice",
    );

    send('  ');
    expect(component.messages()).toEqual([]);

    send('Hello');
    vi.advanceTimersByTime(REPLY_DELAY);
    fixture.detectChanges();

    expect(component.messages().map((m) => m.sender)).toEqual(['You', 'Alice']);
    // Nothing to edit in the demonstration.
    expect(
      fixture.nativeElement.querySelector('[title="Update Message"]'),
    ).toBeNull();

    component.keepSwiping();
    expect(component.users()).toHaveLength(2);
    send('nobody there');
    expect(component.messages()).toHaveLength(2);
  });

  it('starts again once everyone has been seen', () => {
    component.users().forEach((user) => component.pass(user));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('That was everyone');

    component.restart();

    expect(component.users()).toHaveLength(3);
  });

  it('applies the decision taken on the profile sheet', () => {
    const [alice, julie, emma] = component.users();
    dialogService.openProfile.mockReturnValueOnce(of('dislike'));
    component.moreInfo(alice);
    dialogService.openProfile.mockReturnValueOnce(of(undefined));
    component.moreInfo(julie);
    expect(component.users()).toEqual([julie, emma]);

    dialogService.openProfile.mockReturnValueOnce(of('like'));
    component.moreInfo(julie);

    expect(component.matched()).toBe(julie);
  });
});
