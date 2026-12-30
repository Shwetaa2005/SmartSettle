# SmartSettle
 
**Real-time, offline-capable group expense sharing with simplified debt settlement.**
 
SmartSettle lets a group log shared trip expenses, see who owes whom, and settle up with fewer payments. Members sign in with Google, the trip host approves who gets in, and payments are confirmed by the person receiving the money.
 
**Live app:** https://smartsettlee.vercel.app
 
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=nodedotjs&logoColor=white)
![React](https://img.shields.io/badge/React-Vite-61DAFB?logo=react&logoColor=black)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)
![Socket.io](https://img.shields.io/badge/Socket.io-Realtime-010101?logo=socketdotio&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Auth-FFCA28?logo=firebase&logoColor=black)
![PWA](https://img.shields.io/badge/PWA-Installable-5A0FC8?logo=pwa&logoColor=white)

**Application Preview**

<p align="center">
  <img src="screenshots/Desktop-dashboard1.png" width="49%" alt="Desktop Dashboard"/>
  <img src="screenshots/Desktop-dashboard2.png" width="49%" alt="Desktop Dashbaord"/>
</p>

<p align="center">
  <img src="screenshots/Mobile-dashboard.jpeg" width="30%" alt="Mobile Dashboard"/>
  <img src="screenshots/Mobile-expenses.jpeg" width="30%" alt="Mobile Expenses"/>
  <img src="screenshots/Mobile-balances.jpeg" width="30%" alt="Mobile Settlements"/>
</p>

 
## Features
 
**Trips and people**
- Google sign-in, with a **My Trips** list for switching between trips
- Invite by code, link or QR code
- New members need **host approval**; one participant per Google account in each trip
- **Guests**: the host can add people who don't use the app, and later link them to an account
- Host controls: remove and unblock members, delete expenses, change the trip code
 
**Expenses**
- Choose who paid and who shares each expense (split equally among those chosen)
- Edit your own expenses, with a visible note of what changed
- "Added by" on each expense
- Live updates for everyone over WebSockets
 
**Settling up**
- Debt simplification to at most **N − 1** payments
- A "Why do you get / owe this?" breakdown of your share of each expense
- Payer marks as paid, receiver confirms or rejects
- Payments from guests are recorded by the receiver or host
- Copy a member's UPI ID; share the payment summary on WhatsApp
 
**Offline and mobile**
- Add expenses offline; they sync when the app is next open and connected
- Installable PWA with a responsive layout
 
---
 
## Tech Stack
 
| Layer | Technologies |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS, socket.io-client, qrcode.react |
| Backend | Node.js, Express, Socket.io |
| Database | MongoDB with Mongoose |
| Authentication | Firebase Authentication (Google), firebase-admin |
| Offline / PWA | `localStorage` outbox, Workbox via `vite-plugin-pwa` |
| Hosting | Vercel (frontend), Render (backend), MongoDB Atlas |
 
---
 
## Design Decisions
 
### Offline sync: an outbox with an idempotent server
 
1. Every expense gets a unique `expenseId` on the device.
2. It is written to a queue first, then shown in the UI and sent.
3. It leaves the queue **only after the server acknowledges it**.
4. The server inserts it with an atomic update that matches only if the `expenseId` is new.
 
The client may send an expense more than once, but it is stored once.
 
### Security
 
- REST requests and socket connections carry a Firebase ID token, verified on the server.
- Trip data and actions are limited to approved members.
- Only the payer can mark a payment as paid, and only the receiver can confirm it (the host acts for guests).
- Account IDs and emails are not sent to other members; only the host sees emails when managing the trip.
- Deleted expenses and earlier values of edited ones are kept in the database.
 
### Settlement algorithm
 
In `backend/utils/settlementEngine.js`:
 
1. Credit each payer and debit each participant in the split.
2. Separate debtors from creditors, ignoring amounts below ₹0.01.
3. Sort both by amount, largest first.
4. Repeatedly match the largest debtor with the largest creditor.
 
This runs in **O(N log N)** after balances are computed and gives at most **N − 1** payments. It is a greedy method, so it does not always find the smallest possible number of payments.
 
Confirmed payments are stored as expenses marked `isSettlement`, so balances update automatically.
 
---
 
## Project Structure
 
```
backend/
├── controllers/tripController.js
├── middleware/auth.js            # Token verification
├── models/                       # Trip.js, Expense.js
├── routes/tripRoutes.js
├── utils/
│   ├── access.js                 # Membership and data filtering
│   └── settlementEngine.js
├── server.js                     # Express + Socket.io
└── testAlgorithm.js
 
frontend/
├── public/                       # PWA icons
└── src/
    ├── components/
    │   ├── AuthGate, MyTrips, Onboarding, WaitingRoom
    │   ├── Dashboard             # The trip screen
    │   ├── Balances              # Payments and breakdown
    │   ├── PeoplePanel, PendingMembers, InviteModal, UpiEditor
    │   ├── ExpenseModal, EditExpense, PendingSettlementModal
    │   └── dialog, ui, format
    ├── hooks/useSmartSettle.js   # Socket and sync logic
    ├── utils/                    # api.js, offlineStorage.js
    ├── firebase.js
    ├── App.jsx
    └── main.jsx
```
 
---
 
## Getting Started
 
### Prerequisites
 
- Node.js (a current LTS release)
- MongoDB, local or Atlas
- A Firebase project with **Google** sign-in enabled
 
### Backend
 
```bash
cd backend
npm install
node server.js
```
 
`backend/.env`:
 
```env
MONGO_URI=mongodb://localhost:27017/smartsettle
PORT=5000
FIREBASE_PROJECT_ID=your-project-id
```
 
### Frontend
 
```bash
cd frontend
npm install
npm run dev
```
 
`frontend/.env`:
 
```env
VITE_BACKEND_URL=http://localhost:5000
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_APP_ID=...
```
 
To test the PWA, run `npm run build && npm run preview`. For deployment, add your domain to Firebase's authorized domains. Never commit `.env` files.
 
---
 
## API Reference
 
Base URL: `/api`. All `/trips` routes need `Authorization: Bearer <Firebase ID token>`.
 
| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/health` | Health check |
| GET / POST | `/trips` | List my trips / create a trip |
| GET | `/trips/:tripId` | Trip details and settlements |
| POST | `/trips/:tripId/join` | Request to join |
| GET | `/trips/:tripId/status` | Approval status |
| PUT | `/trips/:tripId/upi` | Update my UPI ID |
| PUT | `/trips/:tripId/expenses/:expenseId` | Edit my expense |
 
**Host only**
 
| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/trips/:tripId/requests` | Pending requests |
| POST | `/trips/:tripId/requests/:requestId` | Approve, decline or link to a guest |
| GET | `/trips/:tripId/manage` | Members, expenses and removed people |
| POST | `/trips/:tripId/guests` | Add a guest |
| DELETE | `/trips/:tripId/members/:memberId` | Remove a member or guest |
| POST | `/trips/:tripId/blocked/:memberId` | Unblock a member |
| DELETE | `/trips/:tripId/expenses/:expenseId` | Delete an expense |
| POST | `/trips/:tripId/code` | Change the trip code |
 
---
 
## Socket.io Events
 
| Client → Server | Purpose |
| --- | --- |
| `join_trip` | Join the trip room and receive current state |
| `add_expense` | Add an expense (acknowledged, deduplicated) |
| `initiate_settlement` | Mark a payment as sent |
| `confirm_settlement` / `reject_settlement` | Answer a payment |
| `record_payment` | Record a guest's payment |
 
| Server → Client | Purpose |
| --- | --- |
| `participants_updated` | Participant list changed |
| `expense_updated` | Expenses and settlements changed |
| `settlement_requests_updated` | Payment requests changed |
| `settlement_confirmed_sync` / `settlement_rejected_sync` | Payment answered |
| `removed` | You were removed from the trip |
 
---
 
## Future Improvements

- Offline support for payments and edits (currently only adding expenses works offline)
- Custom unequal splits
- Store money in paise to avoid rounding differences
- Push notifications
 
---
 
## Author
 
**Shweta Wadkar**

 
