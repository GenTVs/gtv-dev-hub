/*
=========================
SQLite Database
=========================
*/

const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");

const dataDirectory = path.join(__dirname, "..", "data");

fs.mkdirSync(dataDirectory, {
	recursive: true,
});

const databasePath = path.join(
	dataDirectory,
	"gtv-dev-hub.db"
);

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