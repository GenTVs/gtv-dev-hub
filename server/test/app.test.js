/*
=========================
GTV Dev Hub API Tests
=========================
*/

process.env.DATABASE_PATH = ":memory:";

process.env.JWT_SECRET = "gtv-dev-hub-test-secret-that-is-longer-than-32-characters";
process.env.JWT_EXPIRES_IN = "1h";

const { after, before, test } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

const app = require("../src/app");
const { database, initializeDatabase } = require("../src/database");

const { createAuthToken } = require("../src/utils/token");

let projectOwnerId;
let projectOwnerToken;
let secondUserToken;

/*
=========================
Test Setup
=========================
*/

before(() => {
	initializeDatabase();

	const projectOwnerResult = database.prepare(`
		INSERT INTO users (
			username,
			email,
			password_hash
		)
		VALUES (?, ?, ?)
	`).run("project-owner", "project-owner@example.com", "not-used-by-project-tests");

	projectOwnerId = Number(projectOwnerResult.lastInsertRowid);
	projectOwnerToken = createAuthToken(projectOwnerId);

	const secondUserResult = database.prepare(`
		INSERT INTO users (
			username,
			email,
			password_hash
		)
		VALUES (?, ?, ?)
	`).run("second-owner", "second-owner@example.com", "not-used-by-project-tests");

	secondUserToken = createAuthToken(Number(secondUserResult.lastInsertRowid));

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
	const response = await request(app).post("/api/projects").set("Authorization", `Bearer ${projectOwnerToken}`).send({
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
	const createResponse = await request(app).post("/api/projects").set("Authorization", `Bearer ${projectOwnerToken}`).send({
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

	const getCreatedResponse = await request(app).get(`/api/projects/${projectId}`).set("Authorization", `Bearer ${projectOwnerToken}`);

	assert.equal(getCreatedResponse.status, 200);
	assert.equal(getCreatedResponse.body.id, projectId);
	assert.equal(getCreatedResponse.body.status, "Planning");

	const updateResponse = await request(app).put(`/api/projects/${projectId}`).set("Authorization", `Bearer ${projectOwnerToken}`).send({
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

	const getUpdatedResponse = await request(app).get(`/api/projects/${projectId}`).set("Authorization", `Bearer ${projectOwnerToken}`);

	assert.equal(getUpdatedResponse.status, 200);
	assert.equal(getUpdatedResponse.body.description, "Temporary project after automated update.");

	const deleteResponse = await request(app).delete(`/api/projects/${projectId}`).set("Authorization", `Bearer ${projectOwnerToken}`);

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
	const response = await request(app).post("/api/projects").set("Authorization", `Bearer ${projectOwnerToken}`).send({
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
	const response = await request(app).post("/api/projects").set("Authorization", `Bearer ${projectOwnerToken}`).send({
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
	const response = await request(app).post("/api/projects").set("Authorization", `Bearer ${projectOwnerToken}`).send({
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
	const response = await request(app).post("/api/projects").set("Authorization", `Bearer ${projectOwnerToken}`).send({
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
	const response = await request(app).post("/api/projects").set("Authorization", `Bearer ${projectOwnerToken}`).send({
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

/*
=========================
Authentication Lifecycle
=========================
*/

test("Authentication lifecycle works from registration to current user", async () => {
	const registerResponse = await request(app).post("/api/auth/register").send({
		username: "auth-lifecycle-user",
		email: "auth-lifecycle@example.com",
		password: "TestingPassword123!",
	});

	assert.equal(registerResponse.status, 201);
	assert.equal(registerResponse.body.user.username, "auth-lifecycle-user");
	assert.equal(registerResponse.body.user.email, "auth-lifecycle@example.com");
	assert.equal(typeof registerResponse.body.token, "string");

	const loginResponse = await request(app).post("/api/auth/login").send({
		identifier: "auth-lifecycle-user",
		password: "TestingPassword123!",
	});

	assert.equal(loginResponse.status, 200);
	assert.equal(loginResponse.body.user.username, "auth-lifecycle-user");
	assert.equal(typeof loginResponse.body.token, "string");

	const meResponse = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${loginResponse.body.token}`);

	assert.equal(meResponse.status, 200);
	assert.equal(meResponse.body.username, "auth-lifecycle-user");
	assert.equal(meResponse.body.email, "auth-lifecycle@example.com");
});

/*
=========================
Duplicate Registration
=========================
*/

test("POST /api/auth/register rejects duplicate username and email", async () => {
	const originalUser = {
		username: "duplicate-user",
		email: "duplicate@example.com",
		password: "TestingPassword123!",
	};

	const firstResponse = await request(app).post("/api/auth/register").send(originalUser);

	assert.equal(firstResponse.status, 201);

	const duplicateUsernameResponse = await request(app).post("/api/auth/register").send({
		username: "duplicate-user",
		email: "different@example.com",
		password: "TestingPassword123!",
	});

	assert.equal(duplicateUsernameResponse.status, 409);
	assert.equal(duplicateUsernameResponse.body.message, "Username is already in use.");

	const duplicateEmailResponse = await request(app).post("/api/auth/register").send({
		username: "different-user",
		email: "duplicate@example.com",
		password: "TestingPassword123!",
	});

	assert.equal(duplicateEmailResponse.status, 409);
	assert.equal(duplicateEmailResponse.body.message, "Email address is already in use.");
});

/*
=========================
Invalid Registration
=========================
*/

test("POST /api/auth/register rejects a short password", async () => {
	const response = await request(app).post("/api/auth/register").send({
		username: "short-password-user",
		email: "short-password@example.com",
		password: "short",
	});

	assert.equal(response.status, 400);

	assert.equal(response.body.message, "Password must contain between 8 and 128 characters.");
});

/*
=========================
Invalid Login
=========================
*/

test("POST /api/auth/login rejects an incorrect password", async () => {
	await request(app).post("/api/auth/register").send({
		username: "wrong-password-user",
		email: "wrong-password@example.com",
		password: "CorrectPassword123!",
	});

	const response = await request(app).post("/api/auth/login").send({
		identifier: "wrong-password-user",
		password: "WrongPassword123!",
	});

	assert.equal(response.status, 401);

	assert.equal(response.body.message, "Invalid username, email, or password.");
});

/*
=========================
Missing Authentication
=========================
*/

test("GET /api/auth/me rejects a missing authentication token", async () => {
	const response = await request(app).get("/api/auth/me");

	assert.equal(response.status, 401);

	assert.equal(response.body.message, "Authentication is required.");
});

/*
=========================
Invalid Authentication
=========================
*/

test("GET /api/auth/me rejects an invalid authentication token", async () => {
	const response = await request(app).get("/api/auth/me").set("Authorization", "Bearer definitely-not-a-valid-token");

	assert.equal(response.status, 401);

	assert.equal(response.body.message, "Invalid or expired authentication token.");
});

/*
=========================
Logged-out creation
=========================
*/

test("POST /api/projects requires authentication", async () => {
	const response = await request(app).post("/api/projects").send({
		name: "unauthorized-project",
		language: "JavaScript",
		status: "Planning",
		visibility: "Public",
	});

	assert.equal(response.status, 401);
	assert.equal(response.body.message, "Authentication is required.");
});

/*
=========================
Ownership protection
=========================
*/

test("Project owners cannot modify another user's project", async () => {
	const createResponse = await request(app).post("/api/projects").set("Authorization", `Bearer ${projectOwnerToken}`).send({
		name: "ownership-test",
		description: "Testing project ownership.",
		language: "JavaScript",
		status: "Planning",
		visibility: "Public",
		stars: 0,
		forks: 0,
	});

	const projectId = createResponse.body.id;

	const updateResponse = await request(app).put(`/api/projects/${projectId}`).set("Authorization", `Bearer ${secondUserToken}`).send({
		name: "ownership-test",
		description: "Unauthorized update.",
		language: "JavaScript",
		status: "Active",
		visibility: "Public",
		stars: 0,
		forks: 0,
	});

	assert.equal(updateResponse.status, 403);
	assert.equal(updateResponse.body.message, "Only the project owner can modify this project.");

	const deleteResponse = await request(app).delete(`/api/projects/${projectId}`).set("Authorization", `Bearer ${secondUserToken}`);

	assert.equal(deleteResponse.status, 403);

	await request(app).delete(`/api/projects/${projectId}`).set("Authorization", `Bearer ${projectOwnerToken}`);
});

/*
=========================
Private visibility
=========================
*/

test("Private projects are only visible to their owner", async () => {
	const createResponse = await request(app).post("/api/projects").set("Authorization", `Bearer ${projectOwnerToken}`).send({
		name: "private-project",
		description: "Private ownership test.",
		language: "JavaScript",
		status: "Active",
		visibility: "Private",
		stars: 0,
		forks: 0,
	});

	const projectId = createResponse.body.id;

	const publicListResponse = await request(app).get("/api/projects");

	assert.equal(publicListResponse.body.some((project) => project.id === projectId), false);

	const ownerListResponse = await request(app).get("/api/projects").set("Authorization", `Bearer ${projectOwnerToken}`);

	assert.equal(ownerListResponse.body.some((project) => project.id === projectId), true);

	const secondUserListResponse = await request(app).get("/api/projects").set("Authorization", `Bearer ${secondUserToken}`);

	assert.equal(secondUserListResponse.body.some((project) => project.id === projectId), false);

	const publicDetailResponse = await request(app).get(`/api/projects/${projectId}`);

	assert.equal(publicDetailResponse.status, 404);

	const ownerDetailResponse = await request(app).get(`/api/projects/${projectId}`).set("Authorization", `Bearer ${projectOwnerToken}`);

	assert.equal(ownerDetailResponse.status, 200);

	await request(app).delete(`/api/projects/${projectId}`).set("Authorization", `Bearer ${projectOwnerToken}`);
});

/*
=========================
Add registration validation tests (Invalid username)
=========================
*/

test("POST /api/auth/register rejects invalid username characters", async () => {
	const response = await request(app).post("/api/auth/register").send({
		username: "invalid user!",
		email: "invalid-username@example.com",
		password: "TestingPassword123!",
	});

	assert.equal(response.status, 400);
	assert.equal(response.body.message, "Username may only contain letters, numbers, underscores, and hyphens.");
});

/*
=========================
Add registration validation tests (Invalid email)
=========================
*/

test("POST /api/auth/register rejects an invalid email address", async () => {
	const response = await request(app).post("/api/auth/register").send({
		username: "invalid-email-user",
		email: "not-an-email",
		password: "TestingPassword123!",
	});

	assert.equal(response.status, 400);
	assert.equal(response.body.message, "A valid email address is required.");
});

/*
=========================
Confirm login works with email
=========================
*/

test("POST /api/auth/login accepts an email address", async () => {
	await request(app).post("/api/auth/register").send({
		username: "email-login-user",
		email: "email-login@example.com",
		password: "TestingPassword123!",
	});

	const response = await request(app).post("/api/auth/login").send({
		identifier: "EMAIL-LOGIN@EXAMPLE.COM",
		password: "TestingPassword123!",
	});
	
	assert.equal(response.status, 200);
	assert.equal(response.body.user.username, "email-login-user");
	assert.equal(response.body.user.email, "email-login@example.com");
	assert.equal(typeof response.body.token, "string");
});

/*
=========================
Ensure passwords never leak trhough the API
=========================
*/

test("Authentication responses never expose password hashes", async () => {
	const registerResponse = await request(app).post("/api/auth/register").send({
		username: "password-safety-user",
		email: "password-safety@example.com",
		password: "TestingPassword123!",
	});

	assert.equal(registerResponse.status, 201);
	assert.equal("password" in registerResponse.body.user, false);
	assert.equal("passwordHash" in registerResponse.body.user, false);
	assert.equal("password_hash" in registerResponse.body.user, false);

	const loginResponse = await request(app).post("/api/auth/login").send({
		identifier: "password-safety-user",
		password: "TestingPassword123!",
	});

	assert.equal(loginResponse.status, 200);
	assert.equal("password" in loginResponse.body.user, false);
	assert.equal("passwordHash" in loginResponse.body.user, false);
	assert.equal("password_hash" in loginResponse.body.user, false);
});

/*
=========================
Finish permission regressions tests
=========================
*/

test("PUT and DELETE /api/projects require authentication", async () => {
	const createResponse = await request(app).post("/api/projects").set("Authorization", `Bearer ${projectOwnerToken}`).send({
		name: "authentication-required-test",
		description: "Testing protected project mutations.",
		language: "JavaScript",
		status: "Planning",
		visibility: "Public",
		stars: 0,
		forks: 0,
	});

	const projectId = createResponse.body.id;

	const updateResponse = await request(app).put(`/api/projects/${projectId}`).send({
		name: "unauthorized-update",
		description: "This update should fail.",
		language: "JavaScript",
		status: "Active",
		visibility: "Public",
		stars: 0,
		forks: 0,
	});

	assert.equal(updateResponse.status, 401);
	assert.equal(updateResponse.body.message, "Authentication is required.");

	const deleteResponse = await request(app).delete(`/api/projects/${projectId}`);

	assert.equal(deleteResponse.status, 401);
	assert.equal(deleteResponse.body.message, "Authentication is required.");

	await request(app).delete(`/api/projects/${projectId}`).set("Authorization", `Bearer ${projectOwnerToken}`);
});

/*
=========================
Other users cannot directly retrieve Private projects
=========================
*/

test("Private project details are hidden from other users", async () => {
	const createResponse = await request(app).post("/api/projects").set("Authorization", `Bearer ${projectOwnerToken}`).send({
		name: "private-detail-test",
		description: "Testing private project detail protection.",
		language: "JavaScript",
		status: "Active",
		visibility: "Private",
		stars: 0,
		forks: 0,
	});

	const projectId = createResponse.body.id;

	const response = await request(app).get(`/api/projects/${projectId}`).set("Authorization", `Bearer ${secondUserToken}`);

	assert.equal(response.status, 404);
	assert.equal(response.body.message, "Project not found.");

	await request(app).delete(`/api/projects/${projectId}`).set("Authorization", `Bearer ${projectOwnerToken}`);
});

/*
=========================
Protect legacy projects permanently
=========================
*/

test("Legacy projects cannot be modified or deleted by authenticated users", async () => {
	const updateResponse = await request(app).put("/api/projects/1").set("Authorization", `Bearer ${projectOwnerToken}`).send({
		name: "modified-legacy-project",
		description: "This update must not succeed.",
		language: "JavaScript",
		status: "Active",
		visibility: "Public",
		stars: 0,
		forks: 0,
	});

	assert.equal(updateResponse.status, 403);
	assert.equal(updateResponse.body.message, "Only the project owner can modify this project.");

	const deleteResponse = await request(app).delete("/api/projects/1").set("Authorization", `Bearer ${projectOwnerToken}`);

	assert.equal(deleteResponse.status, 403);
	assert.equal(deleteResponse.body.message, "Only the project owner can modify this project.");
});