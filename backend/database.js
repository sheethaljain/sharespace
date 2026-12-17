require("dotenv").config();
const { MongoClient } = require("mongodb");
async function initialize() {
    const client = new MongoClient(process.env.MONGO_URI, {
        serverSelectionTimeoutMS: 8000,
    });
    try {
        await client.connect();
        const db = client.db(process.env.DB_NAME || "sharespace");
        const posts = db.collection("posts"),
            comments = db.collection("comments"),
            views = db.collection("views");
        await posts.createIndex(
            { accessCode: 1 },
            { unique: true, sparse: true },
        );
        await posts.createIndex({ visibility: 1, createdAt: -1 });
        await posts.createIndex({ ownerTokenHash: 1, createdAt: -1 });
        await views.createIndex({ postId: 1, viewerId: 1 }, { unique: true });
        await comments.createIndex({ postId: 1, createdAt: 1 });
        return { client, db, posts, comments, views };
    } catch (error) {
        await client.close();
        throw error;
    }
}
module.exports = initialize;
