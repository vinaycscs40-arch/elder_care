# Getting Started with Create React App

This project was bootstrapped with [Create React App](https://github.com/facebook/create-react-app).

## Supabase setup (authentication and private app data)

1. Create a Supabase project and open **SQL Editor**. Run [`supabase/schema.sql`](supabase/schema.sql) to create the user-owned data table and row-level security policies.
2. Copy `.env.local.example` to `.env.local` in the project root. Set `REACT_APP_SUPABASE_URL` and `REACT_APP_SUPABASE_ANON_KEY` using the project URL and public anon/publishable key from **Project Settings → API**. Never use a `service_role` or secret key in this React app.
3. In Supabase **Authentication → URL Configuration**, set the local Site URL to `http://localhost:3000`.
4. Restart the frontend with `npm start`, then create an account or sign in.

The home reminders, medicine list, daily activities, family contacts, and health diary are synced to `user_app_data` and protected by RLS so authenticated users can access only their own rows. A user-specific browser cache is also used for offline fallback. Existing unscoped `localStorage` entries are not imported automatically.

## Render deployment

1. Push this repository to GitHub.
2. In Render, create a **Blueprint** using the repository’s `render.yaml`, or create a Python Web Service with:
   - Root directory: `backend`
   - Build command: `python -m pip install --upgrade pip && python -m pip install -r requirements.txt`
   - Start command: `python -m uvicorn main:app --host 0.0.0.0 --port $PORT`
   - Health check: `/api/health`
3. Set `AI_PROVIDER=gemini`, `GEMINI_API_KEY`, `GEMINI_MODEL_ID=gemini-3.5-flash-lite`, and `ALLOWED_ORIGINS` to the exact frontend production URL.
4. Keep `DISABLE_DOCS=true` and `MCP_ENABLED=false` for production.
5. Deploy, wait for startup, and open `/api/health`. The endpoint should remain available while provider credentials are not configured.

For a separate React/Vercel deployment, set `REACT_APP_API_URL` to the deployed Render HTTPS URL, rebuild the frontend, and add that exact frontend origin to `ALLOWED_ORIGINS`.

## Available Scripts

In the project directory, you can run:

### `npm start`

Runs the app in the development mode.\
Open [http://localhost:3000](http://localhost:3000) to view it in your browser.

The page will reload when you make changes.\
You may also see any lint errors in the console.

### `npm test`

Launches the test runner in the interactive watch mode.\
See the section about [running tests](https://facebook.github.io/create-react-app/docs/running-tests) for more information.

### `npm run build`

Builds the app for production to the `build` folder.\
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.\
Your app is ready to be deployed!

See the section about [deployment](https://facebook.github.io/create-react-app/docs/deployment) for more information.

### `npm run eject`

**Note: this is a one-way operation. Once you `eject`, you can't go back!**

If you aren't satisfied with the build tool and configuration choices, you can `eject` at any time. This command will remove the single build dependency from your project.

Instead, it will copy all the configuration files and the transitive dependencies (webpack, Babel, ESLint, etc) right into your project so you have full control over them. All of the commands except `eject` will still work, but they will point to the copied scripts so you can tweak them. At this point you're on your own.

You don't have to ever use `eject`. The curated feature set is suitable for small and middle deployments, and you shouldn't feel obligated to use this feature. However we understand that this tool wouldn't be useful if you couldn't customize it when you are ready for it.

## Learn More

You can learn more in the [Create React App documentation](https://facebook.github.io/create-react-app/docs/getting-started).

To learn React, check out the [React documentation](https://reactjs.org/).

### Code Splitting

This section has moved here: [https://facebook.github.io/create-react-app/docs/code-splitting](https://facebook.github.io/create-react-app/docs/code-splitting)

### Analyzing the Bundle Size

This section has moved here: [https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size](https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size)

### Making a Progressive Web App

This section has moved here: [https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app](https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app)

### Advanced Configuration

This section has moved here: [https://facebook.github.io/create-react-app/docs/advanced-configuration](https://facebook.github.io/create-react-app/docs/advanced-configuration)

### Deployment

This section has moved here: [https://facebook.github.io/create-react-app/docs/deployment](https://facebook.github.io/create-react-app/docs/deployment)

### `npm run build` fails to minify

This section has moved here: [https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify](https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify)
