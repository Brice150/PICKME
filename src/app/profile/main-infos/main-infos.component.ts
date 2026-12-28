import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  output,
  linkedSignal,
} from '@angular/core';
import {
  form,
  FormField,
  maxLength,
  minLength,
  required,
  max,
  min,
} from '@angular/forms/signals';
import { SliderComponent } from '@brice150/socle-ui/slider';
import { fieldError } from '../../core/utils/field-error';
import { User } from '../../core/interfaces/user';
import { ConnectService } from '../../core/services/connect.service';

@Component({
  selector: 'app-main-infos',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField, SliderComponent],
  templateUrl: './main-infos.component.html',
  styleUrl: './main-infos.component.css',
})
export class MainInfosComponent {
  private readonly connectService = inject(ConnectService);

  readonly user = input.required<User>();
  readonly model = linkedSignal(() => {
    const user = this.user();
    return {
      nickname: user.nickname,
      job: user.job,
      distanceSearch: user.geolocation?.distanceSearch ?? 100,
      height: user.height ?? 170,
    };
  });
  readonly mainInfosForm = form(this.model, (path) => {
    for (const text of [path.nickname, path.job]) {
      required(text);
      minLength(text, 2);
      maxLength(text, 30);
    }
    required(path.distanceSearch);
    min(path.distanceSearch, 10);
    max(path.distanceSearch, 500);
    required(path.height);
  });
  readonly updateEvent = output<string>();

  updateMainInfos(): void {
    this.setMainInfos();
    this.updateEvent.emit('Main Infos Updated');
  }

  setMainInfos(): void {
    const user = this.user();
    if (user) {
      const { nickname, job, distanceSearch, height } = this.model();
      user.nickname = nickname;
      user.job = job;
      user.geolocation.distanceSearch = distanceSearch;
      user.height = height;
      this.mainInfosForm().reset();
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
      this.mainInfosForm().reset({
        nickname: user.nickname,
        job: user.job,
        distanceSearch: user.geolocation.distanceSearch ?? 100,
        height: user.height ?? 170,
      });
    }
  }

  error(name: 'nickname' | 'job', label: string): string | undefined {
    return fieldError(this.mainInfosForm[name](), label);
  }
}
