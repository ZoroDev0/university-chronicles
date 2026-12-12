import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard, guestMatch } from './core/auth/auth.guards';

export const routes: Routes = [
  // "/" is the landing page for guests and the home page for signed-in users (same URL, chosen by canMatch).
  {
    path: '',
    pathMatch: 'full',
    canMatch: [guestMatch],
    data: { chrome: false },
    title: 'CINEMORA — Watch stories that stay with you',
    loadComponent: () => import('./landing/landing.page').then((m) => m.LandingPage),
  },
  { path: 'welcome', redirectTo: '', pathMatch: 'full' },
  {
    path: 'login',
    canActivate: [guestGuard],
    data: { chrome: false },
    title: 'Sign in · CINEMORA',
    loadComponent: () => import('./auth/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    data: { chrome: false },
    title: 'Create account · CINEMORA',
    loadComponent: () => import('./auth/register.page').then((m) => m.RegisterPage),
  },
  {
    path: '',
    canActivate: [authGuard],
    children: [
      { path: '', title: 'CINEMORA', loadComponent: () => import('./home/home.page').then((m) => m.HomePage) },
      { path: 'movies', title: 'Movies · CINEMORA', loadComponent: () => import('./movies/movies.page').then((m) => m.MoviesPage) },
      { path: 'movie/:id', title: 'CINEMORA', loadComponent: () => import('./movies/movie-details.page').then((m) => m.MovieDetailsPage) },
      { path: 'search', title: 'Search · CINEMORA', loadComponent: () => import('./movies/search.page').then((m) => m.SearchPage) },
      { path: 'series', title: 'Series · CINEMORA', loadComponent: () => import('./series/series.page').then((m) => m.SeriesPage) },
      { path: 'series/:id', title: 'Series · CINEMORA', loadComponent: () => import('./series/series-details.page').then((m) => m.SeriesDetailsPage) },
      { path: 'my-list', title: 'My List · CINEMORA', loadComponent: () => import('./watchlist/my-list.page').then((m) => m.MyListPage) },
      { path: 'history', title: 'Watch history · CINEMORA', loadComponent: () => import('./history/history.page').then((m) => m.HistoryPage) },
      { path: 'assistant', title: 'AI Assistant · CINEMORA', loadComponent: () => import('./ai-assistant/assistant.page').then((m) => m.AssistantPage) },
      { path: 'profile', title: 'Profile · CINEMORA', loadComponent: () => import('./profile/profile.page').then((m) => m.ProfilePage) },
      {
        path: 'watch/:id',
        data: { chrome: false, mode: 'movie' },
        title: 'Watching · CINEMORA',
        loadComponent: () => import('./player/player.page').then((m) => m.PlayerPage),
      },
      {
        path: 'trailer/:id',
        data: { chrome: false, mode: 'trailer' },
        title: 'Trailer · CINEMORA',
        loadComponent: () => import('./player/player.page').then((m) => m.PlayerPage),
      },
      {
        path: 'watch/episode/:id',
        data: { chrome: false, mode: 'episode' },
        title: 'Watching · CINEMORA',
        loadComponent: () => import('./player/player.page').then((m) => m.PlayerPage),
      },
      {
        path: 'admin',
        canActivate: [adminGuard],
        loadChildren: () => import('./admin/admin.routes').then((m) => m.ADMIN_ROUTES),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
