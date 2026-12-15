/*
=========================
Project Routes
=========================
*/

const express = require("express");
const { database } = require("../database");
const { authenticate, optionalAuthenticate } = require("../middleware/authenticate");

const router = express.Router();

const PROJECT_SELECT = `
	SELECT
		p.id,
		p.name,
		p.description,
		p.readme,
		p.language,
		p.status,
		p.visibility,
		(SELECT count(*) FROM stars WHERE project_id = p.id) AS stars,
		EXISTS(SELECT 1 FROM stars WHERE project_id = p.id AND user_id = :viewer) AS starred,
		(SELECT count(*) FROM projects child WHERE child.parent_id = p.id AND (child.visibility = 'Public' OR child.owner_id = :viewer)) AS forks,
		parent.id AS parentId,
		parent.name AS parentName,
		p.owner_id AS "ownerId",
		u.username AS "ownerUsername",
		p.updated_at AS "updatedAt"
	FROM projects AS p
	LEFT JOIN projects parent ON parent.id = p.parent_id AND (parent.visibility = 'Public' OR parent.owner_id = :viewer)
	LEFT JOIN users AS u ON u.id = p.owner_id
`;

function getProjectById(projectId, viewer = null) {
	return database.prepare(`
		${PROJECT_SELECT}
		WHERE p.id = ?
	`).get({ viewer }, projectId);
}

function canViewProject(project, user) {
	return project.visibility === "Public" || project.ownerId === user?.id;
}

/*
=========================
Get All Projects
=========================
*/

router.get("/", optionalAuthenticate, (req, res) => {
	try {
		const projects = database.prepare(`
			${PROJECT_SELECT}
			WHERE p.visibility = 'Public' OR p.owner_id = :viewer
			ORDER BY p.updated_at DESC, p.id DESC
		`).all({ viewer: req.user?.id ?? null });

		res.json(projects);
	} catch (error) {
		console.error("Failed to retrieve projects:", error);

		res.status(500).json({
			message: "Failed to retrieve projects.",
		});
	}
});

/*
=========================
Recent activity and project details
=========================
*/

router.get("/activity", optionalAuthenticate, (req, res) => {
	const events = database.prepare(`
		SELECT a.id, a.action, a.created_at, u.username, p.name, p.id AS projectId
		FROM activity a
		JOIN users u ON u.id = a.user_id
		JOIN projects p ON p.id = a.project_id
		WHERE p.visibility = 'Public' OR p.owner_id = ?
		ORDER BY a.id DESC LIMIT 12
	`).all(req.user?.id ?? null);

	res.json(events);
});

router.get("/:projectId", optionalAuthenticate, (req, res) => {
	try {
		const projectId = Number(req.params.projectId);

		if (!Number.isSafeInteger(projectId) || projectId < 1) {
			return res.status(400).json({
				message: "Project ID must be a positive integer.",
			});
		}

		const project = getProjectById(projectId, req.user?.id);

		if (!project || !canViewProject(project, req.user)) {
			return res.status(404).json({
				message: "Project not found.",
			});
		}

		res.json(project);
	} catch (error) {
		console.error("Failed to retrieve project:", error);

		res.status(500).json({
			message: "Failed to retrieve project.",
		});
	}
});

/*
=========================
Create Project
=========================
*/

router.post("/", authenticate, (req, res) => {
	try {
		const {
			name,
			description = "",
			readme,
			language,
			status,
			visibility,
			stars = 0,
			forks = 0,
		} = req.body ?? {};

		if (readme !== undefined && typeof readme !== "string") {
			return res.status(400).json({ message: "README must be text." });
		}

		const trimmedName = typeof name === "string" ? name.trim() : "";
		const trimmedDescription = typeof description === "string" ? description.trim() : "";
		const trimmedLanguage = typeof language === "string" ? language.trim() : "";

		const allowedStatuses = ["Active", "Beta", "Planning"];
		const allowedVisibilities = ["Public", "Private"];

		if (!trimmedName || trimmedName.includes("\0")) {
			return res.status(400).json({
				message: "Project name is required.",
			});
		}

		if (!trimmedLanguage) {
			return res.status(400).json({
				message: "Project language is required.",
			});
		}

		if (!allowedStatuses.includes(status)) {
			return res.status(400).json({
				message: "Status must be Active, Beta, or Planning.",
			});
		}

		if (!allowedVisibilities.includes(visibility)) {
			return res.status(400).json({
				message: "Visibility must be Public or Private.",
			});
		}

		if (!Number.isInteger(stars) || stars < 0) {
			return res.status(400).json({
				message: "Stars must be a non-negative integer.",
			});
		}

		if (!Number.isInteger(forks) || forks < 0) {
			return res.status(400).json({
				message: "Forks must be a non-negative integer.",
			});
		}

		const updatedAt = new Date().toISOString();

		const insertResult = database.prepare(`
			INSERT INTO projects (
				name,
				description,
				readme,
				language,
				status,
				visibility,
				stars,
				forks,
				owner_id,
				updated_at
			)
			VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
		`).run(
			trimmedName,
			trimmedDescription,
			readme ?? "",
			trimmedLanguage,
			status,
			visibility,
			0,
			0,
			req.user.id,
			updatedAt
		);

		const newProject = getProjectById(insertResult.lastInsertRowid);

		res.status(201).json(newProject);
	} catch (error) {
		console.error("Failed to create project:", error);

		res.status(500).json({
			message: "Failed to create project.",
		});
	}
});

