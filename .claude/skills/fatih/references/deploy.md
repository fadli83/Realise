# Fatih deploy: GitHub, Netlify, Neon

1. **Repo**: create with the GitHub tools or `gh`; push to `main` only with the user's go-ahead.
2. **Neon** (free Postgres, neon.tech): create project, copy the **non-pooled** connection string.
3. **Netlify**: Add new project, Import from Git, pick the repo. `netlify.toml`:
   ```toml
   [build]
     command = "npm run db:init && npm run build"
   [build.environment]
     NODE_VERSION = "22"
   ```
   `db:init` = `prisma db push && tsx prisma/seed.ts --if-empty` so a new database is created and seeded once, and later deploys never overwrite data.
4. **DATABASE_URL**: Netlify, Project configuration, Environment variables (shown as *Keys and secrets* on some plans), Add a key. Name `DATABASE_URL`, tick *Contains secret values*, use one value for all contexts, paste the string, Add key. Then Deploys, Retry deploy.
5. The user is on a phone and often cannot find these screens. Guide with one tap per message and ask for a screenshot with the value hidden.
6. **Secrets**: the connection string never goes in chat, repo, or Snippet injection. If it was exposed, reset the database password and use the new string.
7. Before publishing a deploy, warn that apps without real login let anyone choose any role.
8. Symptom `P1001 Can't reach database server` in the build log means `DATABASE_URL` is missing or wrong.
9. Skill `netlify-zip-deploy` is for static zips only, not for full apps with a database.
