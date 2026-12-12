import { AuthResponse, MovieSummary, User } from '../app/core/models';

export const USER: User = {
  id: 7,
  email: 'viewer@test.dev',
  role: 'USER',
  displayName: 'Viewer',
  avatarColor: '#E11D2E',
  maturityLevel: 'ADULT',
};

export const ADMIN: User = { ...USER, id: 1, email: 'admin@test.dev', role: 'ADMIN', displayName: 'Admin' };

export function authResponse(user: User = USER): AuthResponse {
  return { token: 'jwt-token', tokenType: 'Bearer', expiresAt: new Date(Date.now() + 3_600_000).toISOString(), user };
}

export function movie(overrides: Partial<MovieSummary> = {}): MovieSummary {
  return {
    id: 1,
    title: 'Interstellar',
    description: 'Space.',
    releaseYear: 2014,
    durationMinutes: 169,
    rating: 8.7,
    posterUrl: 'https://image.tmdb.org/t/p/w500/x.jpg',
    contentRating: 'PG-13',
    language: 'English',
    featured: true,
    trending: false,
    genres: ['Sci-Fi', 'Drama'],
    ...overrides,
  };
}
