# School Visitor Check-In & Reception Portal (`visitor-portal`)

A lightweight, free, self-hosted visitor registration and reception readiness system for schools in Kazakhstan (RU / KK / EN).

## How the Workflow Works
1. **Guest arrives at the entrance** (scans a QR code on their phone or uses a reception tablet):
   - Enters Full Name & Phone Number.
   - **Returning Visitor Autofill:** Automatically fills saved info on their phone, OR on a shared reception tablet they enter their Name + Phone and tap **"Autofill from Past Visit"** (privacy-safe: requires BOTH name and phone to match).
   - Selects **Parent / Guardian** (adds Child's Name, Class, Relationship) OR **Guest / Visitor** (adds Visitor Type & Organization).
   - Chooses the **Department**, optional **Person to Meet**, and **Reason for Visit**.
   - Receives a **Live Digital Visitor Pass (`VIS-0001`)** that updates automatically every 4 seconds.
2. **Registration Office & Department Readiness:**
   - Reception sees the guest immediately (with an optional audio chime and a **"Returning Visitor"** badge if they've visited before).
   - Reception clicks **Ask Dept / Checking** (`checking`) or directly checks with the department.
   - Department staff (if logged in) can click **Department Ready** (`dept_ready`) with room/notes — or Reception can directly enter **Meeting Room** & **Badge #** and click **Ready — Issue Pass** (`approved`).
   - The visitor's phone immediately turns **Green ("Ready — Please Proceed!")** with their room and badge number.
   - When the visitor leaves, Reception clicks **Check Out** (`checked_out`) to log exact exit time.
3. **Security Log & Excel Export:**
   - Reception/Admin can filter by Today/All Dates, Status, Department, or Search, and download the complete log to **Excel (`.csv` with UTF-8 BOM)**.

## Quick Start (Local or School Server)
```bash
cd visitor-portal
cp .env.example .env
# Edit .env and set strong ADMIN_PASSWORD and RECEPTION_PASSWORD
npm install
npm start
```
Open `http://localhost:5004` (default port `5004`).

## Running 24/7 on Your School Linux Server (`10.1.13.50`)
```bash
cd ~/material-ticket-platform/visitor-portal
cp .env.example .env
nano .env
npm install
pm2 start server.js --name school-visitors
pm2 save
```

## Daily Backups
```bash
npm run backup
```
Add to crontab (`0 2 * * * /bin/bash /home/service/material-ticket-platform/visitor-portal/scripts/backup.sh >/dev/null 2>&1`) to back up automatically every night at 02:00 AM.
