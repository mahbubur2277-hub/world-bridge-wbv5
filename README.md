WORLD BRIDGE VISA – WBV05

PACKAGE CONTENTS
- index.html: WBV05 application screen
- app.js: customer, visa reporting and integrated finance functions
- styles.css: application styling
- config.js: your existing Supabase connection settings (preserved)
- manifest.webmanifest: installable app metadata
- sw.js: service worker cache
- WBV05_SETUP.sql: one-time Supabase database setup
- README.md: deployment notes

IMPORTANT BEFORE USING FINANCE
1. Back up your Supabase project first.
2. In Supabase Dashboard, open SQL Editor.
3. Run WBV05_SETUP.sql once.
4. Confirm it completes successfully before testing the Finance tab.
5. Do not delete or reset existing customers or visa applications.

CUSTOMER NUMBERING
WBV05 displays the new sequential customer_number as 1, 2, 3, ...
The existing UUID id remains internal and is still used for database relationships.
The SQL adds customer_number to existing customers and assigns numbers to existing rows.

FINANCE
Finance entries are stored in a new Supabase table named finance_transactions.
A transaction can optionally be linked to a customer. General business income and expenses
can be entered without selecting a customer.
Finance reports include monthly/yearly summaries, outstanding amounts, CSV export and
Print / Save PDF through the browser.

GITHUB UPDATE
Upload the files in this folder to the root of your existing world-bridge-wbv5 repository,
replacing matching files. Keep the existing assets folder. Do not upload a second nested
WBV05 folder. Keep config.js as supplied in this package.

After GitHub Pages deploys, open the website and hard refresh (Ctrl+F5). If the app is
installed, close and reopen it after deployment.

SECURITY
- Keep Supabase RLS enabled.
- Never use a service_role key in config.js.
- Test with sample records before entering live financial or customer information.
- The SQL policy grants finance access only to authenticated users whose profiles.role='admin'.
