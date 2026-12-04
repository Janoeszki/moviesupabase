import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { FavieZone } from './pages/favie-zone/favie-zone';
import { Home } from './pages/home/home';
import { Login } from './pages/login/login';

// The router maps a URL to a page component.
// <router-outlet /> in app.html is the spot where that page is shown.
export const routes: Routes = [
  { path: '', component: Home },
  { path: 'login', component: Login },

  // 🛡️ The Favie Zone: the guard runs first and decides if the page may open.
  { path: 'favies', component: FavieZone, canActivate: [authGuard] },

  // Unknown URL? Go back to the start page.
  { path: '**', redirectTo: '' },
];
