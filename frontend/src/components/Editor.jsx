import React from "react";
import { api } from "../api";
export default class Editor extends React.Component {
    state = { post: null, error: "", busy: false };
    async componentDidMount() {
        if (this.props.id)
            try {
                const post = await api("/posts/" + this.props.id);
                if (!post.mine) throw new Error("Owner access required.");
                this.setState({ post });
            } catch (error) {
                this.setState({ error: error.message });
            }
    }
    submit = async (e) => {
        e.preventDefault();
        const data = new FormData(e.target);
        const files = e.target.elements.files?.files;
        if (
            files &&
            (files.length > 3 ||
                Array.from(files).some((file) => file.size > 10485760))
        ) {
            this.setState({ error: "Select up to 3 files, 10 MB each." });
            return;
        }
        const { name, id, go } = this.props;
        data.set("name", name);
        this.setState({ busy: true, error: "" });
        try {
            if (id) {
                await api("/posts/" + id, "PATCH", Object.fromEntries(data));
                go("post/" + id, "Changes saved.");
            } else {
                const result = await api("/posts", "POST", data);
                go("post/" + result.id, "Published successfully.");
            }
        } catch (error) {
            this.setState({ error: error.message, busy: false });
        }
    };
    render() {
        const { post, error, busy } = this.state;
        const { id } = this.props;
        if (id && !post) return error || "Loading…";
        return (
            <section className="narrow">
                <h1>{id ? "Edit post" : "Create new post"}</h1>
                <form onSubmit={this.submit}>
                    <label>
                        Title
                        <input
                            name="title"
                            required
                            maxLength="120"
                            defaultValue={post?.title}
                        />
                    </label>
                    <label>
                        Information
                        <textarea
                            name="content"
                            rows="8"
                            required
                            maxLength="10000"
                            defaultValue={post?.content}
                        />
                    </label>
                    {!id && (
                        <>
                            <label>
                                Sharing
                                <select name="visibility">
                                    <option value="public">
                                        Public · Everyone
                                    </option>
                                    <option value="private">
                                        Private · Access code
                                    </option>
                                </select>
                            </label>
                            <label>
                                Attachments · Optional
                                <input
                                    type="file"
                                    name="files"
                                    accept=".pdf,.png,.webp,.jpg,.jpeg"
                                    multiple
                                />
                            </label>
                            <small>Up to 3 PDFs or images, 10 MB each.</small>
                        </>
                    )}
                    <strong>{error}</strong>
                    <footer>
                        <button disabled={busy}>
                            {busy ? "Saving…" : id ? "Save changes" : "Publish"}
                        </button>
                        <a href={id ? "#post/" + id : "#home"}>Cancel</a>
                    </footer>
                </form>
            </section>
        );
    }
}
