# World Bridge Visa – WBV5 App Starter

This is the first installable PWA application folder for Windows and Android. It is a working UI starter for Admin sign-in, customer records, dashboard counts, and application overview. It is not yet a production-ready complete system.

## Required setup
1. Open `config.js`.
2. Replace `SUPABASE_URL` with the Project URL from Supabase Project Settings → API.
3. Replace `SUPABASE_ANON_KEY` with the anon/publishable key from the same page.
4. Never use the `service_role` key or database password in this app.
5. Host the folder on an HTTPS static host (for example, a private deployment). PWA installation and service workers require HTTPS (localhost is allowed for development).

## Run locally for a quick preview
Use a local web server; opening index.html directly as a file will not support service workers correctly. For example, with Python installed:
`python -m http.server 8000`
Then open `http://localhost:8000`.

## Install
- Windows: open the HTTPS app URL in Edge or Chrome, then use the browser's Install app option.
- Android: open the HTTPS app URL in Chrome, tap the browser menu, then Install app / Add to Home screen.

## Important security and completeness notes
- The app uses Supabase Auth and the existing `profiles` admin role.
- Existing SQL policies currently permit customer-table operations only to admins.
- The app does not yet implement offline customer write-queue/sync conflict handling, private Storage bucket policies, document uploads, device approval enforcement, scheduled backups, PDF reports, or multi-recipient WhatsApp workflows. Those must be implemented and tested before real customer data is entered.
- The WhatsApp link opens a customer chat with a pre-filled message; the user sends it manually. The configured business contact number is 07824604257.
- Do not enter real passport, financial, or other sensitive customer documents until the missing security and storage work is completed.


## Updated customer saving
Customer contact details are saved in `customers`; visa case details are saved separately in `visa_applications`. The first version of this UI supports one current application per customer. WhatsApp opens a pre-filled chat to the customer's own WhatsApp number; the message is sent manually from the WhatsApp account signed in on that device.
