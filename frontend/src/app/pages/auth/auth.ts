import { Component, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services';
import { Icon } from '../../core/shared';

@Component({
  selector: 'app-auth-page',
  standalone: true,
  imports: [CommonModule, Icon],
  templateUrl: './auth.html'
})
export class AuthPage {
  readonly authService = inject(AuthService);

  readonly organizationCode = signal<string>('');
  readonly usernameOrEmail = signal<string>('');
  readonly password = signal<string>('');

  onSubmit(event: Event) {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    const orgCode = (form?.elements?.namedItem('orgCode') as HTMLInputElement)?.value?.trim() || this.organizationCode().trim();
    const username = (form?.elements?.namedItem('username') as HTMLInputElement)?.value?.trim() || this.usernameOrEmail().trim();
    const password = (form?.elements?.namedItem('password') as HTMLInputElement)?.value?.trim() || this.password().trim();

    if (!username || !password) return;

    this.authService.login({
      usernameOrEmail: username,
      password: password,
      organizationCode: orgCode || undefined
    });
  }
}

