import { TestBed } from '@angular/core/testing';
import {
  ActivatedRoute,
  convertToParamMap,
  provideRouter,
} from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { FeaturesComponent } from './features.component';

describe('FeaturesComponent', () => {
  it('shows the feature of the address, the first one for an unknown one', () => {
    const params = new BehaviorSubject(convertToParamMap({ feature: 'chat' }));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { paramMap: params } },
      ],
    });
    const fixture = TestBed.createComponent(FeaturesComponent);
    fixture.detectChanges();
    const title = () => fixture.nativeElement.querySelector('h1').textContent;

    expect(title()).toContain('Chat');

    params.next(convertToParamMap({ feature: 'nope' }));
    fixture.detectChanges();

    expect(title()).toContain('Discover');
  });
});
