# UPDATED WBV5

This package keeps the existing WBV5 login, customer management, dashboard and Supabase data connection, and adds a Reports tab.

## Reporting features
- Filter applications by country and status.
- Filter by date range using file opening, submission or decision date.
- View totals for applications, success, on-process and refused cases.
- Export filtered records as CSV (opens in Excel).
- Print the report or choose Save as PDF in the browser print dialog.

## Deploy
Upload the contents of this folder together to your existing HTTPS hosting location, replacing the previous WBV5 files. Keep `config.js` unchanged unless your Supabase project credentials have changed. Do not share the publishable key publicly beyond its intended client-side use; never put a service-role key in this app.

## Important
Reports read every related visa application returned by the existing Supabase relationship. The existing customer editing screen continues to edit the first/current application as before. Test with non-sensitive sample records before relying on reports. PDF export uses the browser print dialog; CSV is Excel-compatible.
