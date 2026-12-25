# Spotify Clone (early start)

<!-- uc-header:start -->

<p align="center">
  <img src="https://img.shields.io/badge/College%20project-15131a?style=flat-square" alt="College project">
  <img src="https://img.shields.io/badge/Status-In%20progress-9a3b3b?style=flat-square" alt="Status: In progress">
  <img src="https://img.shields.io/badge/Node.js-30363d?style=flat-square" alt="Node.js">
  <img src="https://img.shields.io/badge/Express-30363d?style=flat-square" alt="Express">
  <img src="https://img.shields.io/badge/EJS-30363d?style=flat-square" alt="EJS">
</p>

<p align="center"><a href="../README.md">All projects</a></p>

<!-- uc-header:end -->


The first step of a music streaming app built with Node.js and Express. Only the server skeleton exists so far: it starts, reads JSON and cookies, is set up for EJS pages, and answers on one route, `/login`.

This is an honest snapshot of where the project stopped. It is kept here to show the starting point, not a finished app.

## What is there

| Part | State |
|---|---|
| Express server on port 3000 | Done |
| JSON body, cookies and CORS | Done |
| EJS set as the page engine | Done |
| `/login` route | Placeholder text only |
| Music, playlists, player, accounts | Not started |

## Run it

You need Node.js 18 or newer.

```bash
cd projects/spotify-clone
npm install
npm run dev
```

Then open http://localhost:3000/login.

## Built with

Node.js, Express 5, EJS, cookie-parser, CORS, axios, and nodemon for development.

## Next steps, if it is picked up again

1. Add a sign-up and login page with sessions.
2. Add a music library using a public music API, through axios.
3. Build the player and playlists in EJS pages.

## License

Apache 2.0. See [LICENSE](LICENSE).

<!-- uc-footer:start -->

---

<p align="center"><a href="../README.md">← All projects</a> · <a href="../../README.md">University Chronicles</a> · Made by <a href="https://github.com/ZoroDev0">Zoro</a></p>

<!-- uc-footer:end -->
