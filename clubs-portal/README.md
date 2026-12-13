# School Clubs & Extra Courses Portal (`clubs-portal`)

A lightweight, 100% free web portal for parents to register their children for school clubs and extra classes.

## Features
- **Parent Accounts:** Email + password sign-up and login with required parental consent under Kazakhstan's Personal Data Law.
- **3 Languages:** Russian (`РУС`), Kazakh (`ҚАЗ`), and English (`ENG`).
- **Smart Autofill + Multiple Children:** Automatically fills parent name, phone, child name, and class from previous sign-ups, with one-tap sibling chips.
- **Edit & Cancel Own Registrations:** Parents can edit details, switch courses, or cancel (automatically freeing up the seat).
- **Strict Privacy:** Each parent only sees their own account and children's registrations.
- **Admin Dashboard:** Add/edit/hide courses, filter/search all registrations, reset forgotten parent passwords, and **Export to Excel (`.csv`)** with proper UTF-8 Russian & Kazakh characters.
- **Kazakhstan Data Localization Ready:** Stores all data locally on your school server in `data/db.json`.

## Quick Start (Local or School Server)
```bash
cd clubs-portal
cp .env.example .env
# Edit .env and set your real ADMIN_EMAIL and a strong ADMIN_PASSWORD
npm install
npm start
```
Open `http://localhost:5003` (default port `5003`).

## Running 24/7 on Your School Linux Server (e.g. `10.1.13.50`)
With PM2:
```bash
cd ~/material-ticket-platform/clubs-portal
cp .env.example .env
nano .env   # set ADMIN_EMAIL and strong ADMIN_PASSWORD
npm install
pm2 start server.js --name school-clubs
pm2 save
```

## Connecting HTTPS (`https://clubs.ardingly.edu.kz`)
1. Point DNS `clubs.ardingly.edu.kz` to your school's public IP (and add internal Split-DNS `clubs.ardingly.edu.kz -> 10.1.13.50`).
2. Copy `scripts/nginx-clubs.conf` to `/etc/nginx/sites-available/clubs.conf`, enable it, reload Nginx, and obtain a free Let's Encrypt certificate:
   ```bash
   sudo ln -s /etc/nginx/sites-available/clubs.conf /etc/nginx/sites-enabled/clubs.conf
   sudo nginx -t && sudo systemctl reload nginx
   sudo certbot --nginx -d clubs.ardingly.edu.kz
   ```

## Daily Backups
Run manually anytime:
```bash
npm run backup
```
Or add a daily cron job (runs every night at 02:00 AM, keeps last 30 days):
```cron
0 2 * * * /bin/bash /home/service/material-ticket-platform/clubs-portal/scripts/backup.sh >/dev/null 2>&1
```
