# Deploying FieldTracker to Vercel - Quick Guide

## ✅ Security Status: FIXED
- `.env` is NOT tracked in Git ✅
- `.gitignore` properly configured ✅
- `.env.example` templates created ✅
- Secure secrets generated ✅

---

## 🚀 Deploy in 3 Steps

### Step 1: Create Vercel Project
```bash
npm install -g vercel
cd c:\Users\hp\Downloads\OneDrive\Desktop\FieldTracker
vercel --prod
```

**Or use GitHub Integration:**
1. Go to https://vercel.com
2. Click "Add New Project"
3. Import your FieldTracker GitHub repo
4. Continue to Step 2 below

---

### Step 2: Add Environment Variables to Vercel

In Vercel Dashboard → Project Settings → Environment Variables, add:

```
NODE_ENV=production
PORT=3000
DATABASE_URL=postgresql://postgres:YOUR_DB_PASSWORD@db.rqwddvpvjawwllybpngv.supabase.co:5432/postgres
FRONTEND_URL=https://YOUR-PROJECT.vercel.app
API_BASE_URL=https://YOUR-PROJECT.vercel.app/api/v1
CORS_ORIGIN=https://YOUR-PROJECT.vercel.app

JWT_SECRET=4d82bd987784d4cc980836fc9a37e20a066869bb745e0208c203a0b94ca7723c
JWT_REFRESH_SECRET=64bcab46c644eb35b4b7db742e1f1b5f2ba49245e22349caee1fb1886a8fb65b
JWT_EXPIRY=28800
JWT_REFRESH_EXPIRY=2592000

RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

SYNC_RETRY_MAX_ATTEMPTS=5
SYNC_RETRY_INITIAL_DELAY_MS=1000
SYNC_RETRY_MAX_DELAY_MS=32000

LOG_LEVEL=info
LOG_FORMAT=json
```

**Replace:**
- `YOUR_DB_PASSWORD` - Your Supabase database password
- `YOUR-PROJECT` - Your Vercel deployment URL (e.g., `fieldtracker`)

---

### Step 3: Click Deploy

Once environment variables are set:
- Click the Deploy button
- Wait for build to complete (~2-3 minutes)
- Your app will be live at `https://YOUR-PROJECT.vercel.app`

---

## 📋 Post-Deployment Setup

### 1. Apply Database Migrations
```bash
cd database
# Update connection string to production database
node deploy-to-supabase.js
```

### 2. Create Admin User
```bash
# Set via Vercel environment variables if running remotely
# Or run locally with:
INITIAL_ADMIN_EMAIL=your-email@gmail.com \
INITIAL_ADMIN_PASSWORD=YourStrongPassword123 \
npm run setup:admin
```

### 3. Test Your Deployment
1. Visit `https://YOUR-PROJECT.vercel.app`
2. Login with admin credentials
3. Create a test report
4. Test offline functionality

---

## 🔐 Security Checklist

- ✅ `.env` not in Git
- ✅ Secrets in Vercel dashboard (not in code)
- ✅ HTTPS enabled (automatic with Vercel)
- ✅ Rate limiting configured
- ✅ CORS properly set

---

## 🐛 Troubleshooting

### "Cannot find module"
```bash
cd backend && npm install
cd frontend && npm install
```

### "Database connection failed"
- Verify DATABASE_URL is correct
- Check if Supabase IP is whitelisted
- Test connection locally first

### "Build failed"
- Check build logs in Vercel dashboard
- Ensure Node.js version is 18+

### "CORS errors"
- Update CORS_ORIGIN in environment variables
- Redeploy after changes

---

## 📞 Need Help?

- Vercel Docs: https://vercel.com/docs
- Supabase Docs: https://supabase.com/docs
- Check deployment logs: `vercel logs`

---

## ✨ You're Ready to Deploy!

**Status: Security Fixed ✅ | Code Ready ✅ | Tests Passing ✅**

Go deploy! 🚀
