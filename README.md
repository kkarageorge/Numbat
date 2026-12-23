# Numbat Cash Flow

Kostas's cash flow forecast tool for the Petrelis Group.

- How people open it: **only through the Osprey Reporting Portal**, menu item "Cash Flow Assumptions" (Income & Cashflow), which loads `?embed=1`. Do not hand out the standalone link.
- The plain address, https://kkarageorge.github.io/Numbat/, only shows a page that points to Osprey.
- Test mode: add `?test=1` (`?embed=1&test=1` for the Osprey look). It shows real data under a yellow TEST MODE label; saves run through the real database functions and are then undone, so nothing is kept. A copy on localhost is always in test mode.
- Overview: the official Power BI cash flow page (report "2 - Income Tracking and Cashflow", page Cashflow Forecast), embedded with the viewer's own Microsoft sign-in, plus a "Refresh Power BI" button that reloads the Petrelis Model.
- Inputs and assumptions: the spending budget editor and the property sale scenarios.
- Sign-in: Microsoft (Petrelis tenant), Entra app "Petrelis Group Reporting Portal".
- Data: Supabase (Petrelis project). The page holds no database key. It sends the viewer's Microsoft token to the edge function `numbat`, which checks it and calls the database functions `numbat_load`, `numbat_save`, `numbat_mark_reviewed`, `numbat_vlog`, `numbat_check` and the `numbat_scenario*` functions. Only people on `public.numbat_access` can read or save. The SQL lives in the petrelis-reporting repo (`supabase/migrations`, edge function in `supabase/functions/numbat`).
- Release: push to main (GitHub Pages). Raise `CACHE` in `sw.js` on every release. Roll back with `git revert`, raise `CACHE` again, push.
- Maintenance guide: read `Documentation/10-numbat-cash-flow.md` in the private petrelis-reporting repo before changing anything. This repo is public: no keys, figures or private details here.
