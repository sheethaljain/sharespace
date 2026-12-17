# ShareSpace • 23CSPE311

ShareSpace is a MERN stack web application for sharing notes, ideas, PDFs and images publicly or privately using unique access codes, with search, comments, viewer tracking and post management without traditional login.

For online hosting see [DEPLOY.md](DEPLOY.md). The Windows instructions below are for local development.

A college mini-project for finding study resources, sharing files with classmates and discussing posts without registration. The objectives are to practise component composition, connect React to a REST API and enforce permissions where MongoDB data and files are read.

## Windows and VS Code

1. Install Node.js 24 LTS with npm and VS Code. Extract the ZIP fully. In VS Code choose File → Open Folder → ShareSpace-MERN. Use Terminal → New Terminal. Choose **Command Prompt** in the terminal profile dropdown. Run node -v and npm -v.
2. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register). Register, verify your email and sign in. Create a project such as ShareSpace. Under Database or Clusters choose Create, choose the Free tier when offered, select a nearby region and create the cluster. Wait for provisioning.
3. In Security → Database Access (or Database & Network Access → Database Users), add a password-authenticated database user. Give it readWrite on the sharespace database via specific privileges. Save the generated password privately. The Atlas website login is separate.
4. Under Network Access → IP Access List choose Add IP Address → Add Current IP Address and confirm. Update this entry when your public IP changes. Avoid opening access to all addresses.
5. In Clusters choose Connect → Drivers → Node.js and copy the generated URI. Keep the host and query options. Replace the username and password placeholders including angle brackets. Percent-encode reserved characters in the credentials only. See [Atlas connection help](https://www.mongodb.com/docs/atlas/connect-to-database-deployment/).
6. In terminal 1, from the project root, run

~~~bat
cd backend
npm ci
copy .env.example .env
~~~

Open backend/.env in VS Code. Replace only the text after MONGO_URI= with the completed URI. Keep PORT=3000 and DB_NAME=sharespace. Save it locally. Never commit or share this file. In the same terminal run

~~~bat
npm start
~~~

Wait for ShareSpace API ready. Check [health](http://127.0.0.1:3000/api/health) for a true ok value. Startup creates the indexes and collections. No manual import is needed.

7. Open a second terminal at the project root and run

~~~bat
cd frontend
npm ci
npm run dev
~~~

Open [ShareSpace](http://127.0.0.1:5173) or the exact address printed by Vite. Keep both terminals running. Press Ctrl+C in each to stop. Later, repeat only npm start and npm run dev in their respective folders. Keep the same origin, including port and hostname, to retain ownership.

## Architecture and folders

- frontend/index.html loads src/main.jsx. App.jsx owns the display name and hash navigation. components/Home.jsx includes search, cards, My posts and private access. Editor.jsx handles publish and edit. Details.jsx holds files, sharing, comments and viewers. style.css provides responsive layouts.
- frontend/src/api.js sends same-origin fetch requests. vite.config.js proxies /api to Express. No database credentials are sent to React.
- backend/server.js keeps the related Express routes together so a single authorization check covers each post and its subresources. database.js initializes MongoDB through the native driver. middleware/upload.js uses Multer and Node fs. uploads holds the actual files outside the web root.
- backend/test.js runs integration checks. seed.js optionally inserts one public sample if absent. Both folders have npm lockfiles.

## Data model

|Collection|Fields and indexes|
|---|---|
|posts|_id, title, content, authorName, ownerTokenHash, visibility, optional accessCode, attachments (key, name, type, size), createdAt, updatedAt. Unique sparse code and visibility/date and owner/date indexes.|
|comments|_id, postId, userName, comment, createdAt. Indexed by post and date.|
|views|_id, postId, viewerId, viewerName, viewedAt. Unique pair of post and viewer. Repeat visits update the latest time and name.|

The 256-bit localStorage token is the browser identity. One SHA-256 digest identifies owned posts and a separately prefixed digest identifies views. This avoids a redundant ownerId. Changing the name keeps ownership and earlier bylines. Publisher visits count. Private codes use crypto.randomInt and collision retries backed by the unique index.

## REST reference

All paths start with /api. Except health and public listing, api.js supplies X-Owner with the current browser token, even for readers. A private reader also sends X-Grant. Bodies are JSON unless marked multipart.

|Method and path|Input and result|
|---|---|
|GET /health|Database ping|
|GET /posts?q=term|Public posts matching literal text in title, content or author. Omit q for all.|
|GET /mine|Owned posts with counts and any codes|
|POST /posts|Multipart name, title, content, visibility and optional repeated files. Returns id and optional code.|
|POST /access|Six-digit string code and optional id. Returns id and signed grant.|
|GET /posts/:id|Authorized details|
|PATCH /posts/:id|Owner supplies title and content. Files and visibility stay fixed.|
|DELETE /posts/:id|Owner removes the post and related data|
|GET /posts/:id/files/:key|Authorized file bytes|
|GET or POST /posts/:id/comments|List or add with name and comment|
|POST /posts/:id/views|Record name and latest visit for this browser|
|GET /posts/:id/views|Owner reads viewer names and timestamps|

## Demo and tests

In a third terminal inside backend run npm test with the API running. Use a test database because temporary posts appear publicly until cleanup. Optional npm run seed adds a sample without replacing data. The sample has no browser owner. Remove it manually in Atlas if needed. Run npm run build inside frontend to compile the UI. The build alone needs a server forwarding /api.

1. Enter your name. Publish public notes with a small PDF. Find them using the author's name, copy the link and open it in an InPrivate window.
2. Publish a private image. Verify the second profile cannot search for it. Try an incorrect code, then use the correct one. Add a comment and open the file.
3. Refresh the owner's page for updated viewers and comments. Check My posts, edit the content and confirm deletion. Reopen the old link. It should reveal no content.
4. Try a blank title, a fourth file and a file above 10 MB. Resize the browser to a phone width.

## Troubleshooting

- PowerShell blocking npm.ps1 → switch to Command Prompt or use npm.cmd.
- Startup failure → check the .env extension, password encoding, Atlas permissions, cluster availability, IP list and DNS. Restart Express after changes.
- Port in use → stop the conflicting process. If changing the API port, update vite.config.js too and restart both servers.
- Locked out → check the six digits and matching link. After eight failed attempts per IP wait 15 minutes. The Vite proxy can group clients under one IP.
- Missing files → keep backend/uploads with its database. An Atlas backup alone cannot restore attachments.

## Limits and future work

This is a local demo. A loopback link works on the same computer while the servers run. For remote use deploy both parts behind HTTPS on one origin with persistent file storage. Configure trusted proxy handling and shared rate limits before scaling.

Clearing browser storage loses ownership. Anyone with the token can manage those posts. Names are self-reported. Private codes are stored readable for owner retrieval and can be forwarded. Signed grants last one hour or until API restart. These controls are unsuitable for confidential documents. Comments are rendered as React text. File checks cover extension, MIME type, signature and size, with up to three 10 MB files in memory. They do not scan for malware. Avoid opening untrusted files.

Future improvements include account recovery, code rotation, upload scanning, moderation, pagination and cleanup retries. Database and disk writes cannot roll back together, so interruptions can leave orphan records or files. Back up both stores.
