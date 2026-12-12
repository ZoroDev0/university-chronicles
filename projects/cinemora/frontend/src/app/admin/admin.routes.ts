import { Routes } from '@angular/router';
import { AdminLayoutComponent } from './admin-layout.component';

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    component: AdminLayoutComponent,
    children: [
      { path: '', title: 'Admin · CINEMORA', loadComponent: () => import('./dashboard.page').then((m) => m.DashboardPage) },
      { path: 'movies', title: 'Manage movies · CINEMORA', loadComponent: () => import('./movies-admin.page').then((m) => m.MoviesAdminPage) },
      { path: 'movies/new', title: 'New movie · CINEMORA', loadComponent: () => import('./movie-form.page').then((m) => m.MovieFormPage) },
      { path: 'movies/:id', title: 'Edit movie · CINEMORA', loadComponent: () => import('./movie-form.page').then((m) => m.MovieFormPage) },
      { path: 'genres', title: 'Genres · CINEMORA', loadComponent: () => import('./genres-admin.page').then((m) => m.GenresAdminPage) },
      { path: 'users', title: 'Users · CINEMORA', loadComponent: () => import('./users-admin.page').then((m) => m.UsersAdminPage) },
    ],
  },
];
