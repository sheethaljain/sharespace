const multer = require("multer");
const fs = require("node:fs/promises");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const folder = path.join(__dirname, "..", "uploads");
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        files: 3,
        fileSize: 10 * 1024 * 1024,
        fields: 6,
        fieldSize: 50000,
    },
}).array("files", 3);
function describe(file) {
    const b = file.buffer;
    const ext = path.extname(file.originalname).toLowerCase();
    const types = {
        ".pdf": ["application/pdf", b.toString("ascii", 0, 5) === "%PDF-"],
        ".jpg": ["image/jpeg", b.toString("hex", 0, 3) === "ffd8ff"],
        ".png": ["image/png", b.toString("hex", 0, 8) === "89504e470d0a1a0a"],
        ".webp": [
            "image/webp",
            b.toString("ascii", 0, 4) === "RIFF" &&
                b.toString("ascii", 8, 12) === "WEBP",
        ],
    };
    types[".jpeg"] = types[".jpg"];
    const type = types[ext];
    if (!type || !type[1] || type[0] !== file.mimetype)
        throw Object.assign(
            new Error("Choose a valid PDF, JPEG, PNG or WebP."),
            { status: 400 },
        );
    return {
        key: randomUUID() + ext,
        name: path.basename(file.originalname).slice(-120),
        type: type[0],
        size: b.length,
    };
}
// One 10 MB file fits within MongoDB's 16 MiB document limit.
let storage;
function useDatabase(db) {
    storage = db.collection("attachments");
}
async function read(key) {
    const item = await storage.findOne({ _id: key }, { promoteBuffers: true });
    return item?.bytes;
}
async function remove(files) {
    if (storage) {
        await storage.deleteMany({ _id: { $in: files.map(file => file.key) } });
        return;
    }
    for (const file of files)
        await fs.rm(path.join(folder, file.key), { force: true });
}
async function save(files) {
    const attachments = files.map(describe);
    if (storage) {
        if (!files.length) return attachments;
        try {
            await storage.insertMany(files.map((file, i) => ({
                _id: attachments[i].key,
                bytes: file.buffer
            })));
            return attachments;
        } catch (error) {
            await remove(attachments);
            throw error;
        }
    }
    await fs.mkdir(folder, { recursive: true });
    try {
        for (let i = 0; i < files.length; i++)
            await fs.writeFile(
                path.join(folder, attachments[i].key),
                files[i].buffer,
                { flag: "wx" },
            );
        return attachments;
    } catch (error) {
        await remove(attachments);
        throw error;
    }
}
module.exports = { upload, save, remove, folder, useDatabase, read };
