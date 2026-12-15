process.env.DATABASE_PATH = ":memory:";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { database, initializeDatabase } = require("../src/database");

test("pre-ownership rows survive repeated upgrades and receive one main branch", () => {
	database.exec(`
		CREATE TABLE projects (
			id INTEGER PRIMARY KEY,
			name TEXT,
			description TEXT,
			language TEXT,
			status TEXT,
			visibility TEXT,
			stars INTEGER,
			forks INTEGER,
			updated_at TEXT
		);
		INSERT INTO projects (id, name, visibility, stars) VALUES (7, 'Legacy', 'Public', 42);
	`);
	initializeDatabase();
	initializeDatabase();
	const row = database.prepare("SELECT * FROM projects").get();
	assert.equal(row.stars, 42);
	assert.equal(row.owner_id, null);
	assert.equal(row.readme, "");
	assert.equal(row.parent_id, null);
	const branches = database.prepare("SELECT name FROM branches WHERE project_id = 7").all();
	assert.deepEqual(branches.map((item) => item.name), ["main"]);
	assert.deepEqual(database.prepare("PRAGMA foreign_key_check").all(), []);
	database.close();
});
