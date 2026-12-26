import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PhotoViewerComponent } from './photo-viewer.component';

describe('PhotoViewerComponent', () => {
  let fixture: ComponentFixture<PhotoViewerComponent>;
  let component: PhotoViewerComponent;

  function show(photos: string[]): void {
    fixture.componentRef.setInput('photos', photos);
    fixture.componentRef.setInput('name', 'Alice');
    fixture.detectChanges();
  }

  function click(label: string): void {
    fixture.nativeElement.querySelector(`[aria-label="${label}"]`).click();
    fixture.detectChanges();
  }

  function source(): string {
    return fixture.nativeElement.querySelector('img').getAttribute('src');
  }

  beforeEach(() => {
    fixture = TestBed.createComponent(PhotoViewerComponent);
    component = fixture.componentInstance;
  });

  it('browses the photos without leaving the album', () => {
    show(['a.jpg', 'b.jpg']);

    component.previous();
    click('Next photo');
    component.next();
    expect(source()).toBe('b.jpg');

    click('Previous photo');
    expect(source()).toBe('a.jpg');
  });

  it('starts over when the album changes', () => {
    show(['a.jpg', 'b.jpg']);
    component.next();

    show(['c.jpg', 'd.jpg']);

    expect(source()).toBe('c.jpg');
  });

  it('shows a placeholder for an empty album', () => {
    show([]);

    expect(source()).toContain('No-Image.png');
    expect(fixture.nativeElement.querySelector('button')).toBeNull();
  });
});
