const router = require("express").Router();
const { database } = require("../database");
const { authenticate } = require("../middleware/authenticate");

function workspace(id) {
	const issues = database.prepare(`
		SELECT i.*, u.username FROM issues i JOIN users u ON u.id = i.author_id
		WHERE i.project_id = ? ORDER BY i.id DESC
	`).all(id);
	const comments = database.prepare(`
		SELECT c.*, u.username FROM comments c
		JOIN issues i ON i.id = c.issue_id
		JOIN users u ON u.id = c.author_id
		WHERE i.project_id = ? ORDER BY c.id
	`).all(id);
	const branches = database.prepare("SELECT id, name FROM branches WHERE project_id = ? ORDER BY id").all(id);
	const commits = database.prepare(`
		SELECT c.*, u.username FROM commits c JOIN users u ON u.id = c.author_id
		WHERE c.project_id = ? ORDER BY c.id DESC
	`).all(id);
	const pulls = database.prepare("SELECT * FROM pulls WHERE project_id = ? ORDER BY id DESC").all(id);
	const releases = database.prepare("SELECT * FROM releases WHERE project_id = ? ORDER BY id DESC").all(id);
	return {
		issues,
		comments,
		branches,
		commits,
		pulls,
		releases
	};
}

router.get("/workspace", (req, res) => res.json(workspace(req.project.id)));

function reject(status, message) {
	throw Object.assign(new Error(message), { status });
}

function field(value, label, optional = false) {
	if (optional && value === undefined) return "";
	if (typeof value !== "string" || (!optional && !value.trim()) || value.includes("\0")) reject(400, "Invalid " + label + ".");
	return value.trim();
}

function change(event, action, ownerOnly = false) {
	return (req, res) => {
		const id = req.project.id;
		const author = req.user.id;
		const owner = author === req.project.ownerId;
		if (!req.project.ownerId || (ownerOnly && !owner)) return res.status(403).json({ message: "You cannot modify this project." });

		database.exec("BEGIN IMMEDIATE");
		try {
			const data = req.body ?? {};
			action(id, author, data, req.params, owner);
			const label = typeof event === "function" ? event(data) : event;
			database.prepare("INSERT INTO activity (project_id, user_id, action) VALUES (?, ?, ?)").run(id, author, label);
			database.exec("COMMIT");
		} catch (error) {
			database.exec("ROLLBACK");
			if (error.status) return res.status(error.status).json({ message: error.message });
			throw error;
		}
		res.json(workspace(id));
	};
}

router.post("/issues", authenticate, change("opened issue", (id, author, data) => {
	database.prepare("INSERT INTO issues (project_id, author_id, title, body) VALUES (?, ?, ?, ?)").run(
		id,
		author,
		field(data.title, "title"),
		field(data.body, "description", true)
	);
}));

function findIssue(id, number) {
	const issue = database.prepare("SELECT * FROM issues WHERE project_id = ? AND id = ?").get(id, number);
	if (!issue) reject(404, "Issue not found.");
	return issue;
}

router.post("/issues/:number/comments", authenticate, change("commented on issue", (id, author, data, params) => {
	const issue = findIssue(id, params.number);
	database.prepare("INSERT INTO comments (issue_id, author_id, body) VALUES (?, ?, ?)").run(issue.id, author, field(data.body, "comment"));
}));

router.patch("/issues/:number", authenticate, change((data) => data.state === "open" ? "reopened issue" : "closed issue", (id, author, data, params, owner) => {
	const issue = findIssue(id, params.number);
	if (!owner && author !== issue.author_id) reject(403, "Only the author or owner can change this issue.");
	if (!["open", "closed"].includes(data.state)) reject(400, "Invalid issue state.");
	database.prepare("UPDATE issues SET state = ? WHERE id = ?").run(data.state, issue.id);
}));

function branch(id, value) {
	const name = field(value, "branch");
	if (!database.prepare("SELECT 1 FROM branches WHERE project_id = ? AND name = ?").get(id, name)) reject(404, "Branch not found.");
	return name;
}

router.post("/branches", authenticate, change("created branch", (id, author, data) => {
	const name = field(data.name, "branch");
	if (!/^[a-zA-Z0-9][a-zA-Z0-9._/-]{0,79}$/.test(name)) reject(400, "Use a short branch name without spaces.");
	const result = database.prepare("INSERT OR IGNORE INTO branches (project_id, name) VALUES (?, ?)").run(id, name);
	if (!result.changes) reject(409, "Branch already exists.");
}, true));

router.delete("/branches/:number", authenticate, change("deleted branch", (id, author, data, params) => {
	const row = database.prepare("SELECT name FROM branches WHERE project_id = ? AND id = ?").get(id, params.number);
	if (!row) reject(404, "Branch not found.");
	if (row.name === "main") reject(409, "The default branch is protected.");
	const pending = database.prepare("SELECT 1 FROM pulls WHERE project_id = ? AND state = 'open' AND (source = ? OR target = ?)").get(id, row.name, row.name);
	if (pending) reject(409, "Close or merge the open pull request first.");
	database.prepare("DELETE FROM branches WHERE id = ?").run(params.number);
}, true));

function commit(id, author, name, message) {
	database.prepare("INSERT INTO commits (project_id, author_id, branch, message) VALUES (?, ?, ?, ?)").run(id, author, name, message);
}

router.post("/commits", authenticate, change("recorded commit", (id, author, data) => {
	commit(id, author, branch(id, data.branch), field(data.message, "message"));
}, true));

router.post("/pulls", authenticate, change("opened pull request", (id, author, data) => {
	const source = branch(id, data.source);
	const target = branch(id, data.target);
	if (source === target) reject(400, "Choose different branches.");

	database.prepare(`
		INSERT INTO pulls (project_id, author_id, source, target, title, description)
		VALUES (?, ?, ?, ?, ?, ?)
	`).run(
		id,
		author,
		source,
		target,
		field(data.title, "title"),
		field(data.description, "description", true)
	);
}, true));

router.patch("/pulls/:number", authenticate, change((data) => data.state === "merged" ? "merged pull request" : "closed pull request", (id, author, data, params) => {
	const pull = database.prepare("SELECT * FROM pulls WHERE project_id = ? AND id = ?").get(id, params.number);
	if (!pull) reject(404, "Pull request not found.");
	if (pull.state !== "open") reject(409, "This request is no longer open.");
	if (!["merged", "closed"].includes(data.state)) reject(400, "Invalid pull request state.");
	if (data.state === "merged") commit(id, author, pull.target, "Merge #" + pull.id + ": " + pull.title);
	database.prepare("UPDATE pulls SET state = ? WHERE id = ?").run(data.state, pull.id);
}, true));

router.post("/releases", authenticate, change("published release", (id, author, data) => {
	const tag = field(data.tag, "tag");
	if (/\s/.test(tag)) reject(400, "Tags cannot contain spaces.");
	const result = database.prepare(`
		INSERT INTO releases (project_id, tag, title, notes)
		VALUES (?, ?, ?, ?) ON CONFLICT(project_id, tag) DO NOTHING
	`).run(id, tag, field(data.title, "title"), field(data.notes, "notes", true));
	if (!result.changes) reject(409, "This tag is already released.");
}, true));

module.exports = router;
