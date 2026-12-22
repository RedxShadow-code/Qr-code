# Foodie Bite / Sri Harivansh — Extraction & Deployment Guide

This guide gives you the exact terminal commands and code to extract your project files and deploy them to any production hosting platform for free.

---

## 1. Extracting the Project Files

### Option A: Create a Clean `.zip` Archive
To bundle the complete source code without large `node_modules` or build caches:
```bash
# In the project root:
zip -r foodie-bite-app.zip . -x "node_modules/*" ".git/*" "dist/*" ".cache/*"
```

### Option B: Create a `.tar.gz` Archive
```bash
tar --exclude='./node_modules' --exclude='./.git' --exclude='./dist' -czvf foodie-bite-app.tar.gz .
```

### Option C: Extracting the Archive onto a New Machine / Server
```bash
# If you have foodie-bite-app.zip:
unzip foodie-bite-app.zip -d foodie-bite-app
cd foodie-bite-app

# Or if you have foodie-bite-app.tar.gz:
mkdir -p foodie-bite-app && tar -xzvf foodie-bite-app.tar.gz -C foodie-bite-app
cd foodie-bite-app
```

---

## 2. Local Setup & Building

Before deploying, install the dependencies and create a production build:

```bash
# 1. Install dependencies
npm install

# 2. Test TypeScript and linting (0 errors)
npm run lint

# 3. Create production bundle (creates the ./dist folder)
npm run build

# 4. Preview the production build locally
npm run preview
```

---

## 3. Deployment Options

### Option 1: Cloudflare Pages (Free, Instant Edge CDN)
The project is pre-configured with `wrangler.toml`, `.nvmrc` (Node 20), and `_redirects` for full Single-Page Application (SPA) routing.

#### Method A: Direct Upload via Cloudflare Dashboard (Drag & Drop)
> ⚠️ **CRITICAL**: In the Cloudflare Pages "Upload Assets" screen, upload the contents of the **`dist`** folder, **NOT** the root project folder! If you upload the root folder with `package.json` and `src`, the browser cannot compile TypeScript files and you will see a blank white page.

1. Build the production files:
   ```bash
   npm run build
   ```
2. Go to **Cloudflare Dashboard > Workers & Pages > Create > Pages > Upload assets**.
3. Name your project (e.g., `food-bite` or `sri-harivansh`).
4. Drag and drop the **`dist`** folder into the Cloudflare upload window.
5. Click **Deploy site**.

#### Method B: Deploying via Git (GitHub / GitLab)
If you connect your Git repository to Cloudflare Pages:
- **Framework preset**: `Vite`
- **Build command**: `npm run build`
- **Build output directory**: `dist`
- **Root directory**: `/` (or leave blank)
- **Node.js version**: `20` (already set via `.nvmrc`)

#### Method C: Deploy via Wrangler CLI
```bash
# 1. Login to Cloudflare (one-time)
npx wrangler login

# 2. Build and deploy
npm run deploy:cf
```

#### Fixing Blank Screen Issues on Cloudflare:
If you previously saw a blank screen when opening your Cloudflare URL:
1. **Re-download or re-extract the fresh archive**: The previous archive had a Rollup chunking issue (`manualChunks`) that was fixed in the codebase.
2. **Clear Browser Cache & Service Worker**:
   - In Chrome/Firefox/Edge, press `Ctrl + Shift + R` (Windows/Linux) or `Cmd + Shift + R` (Mac) to hard-refresh.
   - Or open DevTools (`F12`), go to **Application > Service Workers**, click **Unregister**, and clear **Storage > Clear site data**.
3. **Verify you deployed `dist`**: Check that the deployed directory contains `index.html`, `assets/`, `_redirects`, and `manifest.webmanifest`.

---

### Option 2: Vercel (1-Command Free Deployment)

```bash
# Install Vercel CLI (optional) and deploy:
npx vercel

# For production deployment:
npx vercel --prod
```

If deploying via GitHub on Vercel Dashboard:
- **Framework Preset**: Vite
- **Root Directory**: `./`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Single Page App Routing**: Add a `vercel.json` rewrite:
```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

---

### Option 3: Netlify (Free Drag-and-Drop or CLI)

```bash
# Build the project first:
npm run build

# Deploy via CLI:
npx netlify deploy --prod --dir=dist
```

For client-side SPA routing on Netlify, create a `public/_redirects` file with:
```text
/*    /index.html   200
```

---

### Option 4: Firebase Hosting (Existing Project Integration)

Since your project is already connected to Firebase project `ai-studio-sriharivanshkitc-7b5cf4c8-0a5e-4744-8398-43be02043227`:

```bash
# 1. Login to Firebase
npx firebase login

# 2. Initialize hosting (if not already done)
npx firebase init hosting
# - Public directory: dist
# - Configure as single-page app: Yes
# - Overwrite index.html: No

# 3. Build & Deploy
npm run build
npx firebase deploy --only hosting
```

---

### Option 5: Self-Hosted Docker / VPS / Nginx

#### Dockerfile
```dockerfile
# Build Stage
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Production Nginx Stage
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

#### `nginx.conf` (Ensures SPA sub-routes like `/menu` and `/admin` work):
```nginx
server {
    listen 80;
    server_name localhost;

    location / {
        root /usr/share/nginx/html;
        index index.html index.htm;
        try_files $uri $uri/ /index.html;
    }
}
```

Run Docker Container:
```bash
docker build -t foodie-bite .
docker run -p 80:80 foodie-bite
```

---

## 4. Key Notes:
- **Zero Paid API Keys Required**: Google Maps navigation uses standard web intent links and iframe embeds.
- **Ambient Music**: Runs completely client-side via Web Audio API with zero external audio streaming or AI token costs.
- **Firebase Auth & Firestore**: Connects securely to your database and authentication instance.
