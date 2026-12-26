import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { createSpyObj, SpyObj } from '../../testing/spy';
import { Match } from '../core/interfaces/match';
import { Message } from '../core/interfaces/message';
import { DialogService } from '../core/services/dialog.service';
import { MatchService } from '../core/services/match.service';
import { NotificationService } from '../core/services/notification.service';
import { SelectService } from '../core/services/select.service';
import { ToastService } from '../core/services/toast.service';
import { userFixture } from '../core/testing/user.fixture';
import { MatchComponent } from './match.component';

describe('MatchComponent', () => {
  let fixture: ComponentFixture<MatchComponent>;
  let component: MatchComponent;
  let matchService: SpyObj<MatchService>;
  let selectService: SpyObj<SelectService>;
  let toast: SpyObj<ToastService>;
  let dialogService: SpyObj<DialogService>;
  let serverEvents$: Subject<void>;

  function match(id: number, nickname: string, lastMessage?: Message): Match {
    return { user: userFixture({ id, nickname }), lastMessage };
  }

  function message(id: number, sender: string, content?: string): Message {
    return { id, sender, content, date: new Date(), fkReceiver: 1 };
  }

  /** Starts the screen on a first read of the matches. */
  function start(matches: Match[]): void {
    matchService.getAllUserMatches.mockReturnValue(of(matches));
    fixture.detectChanges();
  }

  /** Opens a conversation holding the given messages. */
  function open(selected: Match, messages: Message[] = []): void {
    matchService.getConversation.mockReturnValue(of(messages));
    component.selectMatch(selected);
    fixture.detectChanges();
  }

  /** Plays a signal from the server, which makes the screen read its matches again. */
  function serverSignals(matches: Match[]): void {
    matchService.getAllUserMatches.mockReturnValue(of(matches));
    serverEvents$.next();
    fixture.detectChanges();
  }

  function lastToastTitle(): string {
    return toast.success.mock.lastCall![1] as string;
  }

  function text(): string {
    return fixture.nativeElement.textContent;
  }

  beforeEach(async () => {
    serverEvents$ = new Subject<void>();
    matchService = createSpyObj<MatchService>([
      'getAllUserMatches',
      'getConversation',
      'addMessage',
      'updateMessage',
      'deleteMessage',
    ]);
    selectService = createSpyObj<SelectService>(['addDislike']);
    toast = createSpyObj<ToastService>(['success']);
    dialogService = createSpyObj<DialogService>(['confirm', 'openProfile']);
    matchService.getAllUserMatches.mockReturnValue(of([]));
    matchService.getConversation.mockReturnValue(of([]));
    await TestBed.configureTestingModule({
      imports: [MatchComponent],
      providers: [
        provideRouter([]),
        { provide: MatchService, useValue: matchService },
        { provide: NotificationService, useValue: { serverEvents$ } },
        { provide: SelectService, useValue: selectService },
        { provide: ToastService, useValue: toast },
        { provide: DialogService, useValue: dialogService },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(MatchComponent);
    component = fixture.componentInstance;
  });

  it('puts the new matches apart from the conversations', () => {
    start([match(2, 'Alice'), match(3, 'Bob', message(1, 'Bob', 'hello'))]);

    expect(component.newMatches().map((m) => m.user.nickname)).toEqual([
      'Alice',
    ]);
    expect(component.conversations().map((m) => m.user.nickname)).toEqual([
      'Bob',
    ]);
    expect(component.loading()).toBe(false);
  });

  it('invites to discover profiles without any match', () => {
    start([]);

    expect(text()).toContain('No match');
  });

  it('stops the loader and keeps listening when a read fails', () => {
    matchService.getAllUserMatches.mockReturnValue(
      throwError(() => new Error('offline')),
    );
    fixture.detectChanges();
    expect(component.loading()).toBe(false);

    serverSignals([match(2, 'Alice')]);

    expect(component.matches()).toHaveLength(1);
  });

  it('filters on the nickname, whatever the case', () => {
    start([match(2, 'Alice'), match(3, 'Bob')]);

    component.search.set('ali');
    expect(component.filteredMatches().map((m) => m.user.nickname)).toEqual([
      'Alice',
    ]);

    component.search.set('zoe');
    fixture.detectChanges();
    expect(text()).toContain('No match with that nickname');

    component.search.set('');
    expect(component.filteredMatches()).toHaveLength(2);
  });

  it('reads a conversation when it is opened, and closes it again', () => {
    const alice = match(2, 'Alice');
    start([alice]);

    open(alice, [message(1, 'Alice', 'coucou')]);

    expect(matchService.getConversation).toHaveBeenCalledWith(2);
    expect(text()).toContain('coucou');

    component.back();

    expect(component.selectedMatch()).toBeUndefined();
    expect(component.messages()).toBeUndefined();
  });

  it('suggests a first message in an empty conversation', () => {
    const alice = match(2, 'Alice');
    start([alice]);
    open(alice);

    expect(text()).toContain('Break the ice with Alice');
    component.useIcebreaker(component.icebreakers[0]);

    expect(component.messageForm.value.content).toBe(component.icebreakers[0]);
  });

  it('ignores the answer for a conversation left in the meantime', () => {
    const alice = match(2, 'Alice');
    start([alice]);
    const answer = new Subject<Message[]>();
    matchService.getConversation.mockReturnValue(answer);
    component.selectMatch(alice);
    component.back();

    answer.next([message(1, 'Alice', 'coucou')]);

    expect(component.messages()).toBeUndefined();
  });

  it('survives a conversation that cannot be read', () => {
    const alice = match(2, 'Alice');
    start([alice]);
    matchService.getConversation.mockReturnValueOnce(
      throwError(() => new Error('offline')),
    );
    component.selectMatch(alice);
    expect(component.messages()).toBeUndefined();

    open(alice, [message(1, 'Alice', 'coucou')]);

    expect(component.messages()).toHaveLength(1);
  });

  it('reads the open conversation again on a signal from the server', () => {
    const alice = match(2, 'Alice');
    start([alice]);
    open(alice);
    matchService.getConversation.mockReturnValue(
      of([message(1, 'Alice', 'coucou')]),
    );

    serverSignals([alice]);

    expect(component.messages()).toHaveLength(1);
  });

  it('closes the conversation of a profile that unmatched in the meantime', () => {
    const alice = match(2, 'Alice');
    start([alice]);
    open(alice);

    serverSignals([match(3, 'Bob')]);

    expect(component.selectedMatch()).toBeUndefined();
  });

  it('sends a message and brings the conversation back to the top', () => {
    const alice = match(2, 'Alice');
    start([match(3, 'Bob'), alice]);
    open(alice);
    const sent = message(9, 'Me', 'hi');
    matchService.addMessage.mockReturnValue(of(sent));
    component.messageForm.setValue({ content: 'hi' });

    component.submit();

    expect(matchService.addMessage).toHaveBeenCalledWith(
      expect.objectContaining({ content: 'hi', fkReceiver: 2 }),
    );
    expect(component.matches()[0].lastMessage).toEqual(sent);
    expect(component.messages()).toEqual([sent]);
    expect(lastToastTitle()).toBe('Message Sent');
  });

  it('does not add a late message to another conversation', () => {
    const alice = match(2, 'Alice');
    const bob = match(3, 'Bob');
    start([alice, bob]);
    open(alice);
    const answer = new Subject<Message>();
    matchService.addMessage.mockReturnValue(answer);
    component.sendMessage({ content: 'hi' } as Message);
    open(bob);

    answer.next(message(9, 'Me', 'hi'));

    expect(component.messages()).toEqual([]);
    expect(component.matches()[0].lastMessage?.id).toBe(9);
  });

  it('drops the preview of a profile that unmatched while it was travelling', () => {
    const alice = match(2, 'Alice');
    start([alice]);
    open(alice);
    const answer = new Subject<Message>();
    matchService.addMessage.mockReturnValue(answer);
    component.sendMessage({ content: 'hi' } as Message);

    serverSignals([]);
    answer.next(message(9, 'Me', 'hi'));

    expect(component.matches()).toEqual([]);
  });

  it('sends with Enter, and leaves Shift + Enter to the next line', () => {
    const alice = match(2, 'Alice');
    start([alice]);
    open(alice);
    matchService.addMessage.mockReturnValue(of(message(9, 'Me', 'hi')));
    component.messageForm.setValue({ content: 'hi' });

    component.onEnter(new KeyboardEvent('keydown', { shiftKey: true }));
    expect(matchService.addMessage).not.toHaveBeenCalled();

    component.onEnter(new KeyboardEvent('keydown'));
    expect(matchService.addMessage).toHaveBeenCalledTimes(1);
  });

  it('sends nothing while the message is too short', () => {
    component.messageForm.setValue({ content: 'h' });

    component.submit();

    expect(matchService.addMessage).not.toHaveBeenCalled();
  });

  it('only offers to edit a message of the connected user that still exists', () => {
    const alice = match(2, 'Alice');
    start([alice]);
    open(alice);

    component.modifyMessage(message(1, 'Alice', 'hello'));
    component.modifyMessage(message(2, 'Me', undefined));
    expect(component.isModifying()).toBe(false);

    component.modifyMessage(message(3, 'Me', 'hi'));
    expect(component.isModifying()).toBe(true);

    component.unModifyMessage();
    expect(component.updatedMessage()).toBeUndefined();
    expect(component.messageForm.value.content).toBe('');
  });

  it('applies the new content of an edited message', () => {
    const edited = message(2, 'Me', 'hi');
    const alice = match(2, 'Alice', edited);
    start([alice, match(3, 'Bob')]);
    open(alice, [message(1, 'Alice', 'yo'), edited]);
    component.modifyMessage(edited);
    fixture.detectChanges();
    expect(text()).toContain('Editing your message');
    matchService.updateMessage.mockReturnValue(of(message(2, 'Me', 'hello')));
    component.messageForm.setValue({ content: 'hello' });

    component.submit();

    expect(component.messages()![1].content).toBe('hello');
    expect(component.matches()[0].lastMessage?.content).toBe('hello');
    expect(component.isModifying()).toBe(false);
    expect(lastToastTitle()).toBe('Message Updated');
  });

  it('empties a deleted message once the deletion is confirmed', () => {
    const deleted = message(2, 'Me', 'hi');
    const alice = match(2, 'Alice', deleted);
    start([alice]);
    open(alice, [deleted]);
    component.modifyMessage(deleted);
    matchService.deleteMessage.mockReturnValue(of(undefined));
    dialogService.confirm.mockReturnValue(of(true));

    component.openDialog();

    expect(dialogService.confirm).toHaveBeenCalledWith('delete your message');
    expect(component.messages()![0].content).toBeUndefined();
    expect(component.matches()[0].lastMessage?.content).toBeUndefined();
    expect(lastToastTitle()).toBe('Message Deleted');
  });

  it('keeps the message when the deletion is not confirmed', () => {
    const kept = message(2, 'Me', 'hi');
    const alice = match(2, 'Alice', kept);
    start([alice]);
    open(alice, [kept]);
    component.modifyMessage(kept);
    dialogService.confirm.mockReturnValue(of(false));

    component.openDialog();

    expect(matchService.deleteMessage).not.toHaveBeenCalled();
  });

  it('unmatches once confirmed', () => {
    const alice = match(2, 'Alice');
    start([alice, match(3, 'Bob')]);
    open(alice);
    selectService.addDislike.mockReturnValue(of(undefined));
    dialogService.confirm.mockReturnValue(of(false));
    component.confirmDislike();
    expect(selectService.addDislike).not.toHaveBeenCalled();

    dialogService.confirm.mockReturnValue(of(true));
    component.confirmDislike();

    expect(dialogService.confirm).toHaveBeenCalledWith('unmatch Alice');
    expect(component.matches().map((m) => m.user.id)).toEqual([3]);
    expect(component.selectedMatch()).toBeUndefined();
    expect(lastToastTitle()).toBe('Disliked Alice');
  });

  it('does nothing without an open conversation', () => {
    start([match(2, 'Alice')]);

    component.dislike();
    component.moreInfo();
    component.scrollDown();

    expect(selectService.addDislike).not.toHaveBeenCalled();
    expect(dialogService.openProfile).not.toHaveBeenCalled();
  });

  it('offers to unmatch from the profile sheet', () => {
    const alice = match(2, 'Alice');
    start([alice]);
    open(alice);
    dialogService.confirm.mockReturnValue(of(false));

    dialogService.openProfile.mockReturnValue(of(undefined));
    component.moreInfo();
    expect(dialogService.confirm).not.toHaveBeenCalled();

    dialogService.openProfile.mockReturnValue(of('dislike'));
    component.moreInfo();

    expect(dialogService.openProfile).toHaveBeenCalledWith({
      user: alice.user,
      mode: 'match',
    });
    expect(dialogService.confirm).toHaveBeenCalledWith('unmatch Alice');
  });

  it('announces each new day of a conversation once', () => {
    const messages = [
      { ...message(1, 'Alice', 'a'), date: new Date(2026, 0, 1, 10) },
      { ...message(2, 'Alice', 'b'), date: new Date(2026, 0, 1, 11) },
      { ...message(3, 'Alice', 'c'), date: new Date(2026, 0, 2, 10) },
    ];

    expect(messages.map((_, i) => component.startsDay(messages, i))).toEqual([
      true,
      false,
      true,
    ]);
  });
});
