/*
=========================
GTV Dev Hub Express App
=========================
*/

const express = require("express");
const cors = require("cors");
const projectsRoutes = require("./routes/projectsRoutes");

const app = express();

const authRoutes = require("./routes/authRoutes");

/*
=========================
Middleware
=========================
*/

app.use(cors());
app.use((req, res, next) => {
	res.set("Cache-Control", "no-store");
	next();
});
app.use(express.json());

/*
=========================
General Routes
=========================
*/

app.get("/", (req, res) => {
	res.json({
		message: "GTV Dev Hub API is running.",
	});
});

app.get("/api/health", (req, res) => {
	res.json({
		status: "ok",
		service: "gtv-dev-hub-api",
	});
});

/*
=========================
API Routes
=========================
*/

app.use("/api/auth", authRoutes);
app.use("/api/projects", projectsRoutes);

/*
=========================
Not Found Handler
=========================
*/

app.use((req, res) => {
	res.status(404).json({
		message: "API route not found.",
	});
});

/*
=========================
Global Error Handler
=========================
*/

app.use((error, req, res, next) => {
	if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
		return res.status(400).json({
			message: "Request body contains invalid JSON.",
		});
	}

	if (error.status === 413) return res.status(413).json({ message: "Request exceeds 100 KB." });
	console.error("Unhandled server error:", error.name);

	res.status(500).json({
		message: "An unexpected server error occurred.",
	});
});

module.exports = app;