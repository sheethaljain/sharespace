const initialize = require("./database");
const crypto = require("node:crypto");
async function seed() {
    const { posts, client } = await initialize();
    try {
        const title = "Study circle · React state";
        if (!(await posts.findOne({ title, authorName: "Sample" }))) {
            await posts.insertOne({
                title,
                content:
                    "Bring an example of a parent passing props to a child. We will practise lifting state up together.",
                authorName: "Sample",
                visibility: "public",
                attachments: [],
                ownerTokenHash: crypto.randomBytes(32).toString("hex"),
                createdAt: new Date(),
                updatedAt: new Date(),
            });
        }
    } finally {
        await client.close();
    }
}
seed().catch(() => {
    console.error("Check database configuration.");
    process.exitCode = 1;
});
