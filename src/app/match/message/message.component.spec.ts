import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Message } from '../../core/interfaces/message';
import { MessageComponent } from './message.component';

describe('MessageComponent', () => {
  let fixture: ComponentFixture<MessageComponent>;

  /** Renders a message of the conversation opened with Alice. */
  function render(overrides: Partial<Message> = {}): void {
    fixture.componentRef.setInput('message', {
      id: 1,
      content: 'hello',
      date: new Date(),
      sender: 'Alice',
      ...overrides,
    });
    fixture.componentRef.setInput('userName', 'Alice');
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MessageComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(MessageComponent);
  });

  it('lines up a message of the other profile on the left', () => {
    render({ sender: 'Alice' });

    expect(
      fixture.nativeElement.querySelector('.line:not(.mine)'),
    ).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.mine')).toBeNull();
  });

  it('lines up a message of the connected user on the right', () => {
    render({ sender: 'Bob' });

    expect(fixture.nativeElement.querySelector('.line.mine')).not.toBeNull();
  });

  it('displays the content of the message', () => {
    render({ content: 'see you tomorrow' });

    expect(
      fixture.nativeElement.querySelector('.content').textContent.trim(),
    ).toBe('see you tomorrow');
  });

  it('keeps a deleted message in the conversation as a placeholder', () => {
    render({ content: undefined });

    expect(
      fixture.nativeElement.querySelector('.content').textContent.trim(),
    ).toBe('Message deleted');
    expect(fixture.nativeElement.querySelector('.deleted')).not.toBeNull();
  });

  it('only offers to edit a message written by the connected user', () => {
    let edits = 0;
    fixture.componentInstance.editEvent.subscribe(() => edits++);
    render({ sender: 'Bob', content: 'hello' });
    fixture.nativeElement.querySelector('[title="Update Message"]').click();
    expect(edits).toBe(1);

    render({ sender: 'Alice', content: 'hello' });
    expect(fixture.nativeElement.querySelector('button')).toBeNull();
  });

  it('never offers to edit a message already deleted', () => {
    render({ sender: 'Bob', content: undefined });

    expect(fixture.nativeElement.querySelector('button')).toBeNull();
  });

  it('announces the day it opens', () => {
    fixture.componentRef.setInput('showDay', true);

    render({ date: new Date(2026, 0, 1) });

    expect(fixture.nativeElement.querySelector('.day').textContent).toContain(
      '1 January',
    );
  });
});
