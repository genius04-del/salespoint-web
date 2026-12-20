ADMIN PANEL (admin-1)
=====================
Does not include lib/types.ts, navItems.ts, layout.tsx or dashboard/page.tsx: nothing of yours is overwritten.

BACKEND (salepoint-api)
1. Copy everything in the backend folder into your backend project (same paths).
2. Stop the server, then:
     npx prisma@5.22.0 migrate deploy
     npx prisma@5.22.0 generate
3. On Render, add an environment variable:
     ADMIN_EMAILS = your-login-email@example.com   (comma separated for more than one)
   Redeploy. The first time you log in with that email you become a platform admin.
4. Existing shops stay ACTIVE. NEW registrations are PENDING until you approve them.

FRONTEND (salepoint-pos-web)
1. Copy everything in the frontend folder into the web project (same paths).
2. Log in with your admin email: "Admin panel" appears at the bottom of the sidebar.

HOW IT WORKS
- Pending shop: owner can log in but sees a "Waiting for approval" screen. Nothing else works. Till PIN logins are refused.
- Suspended shop: read-only. Staff can look but cannot sell or change anything. The owner sees your reason in a red banner.
- Admin panel: approve / suspend / reactivate, record a payment (adds 1/6/12/24 months to Paid until), set a date, private notes, usage stats, add or remove helper admins.
- Changes take effect within about 15 seconds.
