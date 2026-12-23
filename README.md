# Numbat Cash Flow

Kostas's cash flow forecast tool for the Petrelis Group, as an installable web app.

- Site: https://kkarageorge.github.io/Numbat/
- Overview: the official Power BI cash flow page (report "2 - Income Tracking and Cashflow", page Cashflow Forecast), embedded with the viewer's own Microsoft sign-in, plus a "Refresh Power BI" button that reloads the Petrelis Model.
- Inputs and assumptions: the spending budget editor and the property sale scenarios.
- Sign-in: Microsoft (Petrelis tenant), Entra app "Petrelis Group Reporting Portal".
- Data: Supabase (Petrelis project). The page holds no database key. It sends the viewer's Microsoft token to the edge function `numbat`, which checks it and calls the database functions `numbat_load`, `numbat_save`, `numbat_mark_reviewed`, `numbat_vlog`, `numbat_check` and the `numbat_scenario*` functions. Only people on `public.numbat_access` can read or save. The SQL lives in the petrelis-reporting repo (`supabase/migrations`, edge function in `supabase/functions/numbat`).
- Install: open the site in Edge or Chrome and choose Install app (or the "Install as app" button).
- Release: push to main (GitHub Pages). Raise `CACHE` in `sw.js` on every release. Roll back with `git revert`, raise `CACHE` again, push.
- Maintenance guide: read `Documentation/10-numbat-cash-flow.md` in the private petrelis-reporting repo before changing anything. This repo is public: no keys, figures or private details here.
