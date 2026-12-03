import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { SupabaseService } from '../services/supabase.service';

// A guard is a small function the router calls BEFORE it opens a page.
//   return true      → the page may open
//   return a UrlTree → the router goes to that URL instead
//
// ⚠️ A guard only protects the USER INTERFACE. Anybody can still call the
// Supabase API directly. The real protection of the data is Row Level
// Security in the database. The guard just gives a nice user experience.
export const authGuard: CanActivateFn = async () => {
  const supabase = inject(SupabaseService);
  const router = inject(Router);

  // After a page reload the saved session is read asynchronously.
  // Wait for it, otherwise we would think "not logged in" for a split second.
  await supabase.ready;

  if (supabase.isLoggedIn()) {
    return true;
  }

  // Not logged in: send the visitor to the login page.
  return router.createUrlTree(['/login']);
};
