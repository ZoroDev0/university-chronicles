# CINEMORA — Intelligent Movie Streaming Platform

## Abstract
CINEMORA is a web-based movie discovery and streaming prototype developed using Angular, Java Spring Boot, and MySQL. It provides a cinematic interface for browsing a movie catalogue, searching titles, viewing details, playing demonstration video, maintaining a personal watchlist, and managing catalogue content. An AI recommendation module demonstrates retrieval-augmented generation principles by retrieving relevant catalogue entries using title, genre, and synopsis information and returning grounded recommendations.

## Problem Statement
Users often browse large entertainment catalogues without a simple way to discover films based on story, genre, or mood. The project aims to build a responsive streaming-style interface and a backend catalogue service, with an intelligent retrieval feature that can guide users toward relevant titles.

## Objectives
1. Develop a responsive Angular single-page application.
2. Implement RESTful APIs using Spring Boot.
3. Persist movie catalogue data in MySQL using Spring Data JPA.
4. Provide search, genre filtering, movie details, watchlist, and demo playback.
5. Provide an admin interface for adding catalogue entries.
6. Demonstrate catalogue-grounded AI retrieval and recommendation.

## Modules
- Authentication UI: demo sign-in using browser local storage.
- Home and Discovery: featured title, search and genre filters.
- Movie Details: synopsis, metadata, watchlist action.
- Video Player: HTML5 video playback using a sample media URL.
- My List: locally persisted watchlist.
- Admin Catalogue: create movie records through REST API.
- AI Movie Guide: retrieval over catalogue titles, genres and synopses.
- Backend API: Spring Boot controllers, service layer, repository layer.
- Database: MySQL movie entity and schema.

## System Architecture
Angular client → REST/JSON → Spring Boot Controller → Service → Spring Data JPA → MySQL.
The AI guide sends a query to the backend retrieval endpoint. The backend scores catalogue records by query terms against title, genre, and synopsis, then returns matching movie records as grounding sources.

## Database Entity: Movie
- id: primary key
- title: movie title
- synopsis: movie description
- genre: category
- releaseYear: release year
- durationMinutes: runtime
- rating: content rating
- posterUrl: poster asset URL
- backdropUrl: hero/backdrop URL
- trailerUrl: trailer URL
- videoUrl: playback URL
- featured: featured catalogue flag

## API Endpoints
| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/health | API status |
| GET | /api/movies | List movies |
| GET | /api/movies?q=... | Search catalogue |
| GET | /api/movies?genre=... | Filter by genre |
| GET | /api/movies/{id} | Movie details |
| POST | /api/movies | Create movie |
| PUT | /api/movies/{id} | Update movie |
| DELETE | /api/movies/{id} | Delete movie |
| POST | /api/ai/recommend | Catalogue retrieval recommendations |

## Technologies Used
Angular, TypeScript, HTML, CSS, Java 21, Spring Boot 3, Spring Web, Spring Data JPA, Hibernate, MySQL 8, Maven, REST API, HTML5 video.

## Testing / Demonstration Plan
1. Start MySQL and backend.
2. Confirm `/api/health` returns UP.
3. Open Angular frontend.
4. Search for a title or keyword and filter genre.
5. Open a movie detail modal and play sample video.
6. Add/remove a title from My List.
7. Ask the AI Guide for a mood or movie type.
8. Sign in with demo credentials and add a title from Admin.

## Future Scope
- Real authentication with Spring Security, JWT, and BCrypt.
- Per-user profiles and watchlists stored in MySQL.
- Embedding model and vector database for semantic RAG retrieval.
- Spring AI integration with OpenAI or Gemini.
- HLS adaptive streaming, FFmpeg transcoding, object storage and CDN.
- Admin roles, audit logs, rate limiting, and secure upload validation.
- Automated tests, CI/CD, observability, and production deployment.

## Limitations
This is an academic MVP. Demo login is not secure authentication; watchlist uses local storage; admin APIs are not role protected; AI is catalogue retrieval and not a connected LLM; and playback uses public sample media. These components should be upgraded before production use.
