const express = require("express");
const crypto = require("node:crypto");
const { ObjectId } = require("mongodb");
const { rateLimit } = require("express-rate-limit");
const initialize = require("./database");
const files = require("./middleware/upload");
const app = express();
const hosted = process.env.NODE_ENV === "production";
if (process.env.RENDER === "true") app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    res.set("X-Content-Type-Options", "nosniff");
    next();
});
app.use(express.json({ limit: "64kb" }));
function check(ok, message = "Post unavailable.", status = 404) {
    if (!ok) throw Object.assign(new Error(message), { status });
}
function field(value, max) {
    check(
        typeof value === "string" && value.trim() && value.trim().length <= max,
        "Check required fields and lengths.",
        400,
    );
    return value.trim();
}
function hash(value) {
    return crypto.createHash("sha256").update(value).digest("hex");
}
function identity(req, res, next) {
    const token = req.get("X-Owner") || "";
    check(/^[a-f0-9]{64}$/.test(token), "Browser identity required.", 401);
    req.owner = hash(token);
    req.viewer = hash("viewer/" + token);
    next();
}
const secret = crypto.randomBytes(32);
function sign(post, expires) {
    return crypto
        .createHmac("sha256", secret)
        .update([post._id, post.accessCode, expires].join("/"))
        .digest("hex");
}
function authorized(req, post) {
    if (post.visibility === "public" || post.ownerTokenHash === req.owner)
        return true;
    const [expires, signature] = (req.get("X-Grant") || "").split(".");
    return Number(expires) > Date.now() && signature === sign(post, expires);
}
const projection = { ownerTokenHash: 0, accessCode: 0 };
async function start() {
    const { db, posts, comments, views } = await initialize();
    if (hosted) {
        files.useDatabase(db);
        app.use(express.static(require("node:path").join(__dirname, "../frontend/dist")));
        const writeLimit = rateLimit({ windowMs: 600000, limit: 15,
            message: { error: "Posting limit reached. Try again later." } });
        app.post("/api/posts", writeLimit);
        app.post("/api/posts/:id/comments", writeLimit);
    }
    app.get("/api/health", async (req, res) => {
        await db.command({ ping: 1 });
        res.json({ ok: true });
    });
    app.get("/api/posts", async (req, res) => {
        const query = { visibility: "public" };
        if (req.query.q) {
            const term = field(req.query.q, 100).replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&",
            );
            query.$or = ["title", "content", "authorName"].map((key) => ({
                [key]: new RegExp(term, "i"),
            }));
        }
        res.json(
            await posts
                .find(query, { projection })
                .sort({ createdAt: -1 })
                .toArray(),
        );
    });
    app.use("/api", identity);
    app.post(
        "/api/access",
        rateLimit({
            windowMs: 900000,
            limit: 8,
            skipSuccessfulRequests: true,
            handler: (req, res) =>
                res
                    .status(429)
                    .json({
                        error: "Too many attempts. Try again in 15 minutes.",
                    }),
        }),
        async (req, res) => {
            const { code, id } = req.body || {};
            check(typeof code === "string" && /^\d{6}$/.test(code));
            const query = { visibility: "private", accessCode: code };
            if (id) {
                check(typeof id === "string" && ObjectId.isValid(id));
                query._id = new ObjectId(id);
            }
            const post = await posts.findOne(query);
            check(post);
            const expires = Date.now() + 3600000;
            res.json({
                id: post._id,
                grant: expires + "." + sign(post, expires),
            });
        },
    );
    app.get("/api/mine", async (req, res) => {
        const list = await posts
            .find(
                { ownerTokenHash: req.owner },
                { projection: { ownerTokenHash: 0 } },
            )
            .sort({ createdAt: -1 })
            .toArray();
        for (const collection of [views, comments]) {
            const counts = await collection
                .aggregate([
                    { $match: { postId: { $in: list.map((p) => p._id) } } },
                    { $group: { _id: "$postId", count: { $sum: 1 } } },
                ])
                .toArray();
            for (const p of list)
                p[collection.collectionName] =
                    counts.find((c) => c._id.equals(p._id))?.count || 0;
        }
        res.json(list);
    });
    function content(body) {
        return {
            title: field(body.title, 120),
            content: field(body.content, 10000),
            updatedAt: new Date(),
        };
    }
    app.post("/api/posts", files.upload, async (req, res) => {
        const visibility = req.body?.visibility;
        check(
            ["public", "private"].includes(visibility),
            "Choose a sharing type.",
            400,
        );
        const post = {
            ...content(req.body),
            authorName: field(req.body.name, 50),
            ownerTokenHash: req.owner,
            visibility,
            createdAt: new Date(),
        };
        post.attachments = await files.save(req.files || []);
        try {
            for (let attempt = 0; attempt < 12; attempt++) {
                if (visibility === "private")
                    post.accessCode = String(crypto.randomInt(100000, 1000000));
                try {
                    await posts.insertOne(post);
                    return res
                        .status(201)
                        .json({ id: post._id, code: post.accessCode });
                } catch (error) {
                    if (error.code !== 11000) throw error;
                }
            }
            throw new Error("Code allocation failed");
        } catch (error) {
            await files.remove(post.attachments);
            throw error;
        }
    });
    const base = "/api/posts/:id";
    app.use(base, async (req, res, next) => {
        check(ObjectId.isValid(req.params.id), "Invalid post ID.", 400);
        const post = await posts.findOne({ _id: new ObjectId(req.params.id) });
        check(post && authorized(req, post));
        req.post = post;
        req.isOwner = post.ownerTokenHash === req.owner;
        next();
    });
    function owner(req, res, next) {
        check(req.isOwner, "Owner access required.", 403);
        next();
    }
    app.get(base, (req, res) => {
        const { ownerTokenHash, accessCode, ...post } = req.post;
        if (req.isOwner) post.accessCode = accessCode;
        res.json({ ...post, mine: req.isOwner });
    });
    app.patch(base, owner, async (req, res) => {
        const result = await posts.updateOne(
            { _id: req.post._id, ownerTokenHash: req.owner },
            { $set: content(req.body || {}) },
        );
        check(result.matchedCount);
        res.json({ ok: true });
    });
    app.delete(base, owner, async (req, res) => {
        const postId = req.post._id;
        check(
            (await posts.deleteOne({ _id: postId, ownerTokenHash: req.owner }))
                .deletedCount,
        );
        await Promise.all([
            comments.deleteMany({ postId }),
            views.deleteMany({ postId }),
            files.remove(req.post.attachments),
        ]);
        res.json({ ok: true });
    });
    app.get(base + "/files/:key", async (req, res) => {
        const file = req.post.attachments.find((f) => f.key === req.params.key);
        check(file);
        if (hosted) {
            const bytes = await files.read(file.key);
            check(bytes);
            return res.type(file.type).send(bytes);
        }
        res.type(file.type).sendFile(file.key, {
            root: files.folder,
            cacheControl: false,
        });
    });
    // Recheck after writes in case the owner deleted the post concurrently.
    async function confirmPost(postId, collection) {
        if (
            !(await posts.findOne({ _id: postId }, { projection: { _id: 1 } }))
        ) {
            await collection.deleteMany({ postId });
            check(false);
        }
    }
    app.get(base + "/comments", async (req, res) =>
        res.json(
            await comments
                .find({ postId: req.post._id })
                .sort({ createdAt: 1 })
                .toArray(),
        ),
    );
    app.post(base + "/comments", async (req, res) => {
        const item = {
            postId: req.post._id,
            userName: field(req.body?.name, 50),
            comment: field(req.body?.comment, 1000),
            createdAt: new Date(),
        };
        await comments.insertOne(item);
        await confirmPost(item.postId, comments);
        res.status(201).json(item);
    });
    app.post(base + "/views", async (req, res) => {
        const postId = req.post._id;
        await views.updateOne(
            { postId, viewerId: req.viewer },
            {
                $set: {
                    viewerName: field(req.body?.name, 50),
                    viewedAt: new Date(),
                },
            },
            { upsert: true },
        );
        await confirmPost(postId, views);
        res.json({ ok: true });
    });
    app.get(base + "/views", owner, async (req, res) =>
        res.json(
            await views
                .find({ postId: req.post._id }, { projection: { viewerId: 0 } })
                .sort({ viewedAt: -1 })
                .toArray(),
        ),
    );
    app.use((err, req, res, next) => {
        if (res.headersSent) return next(err);
        const upload = err.name === "MulterError";
        const status = upload ? 400 : err.status || 500;
        res.status(status).json({
            error: upload
                ? "Upload up to three files, 10 MB each."
                : status >= 500
                  ? "Server or database error."
                  : err.type
                    ? "Invalid request."
                    : err.message,
        });
    });
    app.listen(process.env.PORT || 3000, hosted ? "0.0.0.0" : "127.0.0.1", () =>
        console.log("ShareSpace API ready"),
    );
}
// Only log fixed messages. Driver errors can contain connection details.
function startupProblem(error) {
    if (!process.env.MONGO_URI?.trim()) return "Missing MONGO_URI in Environment.";
    if (error.name === "MongoParseError" || error.code === "ERR_INVALID_URL")
        return "Invalid MONGO_URI. Paste only the Atlas URI and encode reserved password characters.";
    if (error.code === 18 || /bad auth|authentication failed/i.test(error.message))
        return "Atlas authentication failed. Check the database user and password.";
    if (error.code === 13 || /not authorized|unauthorized/i.test(error.message))
        return "Atlas permission denied. Check readWrite on the database selected by DB_NAME.";
    if ([85, 86, 11000].includes(error.code))
        return "MongoDB index conflict or duplicate data. Inspect existing indexes and records.";
    if (["ENOTFOUND", "EAI_AGAIN", "ENODATA"].includes(error.code))
        return "DNS lookup failed. Check the Atlas cluster hostname.";
    if (error.name === "MongoServerSelectionError")
        return "MongoDB server selection failed. Check Atlas IP access for Render outbound ranges, cluster status and network.";
    return "Unexpected startup failure. Check server configuration.";
}
start().catch((error) => {
    console.error("Startup failed:", startupProblem(error));
    process.exit(1);
});
