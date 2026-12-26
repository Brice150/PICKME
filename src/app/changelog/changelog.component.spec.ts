import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import packageJson from '../../../package.json';
import { ChangelogComponent } from './changelog.component';
import { APP_VERSION, RELEASES } from './releases';

describe('ChangelogComponent', () => {
  it('announces the version of the package', () => {
    expect(APP_VERSION).toBe(packageJson.version);
  });

  it('lists every release, the current one marked', async () => {
    await TestBed.configureTestingModule({
      imports: [ChangelogComponent],
      providers: [provideRouter([]), provideHttpClient()],
    }).compileComponents();
    const fixture = TestBed.createComponent(ChangelogComponent);
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelectorAll('section')).toHaveLength(RELEASES.length);
    expect(element.querySelector('section .badge')?.textContent).toContain(
      'Current',
    );
    expect(element.textContent).toContain('Back to sign in');
  });
});
