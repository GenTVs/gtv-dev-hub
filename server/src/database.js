/*
=========================
SQLite Database
=========================
*/

const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");

const defaultDataDirectory = path.join(__dirname, "..", "data");

const databasePath = process.env.DATABASE_PATH || path.join(defaultDataDirectory, "gtv-dev-hub.db");

if (databasePath !== ":memory:") {
	fs.mkdirSync(path.dirname(databasePath), {
		recursive: true,
	});
}

const database = new DatabaseSync(databasePath);

database.exec("PRAGMA foreign_keys = ON;");

/*
=========================
Initialize Database
=========================
*/

function initializeDatabase() {
	database.exec(`
		CREATE TABLE IF NOT EXISTS users (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			username TEXT NOT NULL COLLATE NOCASE UNIQUE,
			email TEXT NOT NULL COLLATE NOCASE UNIQUE,
			password_hash TEXT NOT NULL,
			created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
		) STRICT;
		 
		CREATE TABLE IF NOT EXISTS projects (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			name TEXT NOT NULL,
			description TEXT NOT NULL DEFAULT '',
			language TEXT NOT NULL,
			status TEXT NOT NULL,
			visibility TEXT NOT NULL,
			stars INTEGER NOT NULL DEFAULT 0,
			forks INTEGER NOT NULL DEFAULT 0,
			owner_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
			updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
		) STRICT;
	`);

	const projectColumns = database.prepare("PRAGMA table_info(projects)").all();

	const hasOwnerId = projectColumns.some((column) => column.name === "owner_id");

	if (!hasOwnerId) {
		database.exec(`
			ALTER TABLE projects
			ADD COLUMN owner_id INTEGER REFERENCES users(id) ON DELETE SET NULL;
		`);

		console.log("Database migration applied: projects.owner_id added.");
	}

	database.exec(`
		CREATE TABLE IF NOT EXISTS stars (
			project_id INTEGER NOT NULL REFERENCES projects ON DELETE CASCADE,
			user_id INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,
			PRIMARY KEY (project_id, user_id)
		) STRICT;

		CREATE INDEX IF NOT EXISTS idx_projects_owner_id
		ON projects(owner_id);
	`);

	if (!projectColumns.some((column) => column.name === "readme")) {
		database.exec("ALTER TABLE projects ADD COLUMN readme TEXT NOT NULL DEFAULT ''");
	}

	if (!projectColumns.some((column) => column.name === "parent_id")) {
		database.exec("ALTER TABLE projects ADD COLUMN parent_id INTEGER REFERENCES projects(id) ON DELETE SET NULL");
	}

	console.log("SQLite database initialized.");
}

module.exports = {
	database,
	initializeDatabase,
};