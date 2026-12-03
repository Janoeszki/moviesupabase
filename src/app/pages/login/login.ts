import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { SupabaseService } from '../../services/supabase.service';

// One page with two tabs: "Log in" and "Register".
@Component({
  selector: 'app-login',
  templateUrl: './login.html',
  styleUrl: './login.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Login {
  private readonly supabase = inject(SupabaseService);
  private readonly router = inject(Router);

  // Which tab is open.
  readonly mode = signal<'login' | 'register'>('login');

  // The form fields, each in its own signal.
  readonly name = signal('');
  readonly email = signal('');
  readonly password = signal('');

  // Feedback for the user.
  readonly busy = signal(false);
  readonly message = signal('');

  // Small helper: read the text of an <input> event.
  value(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  switchTo(mode: 'login' | 'register'): void {
    this.mode.set(mode);
    this.message.set('');
  }

  async submit(event: Event): Promise<void> {
    // A <form> would reload the page by default. We don't want that.
    event.preventDefault();

    this.busy.set(true);
    this.message.set('');

    // Ask the service to do the real work. It returns '' when all went well.
    const problem =
      this.mode() === 'login'
        ? await this.supabase.login(this.email(), this.password())
        : await this.supabase.register(this.name(), this.email(), this.password());

    this.busy.set(false);

    if (problem) {
      this.message.set(problem);
      return;
    }

    // Logged in! Open the shielded Favie Zone.
    void this.router.navigate(['/favies']);
  }
}
