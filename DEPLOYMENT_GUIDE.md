# Deployment Sync Guide

## Issue: Changes Not Syncing to Deployed Web Version

If your local changes aren't appearing on your deployed website, follow these steps:

---

## Option 1: Vercel Deployment (Recommended)

### Initial Setup

1. **Install Vercel CLI**
   ```bash
   npm install -g vercel
   ```

2. **Login to Vercel**
   ```bash
   vercel login
   ```

3. **Link Your Project**
   ```bash
   cd c:\Users\Admin\Desktop\Code\Codes\zen-focus-app
   vercel link
   ```

### Deploy Your Changes

**Quick Deploy:**
```bash
vercel
```

**Production Deploy:**
```bash
vercel --prod
```

### Auto-Deploy with Git

1. **Push to GitHub**
   ```bash
   git add .
   git commit -m "Updated music player and fixed sync issues"
   git push origin main
   ```

2. **Vercel will auto-deploy** (if connected to your GitHub repo)

---

## Option 2: Docker Deployment

### Build and Deploy

1. **Build Docker Image**
   ```bash
   docker build -t zen-focus-app .
   ```

2. **Run with Docker Compose**
   ```bash
   docker-compose up -d
   ```

3. **Stop and Restart**
   ```bash
   docker-compose down
   docker-compose up -d --build
   ```

---

## Option 3: Manual Server Deployment

### Using SSH

1. **Connect to your server**
   ```bash
   ssh user@your-server.com
   ```

2. **Navigate to project**
   ```bash
   cd /path/to/zen-focus-app
   ```

3. **Pull latest changes**
   ```bash
   git pull origin main
   npm install
   npm run build
   pm2 restart zen-focus-app
   ```

---

## Environment Variables for Deployment

Make sure your deployment platform has these environment variables set:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xweeptmbycbwnmhlywgo.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

### Where to Set Them:

**Vercel:**
- Project Settings → Environment Variables
- Add both variables
- Redeploy

**Docker:**
- Update `.env.docker` file
- Rebuild container

**Other Platforms:**
- Check platform-specific documentation

---

## Troubleshooting

### Changes Not Appearing

1. **Clear browser cache**
   - Hard refresh: `Ctrl + Shift + R` (Windows) or `Cmd + Shift + R` (Mac)

2. **Check build logs**
   ```bash
   vercel logs
   # or
   docker logs zen-focus-app
   ```

3. **Verify deployment**
   - Check deployment URL
   - Look for build errors

### Music Not Playing on Deployed Site

1. **CORS Issues**
   - Pixabay CDN should work fine
   - If issues persist, download music files and host them yourself

2. **HTTPS Required**
   - Make sure your deployment uses HTTPS
   - HTTP sites may block audio playback

### Supabase Not Working

1. **Check environment variables**
   - Verify `NEXT_PUBLIC_SUPABASE_URL`
   - Verify `NEXT_PUBLIC_SUPABASE_ANON_KEY`

2. **Run database migration**
   - See `SETUP_STORAGE.md`
   - Execute `supabase-migration.sql` in Supabase dashboard

---

## Quick Deployment Checklist

- [ ] Commit all changes locally
- [ ] Push to Git repository (if using)
- [ ] Set environment variables on deployment platform
- [ ] Run database migration in Supabase
- [ ] Deploy/rebuild application
- [ ] Clear browser cache
- [ ] Test deployed site

---

## Recommended Workflow

1. **Develop locally** → Test at `http://localhost:3000`
2. **Commit changes** → `git commit -m "description"`
3. **Push to GitHub** → `git push origin main`
4. **Auto-deploy** → Vercel/Netlify auto-deploys
5. **Verify** → Check deployed URL

---

## Common Deployment Platforms

### Vercel (Easiest)
- Automatic deployments from Git
- Free tier available
- Built-in environment variable management
- **Recommended for Next.js**

### Netlify
- Similar to Vercel
- Good for static sites
- Free tier available

### Railway
- Good for full-stack apps
- Database hosting included
- Free tier available

### DigitalOcean/AWS/Azure
- More control
- Requires more setup
- Better for production at scale

---

## Need Help?

If you're still having issues:

1. Check deployment platform logs
2. Verify all environment variables are set
3. Ensure database migration was run
4. Test locally first (`npm run dev`)
5. Check browser console for errors

---

## Current Project Status

✅ **Local development working** - `npm run dev` at http://localhost:3000
⚠️ **Deployment needs setup** - Follow steps above
📝 **Environment variables required** - See `.env.local` for reference
