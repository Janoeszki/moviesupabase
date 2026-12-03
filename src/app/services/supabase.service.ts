import { Injectable, computed, signal } from '@angular/core';
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { environment } from '../../environments/environment';

// This service is the ONLY place that creates the Supabase client.
// Every other part of the app asks this service for it ("single source of truth").
@Injectable({ providedIn: 'root' })
export class SupabaseService {
  // The client knows our project URL + key and does all HTTP calls for us.
  // It also remembers the login (in localStorage) after a page reload.
  readonly client: SupabaseClient = createClient(environment.supabaseUrl, environment.supabaseKey);

  // The logged-in user, or null when nobody is logged in.
  readonly user = signal<User | null>(null);

  // Handy derived values for templates and the guard.
  readonly isLoggedIn = computed(() => this.user() !== null);
  readonly userId = computed(() => this.user()?.id ?? null);
  readonly userName = computed(() => this.user()?.user_metadata?.['name'] ?? '');

  // After a page reload the client first has to read the saved session.
  // The guard waits for this promise so it never decides too early.
  readonly ready: Promise<void>;

  constructor() {
    // 1. Read the session that may be saved from an earlier visit.
    this.ready = this.client.auth.getSession().then(({ data }) => {
      this.user.set(data.session?.user ?? null);
    });

    // 2. Keep the signal up to date on every login, logout or token refresh.
    this.client.auth.onAuthStateChange((_event, session) => {
      this.user.set(session?.user ?? null);
    });
  }

  // Create a new account. The name travels along as "metadata";
  // a database trigger copies it into the profiles table.
  // Returns '' when everything is fine, otherwise a message for the user.
  async register(name: string, email: string, password: string): Promise<string> {
    const { data, error } = await this.client.auth.signUp({
      email,
      password,
      options: { data: { name } },
    });

    if (error) return error.message;

    // When "Confirm email" is on in Supabase, there is no session yet.
    if (!data.session) return 'Check your mailbox to confirm your e-mail address, then log in.';

    return '';
  }

  // Log in with e-mail + password. Returns '' or an error message.
  async login(email: string, password: string): Promise<string> {
    const { error } = await this.client.auth.signInWithPassword({ email, password });
    return error ? error.message : '';
  }

  async logout(): Promise<void> {
    await this.client.auth.signOut();
  }
}
