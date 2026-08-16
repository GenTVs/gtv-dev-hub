/*
=========================
GTV Dev Hub API Tests
=========================
*/

process.env.DATABASE_PATH = ":memory:";

const { after, before, test } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

const app = require("../src/app");
const { database, initializeDatabase } = require("../src/database");

/*
=========================
Test Setup
=========================
*/

before(() => {
	initializeDatabase();

	database.prepare(`
		INSERT INTO projects (
			name,
			description,
			language,
			status,
			visibility,
			stars,
			forks,
			updated_at
		)
			VALUES (?, ?, ?, ?, ?, ?, ?, ?)
		`).run(
			"test-project",
			"Project used for automated API testing.",
			"JavaScript",
			"Active",
			"Public",
			3,
			1,
			"2026-08-11T00:00:00.000Z"
		);
});

after(() => {
	database.close();
});

/*
=========================
Health Route
=========================
*/

test("GET /api/health returns API health information", async () => {
	const response = await request(app).get("/api/health");

	assert.equal(response.status, 200);

	assert.deepEqual(response.body, {
		status: "ok",
		service: "gtv-dev-hub-api",
	});
});

/*
=========================
GET all projects
=========================
*/

test("GET /api/projects returns all projects", async () => {
	const response = await request(app).get("/api/projects");

	assert.equal(response.status, 200);
	assert.equal(response.body.length, 1);
	assert.equal(response.body[0].name, "test-project");
	assert.equal(response.body[0].language, "JavaScript");
});

/*
=========================
GET one project
=========================
*/

test("GET /api/projects/1 returns one project", async () => {
	const response = await request(app).get("/api/projects/1");

	assert.equal(response.status, 200);

	assert.equal(response.body.id, 1);
	assert.equal(response.body.name, "test-project");
	assert.equal(response.body.status, "Active");
	assert.equal(response.body.visibility, "Public");
});

/*
=========================
Missing project
=========================
*/

test("GET /api/projects/999 returns 404", async () => {
	const response = await request(app).get("/api/projects/999");

	assert.equal(response.status, 404);

	assert.deepEqual(response.body, {
		message: "Project not found.",
	});
});

/*
=========================
Invalid project ID
=========================
*/

test("GET /api/projects/abc rejects an invalid project ID", async () => {
	const response = await request(app).get("/api/projects/abc");

	assert.equal(response.status, 400);

	assert.deepEqual(response.body, {
		message: "Project ID must be a positive integer.",
	});
});

/*
=========================
Unknown API route
=========================
*/

test("GET /api/unknown returns JSON 404", async () => {
	const response = await request(app).get("/api/unknown");

	assert.equal(response.status, 404);

	assert.deepEqual(response.body, {
		message: "API route not found.",
	});
});

/*
=========================
Project validation
=========================
*/

test("POST /api/projects rejects missing language", async () => {
	const response = await request(app).post("/api/projects").send({
		name: "invalid-project",
		status: "Planning",
		visibility: "Private",
	});

	assert.equal(response.status, 400);

	assert.deepEqual(response.body, {
		message: "Project language is required.",
	});
});

/*
=========================
Full CRUD Lifecycle
=========================
*/

