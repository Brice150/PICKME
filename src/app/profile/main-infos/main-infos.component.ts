import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  OnInit,
  output,
} from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { SliderComponent } from '@brice150/socle-ui/slider';
import { fieldError } from '../../core/utils/field-error';
import { User } from '../../core/interfaces/user';
import { ConnectService } from '../../core/services/connect.service';

@Component({
  selector: 'app-main-infos',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, SliderComponent],
  templateUrl: './main-infos.component.html',
  styleUrl: './main-infos.component.css',
})
export class MainInfosComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly connectService = inject(ConnectService);

  readonly user = input.required<User>();
  mainInfosForm!: FormGroup;
  readonly updateEvent = output<string>();

  ngOnInit(): void {
    this.mainInfosForm = this.fb.group({
      nickname: [
        this.user().nickname,
        [
          Validators.required,
          Validators.maxLength(30),
          Validators.minLength(2),
        ],
      ],
      job: [
        this.user().job,
        [
          Validators.required,
          Validators.maxLength(30),
          Validators.minLength(2),
        ],
      ],
      distanceSearch: [
        this.user().geolocation?.distanceSearch,
        [Validators.required],
      ],
      height: [this.user().height ?? 170, Validators.required],
    });
  }

  updateMainInfos(): void {
    this.setMainInfos();
    this.updateEvent.emit('Main Infos Updated');
  }

  setMainInfos(): void {
    const user = this.user();
    if (user) {
      user.nickname = this.mainInfosForm.get('nickname')?.value;
      user.job = this.mainInfosForm.get('job')?.value;
      user.geolocation.distanceSearch =
        this.mainInfosForm.get('distanceSearch')?.value;
      user.height = this.mainInfosForm.get('height')?.value;
      this.mainInfosForm.markAsPristine();
    }
  }

  cancel(): void {
    const user = this.user();
    if (user) {
      const connectedUser = this.connectService.connectedUser()!;
      user.nickname = connectedUser.nickname;
      user.job = connectedUser.job;
      user.geolocation.distanceSearch =
        connectedUser.geolocation?.distanceSearch;
      this.mainInfosForm.patchValue({
        nickname: user.nickname,
        job: user.job,
        distanceSearch: user.geolocation.distanceSearch,
        height: user.height,
      });
      this.mainInfosForm.markAsPristine();
    }
  }

  error(name: string, label: string): string | undefined {
    return fieldError(this.mainInfosForm.get(name), label);
  }
}
