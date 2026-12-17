import React from "react";
import { api, date } from "../api";
import { PrivateAccess, Status } from "./Home";

class Attachment extends React.Component {
    state = { url: "" };
    async componentDidMount() {
        const { path, file } = this.props;
        try {
            const data = await api(
                path + "/files/" + file.key,
                "GET",
                null,
                true,
            );
            if (!this.closed) this.setState({ url: URL.createObjectURL(data) });
        } catch {
            this.setState({ error: true });
        }
    }
    componentWillUnmount() {
        this.closed = true;
        URL.revokeObjectURL(this.state.url);
    }
    render() {
        const { file } = this.props;
        const { url, error } = this.state;
        if (!url)
            return (
                <p>
                    {error
                        ? "File unavailable. Reopen the post."
                        : "Loading file…"}
                </p>
            );
        return (
            <div>
                {file.type.startsWith("image") && (
                    <img src={url} alt={file.name} />
                )}
                <p>
                    <a href={url} target="_blank" rel="noopener noreferrer">
                        {file.name} ↗
                    </a>{" "}
                    ·{" "}
                    <a href={url} download={file.name}>
                        Download
                    </a>
                </p>
            </div>
        );
    }
}
class Comments extends React.Component {
    state = { items: [], error: "" };
    async componentDidMount() {
        try {
            this.setState({ items: await api(this.props.path + "/comments") });
        } catch (error) {
            this.setState({ error: error.message });
        }
    }
    submit = async (e) => {
        e.preventDefault();
        const form = e.target;
        this.setState({ busy: true, error: "" });
        try {
            const item = await api(this.props.path + "/comments", "POST", {
                name: this.props.name,
                comment: form.comment.value,
            });
            this.setState((prev) => ({ items: [...prev.items, item] }));
            form.reset();
        } catch (error) {
            this.setState({ error: error.message });
        } finally {
            this.setState({ busy: false });
        }
    };
    render() {
        return (
            <section>
                <h3>Comments ({this.state.items.length})</h3>
                {this.state.items.map((c) => (
                    <article key={c._id}>
                        <b>{c.userName}</b> <small>{date(c.createdAt)}</small>
                        <p>{c.comment}</p>
                    </article>
                ))}
                <form onSubmit={this.submit}>
                    <textarea
                        required
                        maxLength="1000"
                        name="comment"
                        aria-label="Comment"
                        placeholder="Add a comment…"
                    />
                    <button disabled={this.state.busy}>Post comment</button>
                </form>
                <strong>{this.state.error}</strong>
            </section>
        );
    }
}
export default class Details extends React.Component {
    state = { post: null, views: [], error: "", locked: false };
    path = "/posts/" + this.props.id;
    componentDidMount() {
        this.loadData();
    }
    async loadData() {
        this.setState({ error: "", locked: false });
        try {
            const post = await api(this.path);
            await api(this.path + "/views", "POST", { name: this.props.name });
            const views = post.mine ? await api(this.path + "/views") : [];
            this.setState({ post, views });
        } catch (error) {
            this.setState({
                locked: error.status === 404,
                error: error.message,
            });
        }
    }
    async copy(value) {
        try {
            await navigator.clipboard.writeText(value);
            this.setState({ notice: "Copied!" });
        } catch {
            prompt("Copy this value", value);
        }
    }
    render() {
        const { post, locked, error, views } = this.state;
        const link = location.href;
        return (
            <div className="narrow">
                <a href="#home">← Back to home</a>
                {locked ? (
                    <>
                        <p>This post is private or unavailable.</p>
                        <PrivateAccess
                            id={this.props.id}
                            open={() => this.loadData()}
                        />
                    </>
                ) : !post ? (
                    <p>{error || "Loading…"}</p>
                ) : (
                    <>
                        <section>
                            <Status post={post} />
                            <h1>{post.title}</h1>
                            <small>
                                By {post.authorName} · {date(post.createdAt)}
                            </small>
                            <p className="full">{post.content}</p>
                            {post.attachments.map((file) => (
                                <Attachment
                                    key={file.key}
                                    path={this.path}
                                    file={file}
                                />
                            ))}
                            <footer>
                                <input
                                    readOnly
                                    aria-label="Share link"
                                    value={link}
                                />
                                <button onClick={() => this.copy(link)}>
                                    Copy link
                                </button>
                            </footer>
                            {post.accessCode && (
                                <footer>
                                    <b>Access code · {post.accessCode}</b>
                                    <button
                                        className="soft"
                                        onClick={() =>
                                            this.copy(post.accessCode)
                                        }
                                    >
                                        Copy code
                                    </button>
                                </footer>
                            )}
                            <small role="status">{this.state.notice}</small>
                            {post.mine && (
                                <>
                                    <footer>
                                        <a href={"#edit/" + post._id}>Edit</a>
                                        <button
                                            className="danger"
                                            onClick={() =>
                                                this.props.remove(post._id)
                                            }
                                        >
                                            Delete
                                        </button>
                                    </footer>
                                    <details>
                                        <summary>
                                            {views.length} unique viewers
                                        </summary>
                                        {views.map((v) => (
                                            <p key={v._id}>
                                                {v.viewerName} ·{" "}
                                                {date(v.viewedAt)}
                                            </p>
                                        ))}
                                    </details>
                                </>
                            )}
                        </section>
                        <Comments path={this.path} name={this.props.name} />
                    </>
                )}
            </div>
        );
    }
}