test("Project CRUD lifecycle works from create to delete", async () => {
	const createResponse = await request(app).post("/api/projects").send({
		name: "crud-test-project",
		description: "Temporary project for full CRUD testing.",
		language: "Node.js",
		status: "Planning",
		visibility: "Private",
		stars: 0,
		forks: 0,
	});

	assert.equal(createResponse.status, 201);
	assert.equal(createResponse.body.name, "crud-test-project");

	const projectId = createResponse.body.id;

	assert.ok(Number.isInteger(projectId));

	const getCreatedResponse = await request(app).get(`/api/projects/${projectId}`);

	assert.equal(getCreatedResponse.status, 200);
	assert.equal(getCreatedResponse.body.id, projectId);
	assert.equal(getCreatedResponse.body.status, "Planning");

	const updateResponse = await request(app).put(`/api/projects/${projectId}`).send({
		name: "crud-test-project-updated",
		description: "Temporary project after automated update.",
		language: "Node.js",
		status: "Active",
		visibility: "Public",
		stars: 5,
		forks: 2,
	});

	assert.equal(updateResponse.status, 200);
	assert.equal(updateResponse.body.name, "crud-test-project-updated");
	assert.equal(updateResponse.body.status, "Active");
	assert.equal(updateResponse.body.visibility, "Public");
	assert.equal(updateResponse.body.stars, 5);
	assert.equal(updateResponse.body.forks, 2);

	const getUpdatedResponse = await request(app).get(`/api/projects/${projectId}`);

	assert.equal(getUpdatedResponse.status, 200);
	assert.equal(getUpdatedResponse.body.description, "Temporary project after automated update.");

	const deleteResponse = await request(app).delete(`/api/projects/${projectId}`);

	assert.equal(deleteResponse.status, 200);
	assert.equal(deleteResponse.body.message, "Project deleted successfully.");
	assert.equal(deleteResponse.body.project.id, projectId);

	const getDeletedResponse = await request(app).get(`/api/projects/${projectId}`);

	assert.equal(getDeletedResponse.status, 404);

	assert.deepEqual(getDeletedResponse.body, {
		message: "Project not found.",
	});
});

/*
=========================
Malformed JSON
=========================
*/

test("POST /api/projects rejects malformed JSON", async () => {
	const response = await request(app)
		.post("/api/projects")
		.set("Content-Type", "application/json")
		.send('{"name":"broken-json"');

	assert.equal(response.status, 400);

	assert.deepEqual(response.body, {
		message: "Request body contains invalid JSON.",
	});
});

/*
=========================
Missing project name
=========================
*/

test("POST /api/projects rejects missing project name", async () => {
	const response = await request(app).post("/api/projects").send({
		language: "JavaScript",
		status: "Planning",
		visibility: "Public",
	});

	assert.equal(response.status, 400);

	assert.deepEqual(response.body, {
		message: "Project name is required.",
	});
});

/*
=========================
Invalid status
=========================
*/

test("POST /api/projects rejects invalid status", async () => {
	const response = await request(app).post("/api/projects").send({
		name: "invalid-status-project",
		language: "JavaScript",
		status: "Finished",
		visibility: "Public",
	});

	assert.equal(response.status, 400);

	assert.deepEqual(response.body, {
		message: "Status must be Active, Beta, or Planning.",
	});
});

/*
=========================
Invalid visibility
=========================
*/

test("POST /api/projects rejects invalid visibility", async () => {
	const response = await request(app).post("/api/projects").send({
		name: "invalid-visibility-project",
		language: "JavaScript",
		status: "Planning",
		visibility: "FriendsOnly",
	});

	assert.equal(response.status, 400);

	assert.deepEqual(response.body, {
		message: "Visibility must be Public or Private.",
	});
});

/*
=========================
Invalid stars
=========================
*/

test("POST /api/projects rejects negative stars", async () => {
	const response = await request(app).post("/api/projects").send({
		name: "invalid-stars-project",
		language: "JavaScript",
		status: "Planning",
		visibility: "Public",
		stars: -1,
		forks: 0,
	});

	assert.equal(response.status, 400);

	assert.deepEqual(response.body, {
		message: "Stars must be a non-negative integer.",
	});
});

/*
=========================
Invalid forks
=========================
*/

test("POST /api/projects rejects negative forks", async () => {
	const response = await request(app).post("/api/projects").send({
		name: "invalid-forks-project",
		language: "JavaScript",
		status: "Planning",
		visibility: "Public",
		stars: 0,
		forks: -1,
	});

	assert.equal(response.status, 400);

	assert.deepEqual(response.body, {
		message: "Forks must be a non-negative integer.",
	});
});