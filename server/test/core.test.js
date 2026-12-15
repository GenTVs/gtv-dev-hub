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