/*
=========================
Update Project
=========================
*/

router.put("/:projectId", authenticate, (req, res) => {
	try {
		const projectId = Number(req.params.projectId);

		if (!Number.isSafeInteger(projectId) || projectId < 1) {
			return res.status(400).json({
				message: "Project ID must be a positive integer.",
			});
		}

		const existingProject = getProjectById(projectId, req.user?.id);

		if (!existingProject || !canViewProject(existingProject, req.user)) {
			return res.status(404).json({
				message: "Project not found.",
			});
		}

		if (existingProject.ownerId !== req.user.id) {
			return res.status(403).json({
				message: "Only the project owner can modify this project.",
			});
		}

		const {
			name,
			description = "",
			readme,
			language,
			status,
			visibility,
			stars = 0,
			forks = 0,
		} = req.body ?? {};

		if (readme !== undefined && typeof readme !== "string") {
			return res.status(400).json({ message: "README must be text." });
		}

		const trimmedName = typeof name === "string" ? name.trim() : "";
		const trimmedDescription = typeof description === "string" ? description.trim() : "";
		const trimmedLanguage = typeof language === "string" ? language.trim() : "";

		const allowedStatuses = ["Active", "Beta", "Planning"];
		const allowedVisibilities = ["Public", "Private"];

		if (!trimmedName || trimmedName.includes("\0")) {
			return res.status(400).json({
				message: "Project name is required.",
			});
		}

		if (!trimmedLanguage) {
			return res.status(400).json({
				message: "Project language is required.",
			});
		}

		if (!allowedStatuses.includes(status)) {
			return res.status(400).json({
				message: "Status must be Active, Beta, or Planning.",
			});
		}

		if (!allowedVisibilities.includes(visibility)) {
			return res.status(400).json({
				message: "Visibility must be Public or Private.",
			});
		}

		if (!Number.isInteger(stars) || stars < 0) {
			return res.status(400).json({
				message: "Stars must be a non-negative integer.",
			});
		}

		if (!Number.isInteger(forks) || forks < 0) {
			return res.status(400).json({
				message: "Forks must be a non-negative integer.",
			});
		}

		const updatedAt = new Date().toISOString();

		const updateResult = database.prepare(`
			UPDATE projects
			SET
				name = ?,
				description = ?,
				readme = ?,
				language = ?,
				status = ?,
				visibility = ?,
				updated_at = ?
			WHERE id = ?
		`).run(
			trimmedName,
			trimmedDescription,
			readme ?? existingProject.readme,
			trimmedLanguage,
			status,
			visibility,
			updatedAt,
			projectId
		);

		if (updateResult.changes === 0) {
			return res.status(404).json({
				message: "Project not found.",
			});
		}

		const updatedProject = getProjectById(projectId, req.user?.id);

		res.json(updatedProject);
	} catch (error) {
		console.error("Failed to update project:", error);

		res.status(500).json({
			message: "Failed to update project.",
		});
	}
});

/*
=========================
Delete Project
=========================
*/

router.delete("/:projectId", authenticate, (req, res) => {
	try {
		const projectId = Number(req.params.projectId);

		if (!Number.isSafeInteger(projectId) || projectId < 1) {
			return res.status(400).json({
				message: "Project ID must be a positive integer.",
			});
		}

		const deletedProject = getProjectById(projectId, req.user?.id);

		if (!deletedProject || !canViewProject(deletedProject, req.user)) {
			return res.status(404).json({
				message: "Project not found.",
			});
		}

		if (deletedProject.ownerId !== req.user.id) {
			return res.status(403).json({
				message: "Only the project owner can modify this project.",
			});
		}

		database.prepare("DELETE FROM projects WHERE id = ?").run(projectId);

		res.json({
			message: "Project deleted successfully.",
			project: deletedProject,
		});
	} catch (error) {
		console.error("Failed to delete project:", error);

		res.status(500).json({
			message: "Failed to delete project.",
		});
	}
});

router.use("/:projectId", optionalAuthenticate, (req, res, next) => {
	const id = Number(req.params.projectId);
	if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ message: "Invalid project ID." });

	const project = getProjectById(id, req.user?.id);
	if (!project || !canViewProject(project, req.user)) return res.status(404).json({ message: "Project not found." });

	req.project = project;
	next();
});

function changeStar(req, res) {
	const sql = req.method === "PUT" ? "INSERT OR IGNORE INTO stars VALUES (?, ?)" : "DELETE FROM stars WHERE project_id = ? AND user_id = ?";
	database.prepare(sql).run(req.project.id, req.user.id);
	res.json(getProjectById(req.project.id, req.user.id));
}

router.put("/:projectId/star", authenticate, changeStar);
router.delete("/:projectId/star", authenticate, changeStar);

router.post("/:projectId/fork", authenticate, (req, res) => {
	const result = database.prepare(`
		INSERT INTO projects (name, description, readme, language, status, visibility, owner_id, parent_id, updated_at)
		SELECT name || '-fork', description, readme, language, status, visibility, ?, id, ?
		FROM projects WHERE id = ?
	`).run(req.user.id, new Date().toISOString(), req.project.id);

	res.status(201).json(getProjectById(result.lastInsertRowid, req.user.id));
});

router.use("/:projectId", require("./core"));

module.exports = router;