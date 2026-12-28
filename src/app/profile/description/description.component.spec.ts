import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { User } from '../../core/interfaces/user';
import { ConnectService } from '../../core/services/connect.service';
import { userFixture } from '../../core/testing/user.fixture';
import { DescriptionComponent } from './description.component';

describe('DescriptionComponent', () => {
  let fixture: ComponentFixture<DescriptionComponent>;
  let component: DescriptionComponent;
  let user: User;
  let updates: string[];

  beforeEach(async () => {
    user = userFixture({ description: 'saved description' });
    await TestBed.configureTestingModule({
      imports: [DescriptionComponent],
      providers: [
        {
          provide: ConnectService,
          useValue: {
            connectedUser: signal(
              userFixture({ description: 'saved description' }),
            ),
          },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(DescriptionComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('user', user);
    fixture.detectChanges();
    updates = [];
    component.updateEvent.subscribe((message) => updates.push(message));
  });

  it('opens on the description already saved', () => {
    expect(component.model().description).toBe('saved description');
  });

  it('rejects a description shorter than two characters', () => {
    component.model.set({ description: 'a' });

    expect(component.descriptionForm().valid()).toBe(false);
  });

  it('rejects a description longer than five hundred characters', () => {
    component.model.set({ description: 'a'.repeat(501) });

    expect(component.descriptionForm().valid()).toBe(false);
  });

  it('applies the new description and asks for a save', () => {
    component.model.set({ description: 'new description' });
    component.descriptionForm().markAsDirty();

    component.updateDescription();

    expect(user.description).toBe('new description');
    expect(component.descriptionForm().dirty()).toBe(false);
    expect(updates).toEqual(['Description Updated']);
  });

  it('restores the saved description when the edition is cancelled', () => {
    component.model.set({ description: 'new description' });
    component.descriptionForm().markAsDirty();

    component.cancel();

    expect(user.description).toBe('saved description');
    expect(component.model().description).toBe('saved description');
    expect(component.descriptionForm().dirty()).toBe(false);
    expect(updates).toEqual([]);
  });
});
