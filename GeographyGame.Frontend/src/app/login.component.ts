import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from './auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login.component.html'
})

export class LoginComponent {
  login = '';
  password = '';
  busy = signal(false);
  error = signal('');

  constructor(
    private readonly auth: AuthService,
    private readonly router: Router
  ) {}

  submit(): void {
    this.busy.set(true);
    this.error.set('');

    this.auth.login(this.login, this.password).subscribe({
      next: () => {
        this.busy.set(false);
        void this.router.navigateByUrl('/countries');
      },
      error: err => {
        this.busy.set(false);
        this.error.set(
          err.status === 0
            ? 'Не удалось подключиться к API на http://localhost:5182.'
            : 'Неверный логин или пароль.'
        );
      }
    });
  }
}
