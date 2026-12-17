# Verification • 17 December 2026

Environment used Linux, Node 24.24, npm 11, temporary MongoDB Community 7.0.24 on loopback, Express, Vite and headless Chromium. No Atlas credentials were used.

|Check|Outcome|
|---|---|
|Install frontend and backend, node --check on JS, Vite build of JSX and CSS|Passed|
|Start API, MongoDB indexes and health via Vite|Passed after placing all processes in one network session. Early health probes received connection refused until Express was ready.|
|npm test in backend|Passed public and private CRUD, invalid ID, file signature rejection, PDF fixture byte retrieval, title search, private isolation, invalid and valid code, owner-only changes, restricted file/comment/view access, comment creation, repeated view deduplication and counts.|
|Two isolated browser profiles with the same display name|Passed private image publish, link with code gate, unlock, image element, literal markup comment, two viewers, edit and confirmed deletion.|
|Public browser flow|Passed publish without files, searches using title, content and name, matching detail URL, My posts and deletion.|
|Responsive checks|1280 px publisher and 375 px reader. No horizontal overflow on the tested mobile private detail and home screens.|
|Additional local checks|Ninth consecutive invalid access request returned 429. After test deletion, posts, comments and views were empty and no attachment bytes remained. Optional seed ran twice without errors.|

The repeatable API suite is included. Browser checks used an external temporary Playwright harness. See README for manual steps. The PDF test used signature-bearing fixture bytes, not a full PDF rendering test.

Unverified areas include Windows and Atlas setup, clipboard permissions, actual phone hardware, JPEG/WebP display, maximum-size boundary cases, heavy traffic, failure recovery and public hosting. This is a classroom demo. See README for security limits.
