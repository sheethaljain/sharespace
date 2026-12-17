import React from "react";
import { api, date } from "../api";
export class PrivateAccess extends React.Component {
    state = { error: "", busy: false };
    unlock = async (e) => {
        e.preventDefault();
        this.setState({ busy: true, error: "" });
        try {
            const { id, grant } = await api("/access", "POST", {
                code: e.target.code.value,
                id: this.props.id,
            });
            sessionStorage.setItem("grant-" + id, grant);
            this.props.open(id);
        } catch (error) {
            this.setState({
                error:
                    error.status === 404
                        ? "Check the code or link."
                        : error.message,
            });
        } finally {
            this.setState({ busy: false });
        }
    };
    render() {
        return (
            <section className="private">
                <h3>Private access</h3>
                <form className="row" onSubmit={this.unlock}>
                    <input
                        aria-label="Access code"
                        name="code"
                        placeholder="6-digit code"
                        inputMode="numeric"
                        pattern="[0-9]{6}"
                        required
                        maxLength="6"
                    />
                    <button disabled={this.state.busy}>Unlock</button>
                </form>
                <strong>{this.state.error}</strong>
            </section>
        );
    }
}
export function Status({ post }) {
    return <em className={post.visibility}>{post.visibility}</em>;
}
function PostCard({ post, mine, remove }) {
    return (
        <section className="card">
            <div className="row">
                <Status post={post} />
                <small>{date(post.createdAt)}</small>
            </div>
            <h3>{post.title}</h3>
            <p className="preview">{post.content}</p>
            <small>
                By {post.authorName} · {post.attachments.length} files
            </small>
            {mine && (
                <p>
                    {post.views} viewers · {post.comments} comments{" "}
                    {post.accessCode && " · Code " + post.accessCode}
                </p>
            )}
            <footer>
                <a href={"#post/" + post._id}>View post →</a>
                {mine && (
                    <>
                        <a href={"#edit/" + post._id}>Edit</a>
                        <button
                            className="danger"
                            onClick={() => remove(post._id)}
                        >
                            Delete
                        </button>
                    </>
                )}
            </footer>
        </section>
    );
}
export default class Home extends React.Component {
    constructor(props) {
        super(props);
        this.state = { posts: [], busy: true, error: "" };
    }
    componentDidMount() {
        this.loadData();
    }
    async loadData(q = "") {
        this.setState({ busy: true, error: "" });
        try {
            const posts = await api(
                this.props.mine
                    ? "/mine"
                    : "/posts?q=" + encodeURIComponent(q.trim()),
            );
            this.setState({ posts });
        } catch (error) {
            this.setState({ error: error.message });
        } finally {
            this.setState({ busy: false });
        }
    }
    render() {
        const { mine, name, go } = this.props;
        const { busy, error, posts } = this.state;
        return (
            <>
                <div className="hero">
                    <div>
                        <b>CAMPUS BOARD</b>
                        <h1>{mine ? "My posts" : "Welcome, " + name}</h1>
                        {mine
                            ? "Clearing your browser storage removes ownership."
                            : "Discover resources and share what you know."}
                    </div>
                    <a className="button" href="#new">
                        ＋ Create new post
                    </a>
                </div>
                {!mine && (
                    <div className="tools">
                        <section>
                            <h3>Search public posts</h3>
                            <form
                                className="row"
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    this.loadData(e.target.q.value);
                                }}
                            >
                                <input
                                    type="search"
                                    name="q"
                                    aria-label="Search"
                                    placeholder="Title, content or publisher"
                                    maxLength="100"
                                />
                                <button disabled={busy}>Search</button>
                            </form>
                        </section>
                        <PrivateAccess open={(id) => go("post/" + id)} />
                    </div>
                )}
                <h2>
                    {mine ? "Your publications" : "Public posts"}{" "}
                    <small>{posts.length}</small>
                </h2>
                {busy ? (
                    "Loading…"
                ) : error ? (
                    <strong>{error}</strong>
                ) : posts.length ? (
                    <div className="grid">
                        {posts.map((post) => (
                            <PostCard
                                key={post._id}
                                post={post}
                                {...this.props}
                            />
                        ))}
                    </div>
                ) : (
                    <section>
                        No posts here yet.{" "}
                        {mine
                            ? "Create your first post."
                            : "Try another search or share a resource."}
                    </section>
                )}
            </>
        );
    }
}
