import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Match } from '../../core/interfaces/match';
import { Message } from '../../core/interfaces/message';
import { userFixture } from '../../core/testing/user.fixture';
import { MatchCardComponent } from './match-card.component';

describe('MatchCardComponent', () => {
  let fixture: ComponentFixture<MatchCardComponent>;
  let component: MatchCardComponent;
  let clicks: number;

  /** Builds the match with Alice, and what was last written in it. */
  function match(message?: Partial<Message>): Match {
    return {
      user: userFixture({ id: 2, nickname: 'Alice' }),
      lastMessage: message && {
        id: 1,
        date: new Date(),
        sender: 'Alice',
        ...message,
      },
    };
  }

  function render(value: Match, variant: 'row' | 'bubble' = 'row'): void {
    fixture.componentRef.setInput('match', value);
    fixture.componentRef.setInput('variant', variant);
    fixture.detectChanges();
  }

  function text(): string {
    return fixture.nativeElement.textContent;
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MatchCardComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(MatchCardComponent);
    component = fixture.componentInstance;
    clicks = 0;
    component.clickEvent.subscribe(() => clicks++);
  });

  it('invites to write to a match nobody has written to', () => {
    render(match());

    expect(text()).toContain('Send a message to Alice');
    expect(component.awaitsAnswer()).toBe(false);
  });

  it('shows a new match as a round with its name', () => {
    render(match(), 'bubble');

    expect(text().trim()).toBe('Alice');
  });

  it('says it is the turn of the user when the match wrote last', () => {
    render(match({ content: 'hello' }));

    expect(text()).toContain('hello');
    expect(text()).toContain('Your turn');
  });

  it('waits for nothing when the connected user wrote last', () => {
    render(match({ content: 'hi', sender: 'Bob' }));

    expect(component.awaitsAnswer()).toBe(false);
  });

  it('previews a deleted message as such', () => {
    render(match({ content: undefined }));

    expect(component.preview()).toBe('Message deleted');
    expect(component.awaitsAnswer()).toBe(false);
  });

  it('reports the click that opens the conversation', () => {
    render(match());

    fixture.nativeElement.querySelector('button').click();

    expect(clicks).toBe(1);
  });
});
