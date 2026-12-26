import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Picture } from '../interfaces/picture';
import { User } from '../interfaces/user';

@Injectable({
  providedIn: 'root',
})
export class ProfileService {
  private readonly http = inject(HttpClient);
  private readonly apiServerUrl = environment.apiBaseUrl;

  addPicture(picture: Blob): Observable<Picture> {
    const form = new FormData();
    form.append('file', picture, 'picture.jpg');
    return this.http.post<Picture>(`${this.apiServerUrl}/picture`, form, {
      withCredentials: true,
    });
  }

  selectMainPicture(pictureId: number): Observable<void> {
    return this.http.put<void>(
      `${this.apiServerUrl}/picture/${pictureId}`,
      null,
      {
        withCredentials: true,
      },
    );
  }

  deletePicture(pictureId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiServerUrl}/picture/${pictureId}`, {
      withCredentials: true,
    });
  }

  updateUser(user: User): Observable<User> {
    return this.http.put<User>(`${this.apiServerUrl}/user`, user, {
      withCredentials: true,
    });
  }

  deleteConnectedUser(): Observable<void> {
    return this.http.delete<void>(`${this.apiServerUrl}/user`, {
      withCredentials: true,
    });
  }
}
