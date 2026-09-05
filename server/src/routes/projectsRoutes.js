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
		p.language,
		p.status,
		p.visibility,
		p.stars,
		p.forks,
		p.owner_id AS "ownerId",
		u.username AS "ownerUsername",
		p.updated_at AS "updatedAt"
	FROM projects AS p
	LEFT JOIN users AS u ON u.id = p.owner_id
`;

function getProjectById(projectId) {
	return database.prepare(`
		${PROJECT_SELECT}
		WHERE p.id = ?
	`).get(projectId);
}

function canViewProject(project, user) {
	return project.ownerId === null || project.visibility === "Public" || project.ownerId === user?.id;
}

/*
=========================
Get All Projects
=========================
*/

router.get("/", optionalAuthenticate, (req, res) => {
	try {
		let projects;

		if (req.user) {
			projects = database.prepare(`
				${PROJECT_SELECT}
				WHERE
					p.owner_id IS NULL
					OR p.visibility = 'Public'
					OR p.owner_id = ?
				ORDER BY p.updated_at DESC, p.id DESC
			`).all(req.user.id);
		} else {
			projects = database.prepare(`
				${PROJECT_SELECT}
				WHERE
					p.owner_id IS NULL
					OR p.visibility = 'Public'
				ORDER BY p.updated_at DESC, p.id DESC
			`).all();
		}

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
Get Project By ID
=========================
*/

router.get("/:projectId", optionalAuthenticate, (req, res) => {
	try {
		const projectId = Number(req.params.projectId);

		if (!Number.isInteger(projectId) || projectId < 1) {
			return res.status(400).json({
				message: "Project ID must be a positive integer.",
			});
		}

		const project = getProjectById(projectId);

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
			language,
			status,
			visibility,
			stars = 0,
			forks = 0,
		} = req.body ?? {};

		const trimmedName = typeof name === "string" ? name.trim() : "";
		const trimmedDescription = typeof description === "string" ? description.trim() : "";
		const trimmedLanguage = typeof language === "string" ? language.trim() : "";

		const allowedStatuses = ["Active", "Beta", "Planning"];
		const allowedVisibilities = ["Public", "Private"];

		if (!trimmedName) {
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
				language,
				status,
				visibility,
				stars,
				forks,
				owner_id,
				updated_at
			)
			VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
		`).run(
			trimmedName,
			trimmedDescription,
			trimmedLanguage,
			status,
			visibility,
			stars,
			forks,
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

		if (!Number.isInteger(projectId) || projectId < 1) {
			return res.status(400).json({
				message: "Project ID must be a positive integer.",
			});
		}

		const existingProject = getProjectById(projectId);

		if (!existingProject) {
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
			language,
			status,
			visibility,
			stars = 0,
			forks = 0,
		} = req.body ?? {};

		const trimmedName = typeof name === "string" ? name.trim() : "";
		const trimmedDescription = typeof description === "string" ? description.trim() : "";
		const trimmedLanguage = typeof language === "string" ? language.trim() : "";

		const allowedStatuses = ["Active", "Beta", "Planning"];
		const allowedVisibilities = ["Public", "Private"];

		if (!trimmedName) {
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
				language = ?,
				status = ?,
				visibility = ?,
				stars = ?,
				forks = ?,
				updated_at = ?
			WHERE id = ?
		`).run(
			trimmedName,
			trimmedDescription,
			trimmedLanguage,
			status,
			visibility,
			stars,
			forks,
			updatedAt,
			projectId
		);

		if (updateResult.changes === 0) {
			return res.status(404).json({
				message: "Project not found.",
			});
		}

		const updatedProject = getProjectById(projectId);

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

		if (!Number.isInteger(projectId) || projectId < 1) {
			return res.status(400).json({
				message: "Project ID must be a positive integer.",
			});
		}

		const deletedProject = getProjectById(projectId);

		if (!deletedProject) {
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

module.exports = router;