/*
=========================
Database Seed
=========================
*/

const {
	database,
	initializeDatabase,
} = require("./database");

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const now = Date.now();

const projects = [
	{
		id: 1,
		name: "gtv-dev-hub",
		description: "GitHub-inspired developer platform for the GTV Community.",
		language: "JavaScript",
		status: "Active",
		visibility: "Public",
		stars: 12,
		forks: 3,
		updatedAt: new Date(now - 2 * HOUR).toISOString(),
	},
	{
		id: 2,
		name: "mia-bot",
		description: "Creative AI personality bot with memory and TTS system.",
		language: "Node.js",
		status: "Beta",
		visibility: "Private",
		stars: 8,
		forks: 2,
		updatedAt: new Date(now - DAY).toISOString(),
	},
	{
		id: 3,
		name: "tina-support",
		description: "Support system bot with tickets, FAQ, and role panels.",
		language: "JavaScript",
		status: "Active",
		visibility: "Public",
		stars: 5,
		forks: 1,
		updatedAt: new Date(now - 3 * DAY).toISOString(),
	},
	{
		id: 4,
		name: "chatgtv-core",
		description: "Main AI assistant system powering ChatGTV.",
		language: "Python",
		status: "Planning",
		visibility: "Private",
		stars: 15,
		forks: 4,
		updatedAt: new Date(now - 7 * DAY).toISOString(),
	},
];

/*
=========================
Seed Projects
=========================
*/

function seedProjects() {
	initializeDatabase();

	const countResult = database
		.prepare("SELECT COUNT(*) AS count FROM projects")
		.get();

	if (countResult.count > 0) {
		console.log(
			`Seed skipped. The projects table already contains ${countResult.count} project(s).`
		);

		return;
	}

	const insertProject = database.prepare(`
		INSERT INTO projects (
			id,
			name,
			description,
			language,
			status,
			visibility,
			stars,
			forks,
			updated_at
		)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
	`);

	database.exec("BEGIN TRANSACTION");

	try {
		for (const project of projects) {
			insertProject.run(
				project.id,
				project.name,
				project.description,
				project.language,
				project.status,
				project.visibility,
				project.stars,
				project.forks,
				project.updatedAt
			);
		}

		database.exec("COMMIT");

		const insertedProjects = database
			.prepare(`
				SELECT
					id,
					name,
					status,
					visibility,
					updated_at
				FROM projects
				ORDER BY id
			`)
			.all();

		console.log(`${insertedProjects.length} projects inserted successfully.`);
		console.table(insertedProjects);
	} catch (error) {
		database.exec("ROLLBACK");
		throw error;
	}
}

/*
=========================
Run Seed
=========================
*/

try {
	seedProjects();
} catch (error) {
	console.error("Database seed failed:", error);
	process.exitCode = 1;
} finally {
	database.close();
}