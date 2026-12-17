# ShareSpace viva preparation

**Opening explanation**  
ShareSpace lets classmates publish resources without signing up. I can share a public link or give someone a private code. The server checks who can read or manage each post. I will use two browser profiles with the same name to demonstrate the difference between a label and ownership.

## React and JavaScript

1. **What does MERN mean?** MongoDB stores documents, Express routes requests, React draws the interface and Node runs the server.
2. **What does Vite do?** It serves the UI during development and builds the browser files for deployment.
3. **What is JSX?** JavaScript syntax for describing elements such as a PostCard.
4. **What is a class component?** A class extending React.Component with a render method. Home is an example.
5. **Why call super(props)?** It initializes the parent class before we use this in the constructor.
6. **What is state?** Data a component remembers between renders. Home stores posts, loading and error information.
7. **Why use setState?** It schedules an update so React can redraw the changed parts.
8. **What are props?** Inputs from a parent. PostCard receives a post and the delete callback.
9. **When does componentDidMount run?** After the first mount. Home uses it to request posts.
10. **Why use componentWillUnmount?** Attachment releases the temporary object URL when it leaves the screen.
11. **What is lifting state up?** App holds the shared name so Welcome can change it and other screens can read it.
12. **What is a stateless component?** Status computes a badge from props without storing local state.
13. **What is dynamic composition?** Mapping the posts array to cards creates as many children as the API returns.
14. **Why supply a key?** The document ID lets React track a card through changes in ordering.
15. **Why preventDefault?** It stops form submission from reloading the page before fetch finishes.
16. **What does await do?** It pauses the current async function while a promise settles.
17. **How does navigation work?** A hashchange listener updates App state. The browser keeps the same HTML page.

## Server and database

18. **What is REST?** A way to expose resources through URLs and HTTP methods. GET reads a post and PATCH changes selected fields.
19. **What is Express middleware?** A function that processes a request before the next handler. The ownership check can stop a request.
20. **How are params and query different?** The post ID belongs to the path. The search term follows a question mark.
21. **Why use FormData?** It carries text and binary attachments together in a multipart request.
22. **What does Multer do?** It parses multipart uploads and enforces limits before saving files.
23. **What does HTTP 201 mean?** A resource such as a new comment was created.
24. **What does HTTP 429 mean?** Too many code attempts were made in the current time window.
25. **What is a collection?** A group of MongoDB documents. Comments are stored separately from posts.
26. **What is ObjectId?** A BSON identifier. Express converts the URL string before querying MongoDB.
27. **Which operations implement CRUD?** insertOne creates, findOne reads, updateOne modifies and deleteOne removes a post.
28. **What is projection?** Selecting which fields MongoDB returns. The public list excludes owner hashes and access codes.
29. **What is aggregation?** Processing documents in stages. My posts filters related records and groups them by post ID to count them.
30. **Why a compound unique index?** It allows only one view record for each browser and post pair.
31. **What does upsert mean?** Update a matching document or insert one when no match exists.
32. **Why a sparse code index?** Public posts omit accessCode. Only documents containing that field need distinct codes.
33. **Why use the native driver?** It exposes the collection methods taught in Module 5 directly.
34. **What does dotenv do?** It loads local settings into process.env so the database URI stays out of source code.

## Demonstration and limitations

35. **Can someone use my name to edit my post?** No. The server compares a hash derived from the browser secret.
36. **How does a private link work?** The link contains a post ID. A correct code earns a signed one-hour grant for that post.
37. **How are scripts in comments handled?** React renders the string as text. The app never sets raw HTML from comments.
38. **What happens when a post is deleted?** The server removes the post and then related comments, views and files. Failures between steps can leave orphan data.
39. **Is a viewer count a headcount?** It counts browser identities. Two profiles can represent one person, and a shared browser can represent several.
40. **Why might files disappear after moving servers?** MongoDB holds metadata while the bytes live in the uploads folder. Both need backups.
