import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { ToastService } from '../core/services/toast.service';
import { of } from 'rxjs';
import { createSpyObj, SpyObj } from '../../testing/spy';
import { Gender } from '../core/enums/gender';
import { ConnectService } from '../core/services/connect.service';
import { userFixture } from '../core/testing/user.fixture';
import { DemoComponent } from './demo.component';

describe('DemoComponent', () => {
  let fixture: ComponentFixture<DemoComponent>;
  let component: DemoComponent;
  let connectService: SpyObj<ConnectService>;

  /** Builds the screen for a visitor who just registered, or for one who did not. */
  async function build(registered: boolean): Promise<void> {
    connectService = {
      registeredUser: signal(
        registered
          ? userFixture({
              genderAge: {
                gender: Gender.WOMAN,
                genderSearch: Gender.MAN,
                minAge: 18,
                maxAge: 99,
              },
            })
          : undefined,
      ),
      login: vi.fn(),
    } as unknown as SpyObj<ConnectService>;
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [DemoComponent],
      providers: [
        { provide: ConnectService, useValue: connectService },
        {
          provide: Router,
          useValue: createSpyObj<Router>(['navigate']),
        },
        {
          provide: ToastService,
          useValue: createSpyObj<ToastService>(['celebrate']),
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(DemoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  it('walks the visitor through the three steps, starting on the first', async () => {
    await build(false);

    expect(component.steps.map((step) => step.title)).toEqual([
      'Build your profile',
      'Swipe',
      'Chat',
    ]);
    expect(component.currentIndex()).toBe(0);
    expect(component.isLast()).toBe(false);
  });

  it('tailors the samples to the account that has just been created', async () => {
    await build(true);

    expect(component.picture()).toContain('woman-profile-demo');
    component.next();
    expect(component.picture()).toContain('man-select-demo');
  });

  it('falls back on neutral samples for a visitor who did not register', async () => {
    await build(false);

    expect(component.picture()).toContain('man-profile-demo');
    component.next();
    expect(component.picture()).toContain('woman-select-demo');
  });

  it('moves between the steps without leaving them', async () => {
    await build(false);

    component.previous();
    expect(component.currentIndex()).toBe(0);
    component.next();
    component.next();
    component.next();
    expect(component.currentIndex()).toBe(2);
    expect(component.isLast()).toBe(true);
    component.previous();
    expect(component.currentIndex()).toBe(1);
  });

  it('logs the new account in at the end of the tour', async () => {
    await build(true);
    connectService.login.mockReturnValue(of(userFixture()));

    component.startNow();

    expect(connectService.login).toHaveBeenCalled();
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(['/profile']);
  });

  it('goes back to the sign in screen without a new account', async () => {
    await build(false);

    component.startNow();

    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(['/']);
  });
});
