// The browser keeps the original secret. Only its hashes are stored in MongoDB.
if (!localStorage.spaceToken) {
    localStorage.spaceToken = Array.from(
        crypto.getRandomValues(new Uint8Array(32)),
        (n) => n.toString(16).padStart(2, "0"),
    ).join("");
}
export async function api(path, method = "GET", data, blob = false) {
    const id = path.split("/")[2];
    const headers = { "X-Owner": localStorage.spaceToken };
    const grant = sessionStorage.getItem("grant-" + id);
    if (grant) headers["X-Grant"] = grant;
    let body = data;
    if (data && !(data instanceof FormData)) {
        headers["Content-Type"] = "application/json";
        body = JSON.stringify(data);
    }
    const response = await fetch("/api" + path, { method, headers, body });
    if (response.ok && blob) return response.blob();
    const result = await response
        .json()
        .catch(() => ({ error: "Check the API server." }));
    if (!response.ok)
        throw Object.assign(new Error(result.error), {
            status: response.status,
        });
    return result;
}
export function date(value) {
    return new Date(value).toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
    });
}
