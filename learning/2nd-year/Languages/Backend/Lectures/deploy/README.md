# Deploy project

## Local development

Backend:

```bash
cd backend
npm install
npm start
```

Frontend: replace `YOUR-BACKEND-URL.onrender.com` in `frontend/app.js` with the deployed backend URL, then open `frontend/index.html` or deploy the `frontend` folder to Vercel.

## Deploy backend

Create a Render Web Service using the `backend` folder as the root directory. Render will use `render.yaml`, `npm install`, and `npm start`. Railway can use the same `backend` folder and start command.

Set `FRONTEND_URL` to the Vercel deployment URL after deploying the frontend.

## API routes

- `GET /api/welcome`
- `GET /api/about`
- `POST /api/contact` with JSON `{ "name": "...", "email": "...", "message": "..." }`