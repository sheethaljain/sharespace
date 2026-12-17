# Publish ShareSpace from Windows

This copy uses one Render Free Node web service and a separate Atlas database. Local development still uses disk uploads. The hosted server stores new files as individual binary documents in the attachments collection. Your original database, browser identity, posts and files stay local to the old setup. Use the deployed URL consistently for ownership.

## GitHub

1. Extract the ZIP to a fresh folder. Open the folder containing render.yaml in VS Code. Keep your original project and .env separate.
2. Open Source Control and choose Publish to GitHub. Sign in, select a private repository named ShareSpace-MERN and include the source, lockfiles, .gitignore and render.yaml. If VS Code asks you to initialize a repository first, initialize it, stage the files, commit and choose Publish Branch. Verify that .env, node_modules, uploads other than .gitkeep and dist are absent.
3. Confirm render.yaml appears at the top level on GitHub. A private repository can still power a public website.

## Atlas and Render

1. In Atlas create a dedicated database user with readWrite on sharespace_live only. Generate a fresh password, especially if a previous password was visible in a screenshot. Keep this credential out of chat and GitHub.
2. Copy the Atlas Node driver URI and fill in that user's credentials locally. Encode reserved characters in the credentials. Keep the default authentication database and leave the database path empty. The blueprint sets DB_NAME.
3. In https://dashboard.render.com choose New → Blueprint. Connect GitHub, grant access to this repository, select it and review render.yaml. Confirm a single Free web service. Enter the completed URI only in the MONGO_URI secret field and apply the blueprint.
4. Open the web service's Connect → Outbound panel. Add the listed outbound IP ranges to Atlas Network Access for this project. Avoid allowing the entire internet. If startup failed while adding IP ranges, use Manual Deploy → Deploy latest commit.
5. Open the assigned HTTPS URL and its /api/health path. Confirm the health response contains ok set to true. Publish a small test file and open it again after a restart. Use the HTTPS URL for sharing instead of localhost.

## Operating limits

Free instances can sleep. Redeploying clears one-hour private access grants, so readers may have to enter codes again. Monitor Atlas storage and transfer limits. Anyone with the site URL can post, and uploads consume database space. Keep the demo small, avoid sensitive data and add moderation, file scanning and quotas before broad distribution. If the database fills, remove unneeded hosted posts as their owner.

## Verification

With MongoDB driver 7.10.1, the production build, Express-served HTML, health ping, private and public API tests, attachment retrieval and deletion passed using a temporary local MongoDB instance. No live Render or Atlas deployment was used for those checks.
