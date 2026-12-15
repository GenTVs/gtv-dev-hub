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
	database.exec("BEGIN IMMEDIATE");
	try {
		migrate();
		database.exec("COMMIT");
	} catch (error) {
		database.exec("ROLLBACK");
		throw error;
	}
}

function migrate() {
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
	}

	database.exec(`
		CREATE TABLE IF NOT EXISTS stars (
			project_id INTEGER NOT NULL REFERENCES projects ON DELETE CASCADE,
			user_id INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,
			PRIMARY KEY (project_id, user_id)
		) STRICT;

		CREATE TABLE IF NOT EXISTS issues (
			id INTEGER PRIMARY KEY,
			project_id INTEGER NOT NULL REFERENCES projects ON DELETE CASCADE,
			author_id INTEGER NOT NULL REFERENCES users,
			title TEXT NOT NULL,
			body TEXT NOT NULL,
			state TEXT NOT NULL DEFAULT 'open' CHECK(state IN ('open', 'closed')),
			created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
		) STRICT;

		CREATE TABLE IF NOT EXISTS comments (
			id INTEGER PRIMARY KEY,
			issue_id INTEGER NOT NULL REFERENCES issues ON DELETE CASCADE,
			author_id INTEGER NOT NULL REFERENCES users,
			body TEXT NOT NULL,
			created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
		) STRICT;

		CREATE TABLE IF NOT EXISTS branches (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			project_id INTEGER NOT NULL REFERENCES projects ON DELETE CASCADE,
			name TEXT NOT NULL,
			UNIQUE(project_id, name)
		) STRICT;

		CREATE TRIGGER IF NOT EXISTS default_branch AFTER INSERT ON projects
		BEGIN
			INSERT INTO branches (project_id, name) VALUES (NEW.id, 'main');
		END;

		INSERT INTO branches (project_id, name)
		SELECT id, 'main' FROM projects p WHERE NOT EXISTS (
			SELECT 1 FROM branches WHERE project_id = p.id AND name = 'main'
		);

		CREATE TABLE IF NOT EXISTS commits (
			id INTEGER PRIMARY KEY,
			project_id INTEGER NOT NULL REFERENCES projects ON DELETE CASCADE,
			author_id INTEGER NOT NULL REFERENCES users,
			branch TEXT NOT NULL,
			message TEXT NOT NULL,
			created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
		) STRICT;

		CREATE TABLE IF NOT EXISTS pulls (
			id INTEGER PRIMARY KEY,
			project_id INTEGER NOT NULL REFERENCES projects ON DELETE CASCADE,
			author_id INTEGER NOT NULL REFERENCES users,
			source TEXT NOT NULL,
			target TEXT NOT NULL CHECK(target <> source),
			title TEXT NOT NULL,
			description TEXT NOT NULL,
			state TEXT NOT NULL DEFAULT 'open' CHECK(state IN ('open', 'closed', 'merged')),
			created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
		) STRICT;

		CREATE TABLE IF NOT EXISTS releases (
			id INTEGER PRIMARY KEY,
			project_id INTEGER NOT NULL REFERENCES projects ON DELETE CASCADE,
			tag TEXT NOT NULL,
			title TEXT NOT NULL,
			notes TEXT NOT NULL,
			created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
			UNIQUE(project_id, tag)
		) STRICT;

		CREATE TABLE IF NOT EXISTS activity (
			id INTEGER PRIMARY KEY,
			project_id INTEGER NOT NULL REFERENCES projects ON DELETE CASCADE,
			user_id INTEGER NOT NULL REFERENCES users,
			action TEXT NOT NULL,
			created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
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

	database.exec(`
		CREATE INDEX IF NOT EXISTS idx_parent ON projects(parent_id);

		CREATE TRIGGER IF NOT EXISTS created_project AFTER INSERT ON projects WHEN NEW.owner_id IS NOT NULL
		BEGIN
			INSERT INTO activity (project_id, user_id, action)
			VALUES (NEW.id, NEW.owner_id, CASE WHEN NEW.parent_id IS NULL THEN 'created project' ELSE 'forked project' END);
		END;

		CREATE TRIGGER IF NOT EXISTS edited_project AFTER UPDATE OF updated_at ON projects WHEN NEW.owner_id IS NOT NULL
		BEGIN
			INSERT INTO activity (project_id, user_id, action) VALUES (NEW.id, NEW.owner_id, 'edited project');
		END;

		CREATE TRIGGER IF NOT EXISTS starred_project AFTER INSERT ON stars
		BEGIN
			INSERT INTO activity (project_id, user_id, action) VALUES (NEW.project_id, NEW.user_id, 'starred project');
		END;
	`);
}

module.exports = {
	database,
	initializeDatabase,
};