/*
=========================
Project Routes
=========================
*/

const express = require("express");
const { database } = require("../database");

const router = express.Router();

/*
=========================
Get All Projects
=========================
*/

router.get("/", (req, res) => {
	try {
		const projects = database.prepare(`
			SELECT
				id,
				name,
				description,
				language,
				status,
				visibility,
				stars,
				forks,
				updated_at AS "updatedAt"
			FROM projects
			ORDER BY updated_at DESC, id DESC
		`).all();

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

router.get("/:projectId", (req, res) => {
	try {
		const projectId = Number(req.params.projectId);

		if (!Number.isInteger(projectId) || projectId < 1) {
			return res.status(400).json({
				message: "Project ID must be a positive integer.",
			});
		}

		const project = database.prepare(`
			SELECT
				id,
				name,
				description,
				language,
				status,
				visibility,
				stars,
				forks,
				updated_at AS "updatedAt"
			FROM projects
			WHERE id = ?
		`).get(projectId);

		if (!project) {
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

router.post("/", (req, res) => {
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
				updated_at
			)
			VALUES (?, ?, ?, ?, ?, ?, ?, ?)
		`).run(
			trimmedName,
			trimmedDescription,
			trimmedLanguage,
			status,
			visibility,
			stars,
			forks,
			updatedAt
		);

		const newProject = database.prepare(`
			SELECT
				id,
				name,
				description,
				language,
				status,
				visibility,
				stars,
				forks,
				updated_at AS "updatedAt"
			FROM projects
			WHERE id = ?
		`).get(insertResult.lastInsertRowid);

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

router.put("/:projectId", (req, res) => {
	try {
		const projectId = Number(req.params.projectId);

		if (!Number.isInteger(projectId) || projectId < 1) {
			return res.status(400).json({
				message: "Project ID must be a positive integer.",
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

		const updatedProject = database.prepare(`
			SELECT
				id,
				name,
				description,
				language,
				status,
				visibility,
				stars,
				forks,
				updated_at AS "updatedAt"
			FROM projects
			WHERE id = ?
		`).get(projectId);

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

router.delete("/:projectId", (req, res) => {
	try {
		const projectId = Number(req.params.projectId);

		if (!Number.isInteger(projectId) || projectId < 1) {
			return res.status(400).json({
				message: "Project ID must be a positive integer.",
			});
		}

		const deletedProject = database.prepare(`
			SELECT
				id,
				name,
				description,
				language,
				status,
				visibility,
				stars,
				forks,
				updated_at AS "updatedAt"
			FROM projects
			WHERE id = ?
		`).get(projectId);

		if (!deletedProject) {
			return res.status(404).json({
				message: "Project not found.",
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