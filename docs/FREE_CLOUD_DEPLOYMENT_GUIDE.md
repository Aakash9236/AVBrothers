# AV Brothers — 24×7 Free Cloud Deployment Guide (0₹ Hosting)

Jisko aap link bhejenge unhe **GitHub ya coding ki bilkul zarurat nahi** — unhe sirf ek normal `https://...vercel.app` link milega.

---

## Step 1: Free PostgreSQL Database (Neon — 0₹)
1. Go to **https://neon.tech** → Sign up (Free) → **Create Project** (`av-brothers`).
2. Copy the **Connection String** (`postgresql://...sslmode=require`).

---

## Step 2: Push Code to Your GitHub Repo (Sirf 1 Baar)
*(Sirf aapko deploy karne ke liye; aapke clients/friends ko GitHub ki zarurat nahi.)*
```bash
git init
git add .
git commit -m "AV Brothers production ready"
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/av-brothers.git
git push -u origin main
```

---

## Step 3: Free Backend Hosting (Render — 0₹)
1. Go to **https://render.com** → **New +** → **Blueprint** (or **Web Service**).
2. Connect your GitHub repo (it will automatically read `render.yaml`).
3. Add Environment Variable:
   - `DATABASE_URL` = your Neon connection string from Step 1.
4. Click **Deploy**. Render will run `prisma migrate deploy` and start your NestJS API.
5. Copy your Render URL, e.g. `https://av-brothers-backend.onrender.com`.
6. *(Optional)* In Render Shell, run `cd apps/backend && npx prisma db seed` once to load sample products, categories, and admin login (`admin@avbrand.com` / `Admin@123456`).

---

## Step 4: Free Storefront & Admin Hosting (Vercel — 0₹)
1. Go to **https://vercel.com** → **Add New Project** → Select your GitHub repo.
2. **Storefront Project**:
   - **Root Directory**: `apps/storefront`
   - **Environment Variable**: `BACKEND_ORIGIN` = `https://av-brothers-backend.onrender.com`
   - Click **Deploy** → You get `https://av-brothers.vercel.app`!
3. **Admin Project** (optional second project on Vercel):
   - **Root Directory**: `apps/admin`
   - **Environment Variable**: `BACKEND_ORIGIN` = `https://av-brothers-backend.onrender.com`
   - Click **Deploy** → You get `https://av-brothers-admin.vercel.app`!

---

## Done!
Ab aap kisi ko bhi `https://av-brothers.vercel.app` WhatsApp/Email par bhej sakte hain — woh sirf click karke poora Storefront + Cart + Checkout + Billing Breakdown dekh sakte hain (PC band hone par bhi 24×7 chalega).
