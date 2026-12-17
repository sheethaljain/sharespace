import React from "react";
import Home from "./components/Home";
import Editor from "./components/Editor";
import Details from "./components/Details";
import { api } from "./api";

function Brand() {
    return (
        <a className="brand" href="#home">
            <i>↗</i>Share<span>Space</span>
        </a>
    );
}
class Welcome extends React.Component {
    render() {
        return (
            <main className="welcome">
                <section>
                    <Brand />
                    <h1>A space for your ideas.</h1>
                    <p>
                        Share notes, PDFs and announcements with your campus or
                        a few classmates.
                    </p>
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            this.props.save(e.target.username.value.trim());
                        }}
                    >
                        <label>
                            Display name
                            <input
                                name="username"
                                defaultValue={this.props.name}
                                placeholder="Your name"
                                required
                                pattern=".*\S.*"
                                maxLength="50"
                            />
                        </label>
                        <button>Continue →</button>
                    </form>
                    <small>
                        No account needed. Clearing browser data removes your
                        ability to manage posts. Your name is visible to
                        publishers when you view their posts.
                    </small>
                </section>
            </main>
        );
    }
}
export default class App extends React.Component {
    constructor(props) {
        super(props);
        this.state = {
            name: localStorage.spaceName || "",
            route: location.hash,
            rename: false,
            message: "",
        };
    }
    componentDidMount() {
        window.addEventListener("hashchange", () => {
            this.setState({
                route: location.hash,
                message: this.notice || "",
                rename: false,
            });
            this.notice = "";
            window.scrollTo(0, 0);
        });
    }
    go = (route, message) => {
        this.notice = message;
        location.hash = route;
    };
    remove = async (id) => {
        if (
            !confirm(
                "Delete this post, attachments, comments and views permanently?",
            )
        )
            return;
        try {
            await api("/posts/" + id, "DELETE");
            this.go("home", "Post deleted.");
        } catch (error) {
            alert(error.message);
        }
    };
    render() {
        const { name, route, rename, message } = this.state;
        if (!name || rename)
            return (
                <Welcome
                    name={name}
                    save={(value) => {
                        if (value) {
                            localStorage.spaceName = value;
                            this.setState({ name: value, rename: false });
                        }
                    }}
                />
            );
        const [page, id] = route.slice(1).split("/");
        const props = { name, id, go: this.go, remove: this.remove };
        return (
            <>
                <header>
                    <nav>
                        <Brand />
                        <a href="#home">Board</a>
                        <a href="#mine">My posts</a>
                        <button
                            className="soft"
                            onClick={() => this.setState({ rename: true })}
                        >
                            Change name
                        </button>
                    </nav>
                </header>
                <main key={route}>
                    {message && <p role="status">{message}</p>}
                    {page === "new" || page === "edit" ? (
                        <Editor {...props} />
                    ) : page === "post" && id ? (
                        <Details {...props} />
                    ) : (
                        <Home {...props} mine={page === "mine"} />
                    )}
                </main>
            </>
        );
    }
}
