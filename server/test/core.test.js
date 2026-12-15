process.env.DATABASE_PATH = ":memory:";
process.env.JWT_SECRET = require("node:crypto").randomBytes(48).toString("hex");

const { test, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../src/app");
const { database, initializeDatabase } = require("../src/database");
const { createAuthToken } = require("../src/utils/token");

initializeDatabase();
initializeDatabase();
after(() => database.close());

function client(name) {
	const result = database.prepare("INSERT INTO users (username, email, password_hash) VALUES (?, ?, '')").run(name, name + "@example.org");
	return request.agent(app).set("Authorization", "Bearer " + createAuthToken(result.lastInsertRowid));
}

const owner = client("owner");
const guest = client("reader");
const fields = {
	name: "Orchid",
	status: "Active",
	language: "Rust",
	visibility: "Public"
};

async function create(visibility = "Public") {
	const response = await owner.post("/api/projects").send({ ...fields, visibility }).expect(201);
	return "/api/projects/" + response.body.id;
}

test("stars are personal, idempotent and respect visibility", async () => {
	const path = await create();
	await request(app).put(path + "/star").expect(401);
	await guest.put(path + "/star").expect(200);
	assert.equal((await guest.put(path + "/star")).body.stars, 1);
	assert.equal((await owner.get(path)).body.starred, 0);
	assert.equal((await guest.get(path)).body.starred, 1);
	assert.equal((await owner.put(path + "/star")).body.stars, 2);
	assert.equal((await guest.delete(path + "/star")).body.stars, 1);
	await guest.put(await create("Private") + "/star").expect(404);
});

test("README persists across metadata edits and rejects non-text content", async () => {
	const path = await create();
	await owner.put(path).send({ ...fields, readme: 7 }).expect(400);
	await owner.put(path).send({ ...fields, readme: "Notes" }).expect(200);
	await owner.put(path).send(fields).expect(200);
	assert.equal((await guest.get(path)).body.readme, "Notes");
});

test("fork copies content, filters parent visibility and survives parent deletion", async () => {
	const path = await create();
	await owner.put(path).send({ ...fields, readme: "Notes" });
	const { body } = await guest.post(path + "/fork").expect(201);
	assert.equal(body.readme, "Notes");
	assert.equal(body.ownerUsername, "reader");
	assert.equal(body.parentName, fields.name);
	assert.equal((await owner.get(path)).body.forks, 1);
	await owner.put(path).send({ ...fields, visibility: "Private" }).expect(200);
	await guest.post(path + "/fork").expect(404);
	const copy = "/api/projects/" + body.id;
	assert.equal((await guest.get(copy)).body.parentId, null);
	await owner.delete(path).expect(200);
	assert.equal((await guest.get(copy)).body.parentId, null);
});

test("issue authors and owners control state, comments stay scoped", async () => {
	const path = await create();
	await guest.post(path + "/issues").send({ title: " " }).expect(400);
	const { body } = await guest.post(path + "/issues").send({ title: "Bug" }).expect(200);
	const issue = "/issues/" + body.issues[0].id;
	await client("third").patch(path + issue).send({ state: "closed" }).expect(403);
	await guest.patch(path + issue).send({ state: "closed" }).expect(200);
	await owner.patch(path + issue).send({ state: "open" }).expect(200);
	await guest.post(await create() + issue + "/comments").send({ body: "Wrong" }).expect(404);
	await owner.post(path + issue + "/comments").send({ body: "Fixed" }).expect(200);
	const result = await request(app).get(path + "/workspace").expect(200);
	assert.equal(result.body.comments[0].body, "Fixed");
	assert.equal(result.body.issues[0].state, "open");
	await guest.get(await create("Private") + "/workspace").expect(404);
});

test("main is protected and branch history survives deletion", async () => {
	const path = await create();
	const { body } = await owner.get(path + "/workspace");
	assert.equal(body.branches[0].name, "main");
	await owner.delete(path + "/branches/" + body.branches[0].id).expect(409);
	await guest.post(path + "/branches").send({ name: "dev" }).expect(403);
	const created = await owner.post(path + "/branches").send({ name: "dev" }).expect(200);
	await owner.post(path + "/branches").send({ name: "dev" }).expect(409);
	const data = { branch: "dev", message: "Fix" };
	await guest.post(path + "/commits").send(data).expect(403);
	await owner.post(path + "/commits").send(data).expect(200);
	const result = await owner.delete(path + "/branches/" + created.body.branches[1].id).expect(200);
	assert.equal(result.body.commits[0].username, "owner");
	assert.equal(result.body.commits[0].branch, "dev");
	await owner.post(path + "/commits").send(data).expect(404);
});

test("merge is atomic and terminal, close leaves no commit", async () => {
	const path = await create();
	const created = await owner.post(path + "/branches").send({ name: "dev" });
	const data = { source: "dev", target: "main", title: "Fix" };
	await owner.post(path + "/pulls").send({ ...data, source: "main" }).expect(400);
	for (const state of ["closed", "merged"]) {
		const { body } = await owner.post(path + "/pulls").send(data).expect(200);
		const pull = path + "/pulls/" + body.pulls[0].id;
		await owner.delete(path + "/branches/" + created.body.branches[1].id).expect(409);
		await guest.patch(pull).send({ state }).expect(403);
		await owner.patch(pull).send({ state }).expect(200);
		await owner.patch(pull).send({ state: "merged" }).expect(409);
	}
	const { body } = await owner.get(path + "/workspace");
	assert.equal(body.commits.length, 1);
	assert.equal(body.commits[0].branch, "main");
});

test("release tags are unique within a project and restricted to owners", async () => {
	const path = await create() + "/releases";
	const data = { tag: "v1", title: "First", notes: "Ready" };
	await guest.post(path).send(data).expect(403);
	const result = await owner.post(path).send(data).expect(200);
	assert.ok(result.body.releases[0].created_at);
	assert.equal(result.body.releases[0].notes, "Ready");
	await owner.post(path).send(data).expect(409);
	await owner.post(await create() + "/releases").send(data).expect(200);
});

test("activity follows current visibility and cascades on deletion", async () => {
	const path = await create();
	const id = Number(path.split("/").pop());
	const feed = async (agent) => (await agent.get("/api/projects/activity").expect(200)).body.filter((item) => item.projectId === id);
	await guest.post(path + "/issues").send({ title: "Bug" }).expect(200);
	assert.equal((await feed(guest))[0].action, "opened issue");
	await owner.put(path).send({ ...fields, visibility: "Private" }).expect(200);
	assert.equal((await feed(guest)).length, 0);
	assert.equal((await feed(request(app))).length, 0);
	assert.equal((await feed(owner)).length, 3);
	await owner.delete(path).expect(200);
	assert.equal((await feed(owner)).length, 0);
});

test("hidden and legacy projects enforce permissions on nested routes", async () => {
	const path = await create("Private");
	await guest.delete(path).expect(404);
	await guest.put(path).send(fields).expect(404);
	await guest.post(path + "/issues").send({ title: "Hidden" }).expect(404);
	await request(app).get(path + "/workspace").expect(404);
	const legacy = database.prepare("INSERT INTO projects (name, status, language, visibility) VALUES ('Legacy', 'Beta', 'JS', 'Private')").run();
	const url = "/api/projects/" + legacy.lastInsertRowid;
	await owner.get(url).expect(404);
	assert.ok(!(await owner.get("/api/projects")).body.some((item) => item.id === legacy.lastInsertRowid));
	database.prepare("UPDATE projects SET visibility = 'Public' WHERE id = ?").run(legacy.lastInsertRowid);
	await guest.get(url + "/workspace").expect(200);
	await guest.post(url + "/issues").send({ title: "Read-only" }).expect(403);
	await request(app).post(url + "/releases").expect(401);
	await guest.get(url + "/missing").expect(404);
});

test("obsolete identities and oversized bodies fail safely", async () => {
	await request(app).get("/api/projects").set("Authorization", "Bearer " + createAuthToken(99999)).expect(401);
	await owner.post("/api/projects").send({ ...fields, readme: "a".repeat(110000) }).expect(413);
});
