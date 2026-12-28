import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { createSpyObj, SpyObj } from '../../../testing/spy';
import { Picture } from '../../core/interfaces/picture';
import { User } from '../../core/interfaces/user';
import { SelectService } from '../../core/services/select.service';
import { userFixture } from '../../core/testing/user.fixture';
import { CardComponent, SWIPE_DISTANCE } from './card.component';

describe('CardComponent', () => {
  const pictures: Picture[] = [
    { id: 1, url: '/picture/file/a.jpg', isMainPicture: true },
    { id: 2, url: '/picture/file/b.jpg', isMainPicture: false },
  ];
  let fixture: ComponentFixture<CardComponent>;
  let component: CardComponent;
  let selectService: SpyObj<SelectService>;
  let likes: number;
  let dislikes: number;
  let infos: number;

  beforeEach(async () => {
    selectService = createSpyObj<SelectService>(['getUserPictures']);
    selectService.getUserPictures.mockReturnValue(of(pictures));
    await TestBed.configureTestingModule({
      imports: [CardComponent],
      providers: [{ provide: SelectService, useValue: selectService }],
    }).compileComponents();
    fixture = TestBed.createComponent(CardComponent);
    component = fixture.componentInstance;
    likes = 0;
    dislikes = 0;
    infos = 0;
    component.likeEvent.subscribe(() => likes++);
    component.dislikeEvent.subscribe(() => dislikes++);
    component.infoEvent.subscribe(() => infos++);
  });

  /** Renders the card of a candidate, on top of the deck unless told otherwise. */
  function render(user: User, active = true): void {
    fixture.componentRef.setInput('user', user);
    fixture.componentRef.setInput('active', active);
    fixture.detectChanges();
  }

  function pointer(type: string, clientX: number, target?: Element): void {
    const event = new MouseEvent(type, { clientX, bubbles: true });
    (target ?? fixture.nativeElement).dispatchEvent(event);
    fixture.detectChanges();
  }

  function swipe(distance: number): void {
    pointer('pointerdown', 200);
    pointer('pointermove', 200 + distance);
    pointer('pointerup', 200 + distance);
  }

  function key(name: string): void {
    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { key: name, bubbles: true }),
    );
  }

  it('displays the identity of the candidate', () => {
    render(
      userFixture({ nickname: 'Alice', job: 'Architect', gold: true }),
      false,
    );

    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Alice');
    expect(text).toContain('Architect');
    expect(text).toContain('Likes you');
  });

  it('reads the album of the card on top, once', () => {
    const user = userFixture({ id: 2 });
    render(user);

    expect(selectService.getUserPictures).toHaveBeenCalledTimes(1);
    expect(user.picturesLoaded).toBe(true);
    expect(component.photos()).toHaveLength(2);
  });

  it('leaves the album of the card underneath for later', () => {
    render(userFixture({ id: 2 }), false);

    expect(selectService.getUserPictures).not.toHaveBeenCalled();
  });

  it('does not read an album it already holds', () => {
    render(userFixture({ id: 2, picturesLoaded: true, pictures }));

    expect(selectService.getUserPictures).not.toHaveBeenCalled();
  });

  it('keeps the main picture when the album cannot be read', () => {
    selectService.getUserPictures.mockReturnValue(
      throwError(() => new Error('offline')),
    );

    render(userFixture({ id: 2, pictures: [pictures[0]] }));

    expect(component.photos()).toHaveLength(1);
  });

  it('likes on a swipe to the right', () => {
    render(userFixture());

    swipe(SWIPE_DISTANCE);

    expect(likes).toBe(1);
    expect(component.transform()).toContain('translateX(120%)');
  });

  it('passes on a swipe to the left', () => {
    render(userFixture());

    swipe(-SWIPE_DISTANCE);

    expect(dislikes).toBe(1);
    expect(component.stamp()).toBe('dislike');
  });

  it('announces the decision a drag is heading to', () => {
    render(userFixture());

    pointer('pointerdown', 200);
    pointer('pointermove', 220);
    expect(component.stamp()).toBeUndefined();

    pointer('pointermove', 200 + SWIPE_DISTANCE);
    expect(component.stamp()).toBe('like');

    pointer('pointermove', 200 - SWIPE_DISTANCE);
    expect(component.stamp()).toBe('dislike');
  });

  it('puts the card back after a drag too short to decide', () => {
    render(userFixture());

    swipe(30);

    expect(likes).toBe(0);
    expect(component.transform()).toBeNull();
  });

  it('forgets a cancelled drag', () => {
    render(userFixture());

    pointer('pointerdown', 200);
    pointer('pointermove', 400);
    pointer('pointercancel', 400);

    expect(component.transform()).toBeNull();
    expect(likes).toBe(0);
  });

  it('does not drag from a button, nor a card underneath', () => {
    render(userFixture());
    const button = fixture.nativeElement.querySelector('.actions button');

    pointer('pointerdown', 200, button);
    pointer('pointermove', 400);
    expect(component.offset()).toBe(0);

    fixture.componentRef.setInput('active', false);
    fixture.detectChanges();
    swipe(SWIPE_DISTANCE);
    expect(likes).toBe(0);
  });

  it('swipes from the side of a photo, and keeps a tap for the album', () => {
    render(userFixture({ picturesLoaded: true, pictures }));
    const side = fixture.nativeElement.querySelector('.zone.next');

    pointer('pointerdown', 200, side);
    pointer('pointermove', 203, side);
    expect(component.offset()).toBe(0);
    pointer('pointerup', 203, side);

    pointer('pointerdown', 200, side);
    pointer('pointermove', 200 + SWIPE_DISTANCE, side);
    pointer('pointerup', 200 + SWIPE_DISTANCE, side);
    expect(likes).toBe(1);
  });

  it('decides with the arrow keys', () => {
    render(userFixture());

    key('a');
    key('ArrowRight');
    // The first decision is still on its way.
    key('ArrowLeft');

    expect(likes).toBe(1);
    expect(dislikes).toBe(0);
  });

  it('leaves the arrows to whatever else holds the focus', () => {
    render(userFixture());

    fixture.nativeElement
      .querySelector('button')
      .dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }),
      );

    expect(dislikes).toBe(0);
  });

  it('brings the card back when the decision failed', () => {
    render(userFixture());
    component.dislike();
    fixture.componentRef.setInput('busy', true);
    fixture.detectChanges();
    expect(component.leaving()).toBe('dislike');

    fixture.componentRef.setInput('busy', false);
    fixture.detectChanges();

    expect(component.leaving()).toBeUndefined();
    component.like();
    expect(likes).toBe(1);
  });

  it('asks for the profile sheet', () => {
    render(userFixture());

    component.moreInfo();

    expect(infos).toBe(1);
  });
});
