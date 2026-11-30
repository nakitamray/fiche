# putting fiche on vercel

the app is a plain next.js project, so vercel builds it with no config file. the only extra work is telling vercel where supabase is, and telling supabase where the site lives so sign-in links come back to the right place.

## 1. import the repo

1. go to [vercel.com/new](https://vercel.com/new) and sign in with github
2. under **import git repository**, pick `fiche` (if it isn't listed, click **adjust github app permissions** and give vercel access to it)
3. vercel notices two apps in the repo (the next.js site and the python worker in `/worker`) and offers to set them up as "services". skip that: click **import single project** on the **app · next.js** row. no `vercel.json` needed
4. leave the defaults: framework **next.js**, root directory `./`, build command `next build`, install command `npm install`
5. **don't deploy yet** — open **environment variables** first

## 2. environment variables

add these two, ticked for **production**, **preview** and **development**:

| name | value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | the project url, from supabase → project settings → api |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | the **publishable** key from the same page (starts `sb_publishable_`) |

both are meant to be public; row level security is what keeps one person's recipes away from another's. never put the `service_role` / secret key here.

optional: `FICHE_WORKER_URL` if the python worker is running somewhere (see step 6).

then click **deploy**. it takes a minute or two. you'll get a url like `https://fiche-xxxx.vercel.app`.

> `NEXT_PUBLIC_` variables are baked in at build time. if you change one later, redeploy (deployments → ⋯ → redeploy) or the site keeps the old value.

## 3. tell supabase about the site

in the supabase dashboard for the project:

1. **authentication → url configuration**
2. **site url**: `https://fiche-xxxx.vercel.app` (your real vercel url)
3. **redirect urls**, add:
   - `https://fiche-xxxx.vercel.app/account`
   - `http://localhost:3000/account` (so local dev still works)
   - `https://*-<your-vercel-username>.vercel.app/**` if you want sign-in to work on preview deployments too
4. save

if you skip this, the magic link sends you back to localhost.

## 4. email

supabase's built-in mailer is for testing: it only delivers to addresses that are members of your supabase organization, and only a few per hour. signing in with your own email is fine. to let anyone else sign in, set up custom smtp under **project settings → authentication → smtp** (resend, postmark, etc.).

## 5. try it

1. open the vercel url. the counter loads with the starter recipes (from your browser, nothing synced yet)
2. click **sign in** at the top right, enter your email, open the link **in the same browser**
3. `/account` should say *your book*. if the account was empty, everything on this device gets uploaded
4. open a recipe, change a weight (the glass cloche drops on), tap the polaroid on the guest check, pick a photo, **log a bake** — the cloche lifts and the photo sits in the plate
5. in supabase, check **table editor → commits** for the new row (the `photo` column holds the storage path) and **storage → bakes** for the picture in a folder named after your user id
6. open the site on your phone, sign in there too: the same table, photos included

## 6. the pdf worker (optional)

vercel runs the next.js app, not the python worker. without it, **print / pdf** and **.typ** on the cookbook page still work; only **typeset pdf** needs the worker. to have it, deploy `/worker` on anything that runs a python web service (render, railway, fly.io):

- start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
- it needs the fonts in `../public/fonts`, so deploy the whole repo with `worker` as the working directory
- set `FICHE_WORKER_URL` on vercel to the worker's url and redeploy (the app calls it from its own server, so the worker needs no cors setup)

## when something's off

| what you see | why |
| --- | --- |
| top right never says *sign in* | the env vars weren't set when it built — add them, redeploy |
| the email link opens localhost | site url / redirect urls in step 3 |
| *not saved* at the top right | hover it for the error; usually the migrations weren't run on that project |
| photo says "new row violates row-level security" | signed out mid-session, or the `bakes` bucket/policies from `0002_photos.sql` are missing |
| photos show on one device but not another | that photo was taken while signed out; it uploads the next time that device syncs |
