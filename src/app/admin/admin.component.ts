import {
  Component,
  computed,
  inject,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { form, FormField } from '@angular/forms/signals';
import { ToastService } from '../core/services/toast.service';
import { User } from '../core/interfaces/user';
import { AdminService } from '../core/services/admin.service';
import { SpinnerComponent } from '@brice150/socle-ui/spinner';
import { PaginatorComponent } from '../shared/components/paginator/paginator.component';
import { UserCardComponent } from './user-card/user-card.component';
import { DeletedAccountCardComponent } from './deleted-account-card/deleted-account-card.component';

@Component({
  selector: 'app-admin',
  imports: [
    UserCardComponent,
    FormField,
    SpinnerComponent,
    PaginatorComponent,
    DeletedAccountCardComponent,
  ],
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.css',
})
export class AdminComponent {
  private readonly toast = inject(ToastService);
  private readonly adminService = inject(AdminService);

  readonly isUserMode = signal(true);
  readonly model = signal({ email: '', orderBy: '' });
  readonly adminForm = form(this.model);
  /** La recherche affichée : la remplacer annule celle en cours. */
  private readonly query = signal({
    userMode: true,
    page: 0,
    email: '',
    orderBy: '',
  });

  private readonly statsResource = rxResource({
    stream: () => this.adminService.getAdminStats(),
  });
  private readonly usersResource = rxResource({
    params: () => (this.query().userMode ? this.query() : undefined),
    stream: ({ params: { email, orderBy, page } }) =>
      this.adminService.getAllUsers({ email, orderBy }, page),
  });
  private readonly deletedResource = rxResource({
    params: () => (this.query().userMode ? undefined : this.query()),
    stream: ({ params: { email, orderBy, page } }) =>
      this.adminService.getAllDeletedAccounts({ email, orderBy }, page),
  });

  readonly adminStats = computed(() =>
    this.statsResource.hasValue() ? this.statsResource.value() : undefined,
  );
  readonly users = computed(() =>
    this.usersResource.hasValue() ? this.usersResource.value() : [],
  );
  readonly deletedAccounts = computed(() =>
    this.deletedResource.hasValue() ? this.deletedResource.value() : [],
  );
  readonly loading = computed(
    () => this.usersResource.isLoading() || this.deletedResource.isLoading(),
  );
  readonly failed = computed(
    () => !!(this.usersResource.error() ?? this.deletedResource.error()),
  );
  /** Vrai dès qu'une page de résultats est arrivée. */
  readonly searched = linkedSignal<boolean, boolean>({
    source: () =>
      this.usersResource.status() === 'resolved' ||
      this.deletedResource.status() === 'resolved',
    computation: (resolved, previous) => resolved || !!previous?.value,
  });

  private isFirstSwitch = true;
  // Absent until the first page of results has been rendered.
  private readonly paginator = viewChild<PaginatorComponent>('paginator');

  toggleUserOrDeleted(content: string) {
    if (
      (content === 'deleted' && this.isUserMode()) ||
      (content === 'user' && !this.isUserMode())
    ) {
      this.isUserMode.update((userMode: boolean) => !userMode);
      if (this.isFirstSwitch) {
        this.searched.set(false);
        this.isFirstSwitch = false;
      }
      this.search(0);
    }
  }

  search(page: number): void {
    this.query.set({ userMode: this.isUserMode(), page, ...this.model() });
    if (page === 0) {
      this.paginator()?.page.set(page);
    }
  }

  focusOut(page: number): void {
    if (this.model().email || this.searched()) {
      this.search(page);
    }
  }

  deleteUser(userToDelete: User): void {
    this.adminService.deleteUser(userToDelete.id!).subscribe({
      next: () => {
        const remaining = this.users().filter(
          (user: User) => user.id !== userToDelete.id,
        );
        if (remaining.length !== this.users().length) {
          this.usersResource.set(remaining);
          this.toast.success('User has been deleted', 'User Deleted');
        }
      },
    });
  }

  handlePageEvent(pageIndex: number) {
    this.search(pageIndex);
  }
}
