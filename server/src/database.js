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

/*
=========================
Initialize Database
=========================
*/

function initializeDatabase() {
	database.exec(`
		CREATE TABLE IF NOT EXISTS projects (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			name TEXT NOT NULL,
			description TEXT NOT NULL DEFAULT '',
			language TEXT NOT NULL,
			status TEXT NOT NULL,
			visibility TEXT NOT NULL,
			stars INTEGER NOT NULL DEFAULT 0,
			forks INTEGER NOT NULL DEFAULT 0,
			updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
		) STRICT;
	`);

	console.log("SQLite database initialized.");
}

module.exports = {
	database,
	initializeDatabase,
};