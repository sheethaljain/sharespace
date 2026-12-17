// Run against a running local API. Only delete records created by this run.
require("dotenv").config();
const assert = require("node:assert/strict");
const { randomBytes } = require("node:crypto");
const token = () => randomBytes(32).toString("hex");
const owner = token(),
    reader = token();
const title = "Test " + token().slice(0, 10);
const url = "http://127.0.0.1:" + (process.env.PORT || 3000) + "/api";
async function request(
    path,
    method = "GET",
    data,
    status = 200,
    key = owner,
    grant = "",
) {
    const headers = { "X-Owner": key, "X-Grant": grant };
    let body = data;
    if (data && !(data instanceof FormData)) {
        headers["Content-Type"] = "application/json";
        body = JSON.stringify(data);
    }
    const response = await fetch(url + path, { method, headers, body });
    assert.equal(
        response.status,
        status,
        method + " " + path + " received " + response.status,
    );
    if (response.headers.get("content-type").startsWith("application/json"))
        return response.json();
    return response.text();
}
function form(visibility, bytes = "%PDF-1.4\n%%EOF") {
    const data = new FormData();
    for (const [k, v] of Object.entries({
        name: "Sam",
        title,
        content: "Study material",
        visibility,
    }))
        data.append(k, v);
    data.append(
        "files",
        new Blob([bytes], { type: "application/pdf" }),
        "example.pdf",
    );
    return data;
}
async function test() {
    assert.ok((await request("/health")).ok);
    await request("/posts/bad", "GET", null, 400);
    await request("/posts", "POST", form("public", "invalid"), 400);
    for (const visibility of ["public", "private"]) {
        const result = await request("/posts", "POST", form(visibility), 201);
        const path = "/posts/" + result.id;
        try {
            const post = await request(path);
            const file = path + "/files/" + post.attachments[0].key;
            assert.equal(post.ownerTokenHash, undefined);
            const search = await request(
                "/posts?q=" + encodeURIComponent(title),
            );
            assert.equal(
                search.some((p) => p._id === result.id),
                visibility === "public",
            );
            let grant = "";
            if (visibility === "private") {
                assert.match(result.code, /^[0-9]{6}$/);
                for (const suffix of ["", "/comments", "/views", file])
                    await request(path + suffix, "GET", null, 404, reader);
                await request(
                    path + "/comments",
                    "POST",
                    { name: "Sam", comment: "No" },
                    404,
                    reader,
                );
                await request(
                    "/access",
                    "POST",
                    { id: result.id, code: "000000" },
                    404,
                    reader,
                );
                grant = (
                    await request(
                        "/access",
                        "POST",
                        { id: result.id, code: result.code },
                        200,
                        reader,
                    )
                ).grant;
            }
            const read = (suffix, method = "GET", data, status) =>
                request(path + suffix, method, data, status, reader, grant);
            assert.equal((await read("")).accessCode, undefined);
            assert.equal(
                await read("/files/" + post.attachments[0].key),
                "%PDF-1.4\n%%EOF",
            );
            await read("", "PATCH", { title, content: "No" }, 403);
            await read("", "DELETE", null, 403);
            await read("/views", "GET", null, 403);
            for (let i = 0; i < 2; i++)
                await read("/views", "POST", { name: "Sam" });
            assert.equal((await request(path + "/views")).length, 1);
            await read(
                "/comments",
                "POST",
                { name: "Sam", comment: "Notes" },
                201,
            );
            assert.equal((await read("/comments"))[0].comment, "Notes");
            const mine = (await request("/mine")).find(
                (p) => p._id === result.id,
            );
            assert.equal(mine.views, 1);
            assert.equal(mine.comments, 1);
            await request(path, "PATCH", { title, content: "Edited" });
            assert.equal((await read("")).content, "Edited");
        } finally {
            await request(path, "DELETE");
        }
        await request(path, "GET", null, 404);
        console.log(visibility, "passed");
    }
}
test().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
