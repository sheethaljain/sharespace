# 23CSPE311 • From lecture to ShareSpace

Page numbers count PDF pages from 1. Examples are shortened from the project. Follow a post from the form to the database during the viva.

## Module 1 • JavaScript and DOM manipulation

See pp. 21, 31, 41, 65 and 95–101 for arrays, functions, objects and event listeners. App.jsx registers a browser event when the component mounts. Changing the hash updates the screen without a server page load. Editor.jsx prevents the default form reload and reads named controls.

    window.addEventListener("hashchange", () => {
        this.setState({ route: location.hash });
    });

## Module 2 • MERN and React components

See pp. 11, 46–47 and 51. Home.jsx follows the issue table and row example. Each MongoDB document becomes a child card with a stable key. PostCard reads props and returns JSX. React manages the DOM.

    posts.map(post => <PostCard key={post._id} post={post} {...this.props} />)

## Module 3 • React state

See pp. 10–11 for loading after mount, pp. 21–31 for lifting state up and p. 41 for stateless children. Home starts with an empty array. Once the API responds, setState triggers a render. App stores the shared name and passes it to Editor and Details. Welcome sends changes up with a callback.

    componentDidMount() {
        this.loadData();
    }

    this.setState({ posts });

## Module 4 • Express and APIs

See pp. 3–8 for route matching, pp. 9–16 for request, response and middleware, and pp. 41, 51 and 61 for UI integration and errors. server.js uses REST as requested. Express reads the id parameter and checks access before dispatching nested routes. api.js checks response.ok.

    app.get("/api/health", async (req, res) => {
        await db.command({ ping: 1 });
        res.json({ ok: true });
    });

## Module 5 • Node.js and MongoDB

See pp. 11, 19, 31–39 and 40–45. upload.js compares buffer signatures. database.js opens one native client and initializes indexes. server.js uses ObjectId to match the BSON key, insertOne for creation, find and findOne for reading, updateOne for editing and deleteOne for removal. Projection excludes private fields. The My posts aggregation groups by postId and sums one per record.

    await posts.insertOne(post);
    const projection = { ownerTokenHash: 0, accessCode: 0 };
    await posts.find(query, { projection }).sort({ createdAt: -1 }).toArray();

## Extensions for this brief

Vite provides development tooling. Multer parses files. Node crypto generates the browser-independent access code and signs short-lived access grants. The browser uses Web Crypto for its own token. The rate limiter restricts failed code submissions.
