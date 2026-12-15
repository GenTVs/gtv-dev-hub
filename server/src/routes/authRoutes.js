/*
=========================
Authentication Routes
=========================
*/

const express = require("express");

const { database } = require("../database");
const { authenticate } = require("../middleware/authenticate");
const { hashPassword, verifyPassword } = require("../utils/password");
const { createAuthToken } = require("../utils/token");

const router = express.Router();

function getPublicUser(userId) {
	return database.prepare(`
		SELECT
			id,
			username,
			email,
			created_at AS "createdAt"
		FROM users
		WHERE id = ?
	`).get(userId);
}

/*
=========================
Register
=========================
*/

router.post("/register", async (req, res) => {
	try {
		const { username, email, password } = req.body ?? {};

		const trimmedUsername = typeof username === "string" ? username.trim() : "";
		const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

		if (trimmedUsername.length < 3 || trimmedUsername.length > 30) {
			return res.status(400).json({
				message: "Username must contain between 3 and 30 characters.",
			});
		}

		if (!/^[A-Za-z0-9_-]+$/.test(trimmedUsername)) {
			return res.status(400).json({
				message: "Username may only contain letters, numbers, underscores, and hyphens.",
			});
		}

		if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || normalizedEmail.length > 254) {
			return res.status(400).json({
				message: "A valid email address is required.",
			});
		}

		if (typeof password !== "string" || password.length < 8 || password.length > 128) {
			return res.status(400).json({
				message: "Password must contain between 8 and 128 characters.",
			});
		}

		const existingUsername = database.prepare("SELECT id FROM users WHERE username = ?").get(trimmedUsername);

		if (existingUsername) {
			return res.status(409).json({
				message: "Username is already in use.",
			});
		}

		const existingEmail = database.prepare("SELECT id FROM users WHERE email = ?").get(normalizedEmail);

		if (existingEmail) {
			return res.status(409).json({
				message: "Email address is already in use.",
			});
		}

		const passwordHash = await hashPassword(password);

		const insertResult = database.prepare(`
			INSERT OR IGNORE INTO users (
				username,
				email,
				password_hash
			)
			VALUES (?, ?, ?)
		`).run(trimmedUsername, normalizedEmail, passwordHash);

		if (!insertResult.changes) return res.status(409).json({ message: "Username or email already in use." });

		const user = getPublicUser(insertResult.lastInsertRowid);
		const token = createAuthToken(user.id);

		res.status(201).json({
			user,
			token,
		});
	} catch (error) {
		console.error("Failed to register user:", error);

		res.status(500).json({
			message: "Failed to register user.",
		});
	}
});

/*
=========================
Login
=========================
*/

router.post("/login", async (req, res) => {
	try {
		const { identifier, password } = req.body ?? {};

		const trimmedIdentifier = typeof identifier === "string" ? identifier.trim() : "";

		if (!trimmedIdentifier || typeof password !== "string" || !password || password.length > 128) {
			return res.status(400).json({
				message: "Username or email and password are required.",
			});
		}

		const user = database.prepare(`
			SELECT
				id,
				username,
				email,
				password_hash AS "passwordHash",
				created_at AS "createdAt"
			FROM users
			WHERE username = ? OR email = ?
			LIMIT 1
		`).get(trimmedIdentifier, trimmedIdentifier);

		if (!user || !(await verifyPassword(password, user.passwordHash))) {
			return res.status(401).json({
				message: "Invalid username, email, or password.",
			});
		}

		const token = createAuthToken(user.id);

		res.json({
			user: {
				id: user.id,
				username: user.username,
				email: user.email,
				createdAt: user.createdAt,
			},
			token,
		});
	} catch (error) {
		console.error("Failed to log in user:", error);

		res.status(500).json({
			message: "Failed to log in user.",
		});
	}
});

/*
=========================
Current User
=========================
*/

router.get("/me", authenticate, (req, res) => {
	try {
		const user = getPublicUser(req.user.id);

		if (!user) {
			return res.status(404).json({
				message: "User not found.",
			});
		}

		res.json(user);
	} catch (error) {
		console.error("Failed to retrieve current user:", error);

		res.status(500).json({
			message: "Failed to retrieve current user.",
		});
	}
});

module.exports = router;