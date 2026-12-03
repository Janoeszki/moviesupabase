import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { Login } from './pages/login/login';

// The router maps a URL to a page component.
// <router-outlet /> in app.html is the spot where that page is shown.
export const routes: Routes = [
  { path: '', component: Home },
  { path: 'login', component: Login },

  // Unknown URL? Go back to the start page.
  { path: '**', redirectTo: '' },
];
