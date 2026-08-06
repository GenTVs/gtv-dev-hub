/*
=========================
GTV Dev Hub API Server
=========================
*/

const express = require("express");
const cors = require("cors");
const { initializeDatabase } = require("./database");
const projectsRoutes = require("./routes/projectsRoutes");

const app = express();
const PORT = 3000;

/*
=========================
Middleware
=========================
*/

app.use(cors());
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

	console.error("Unhandled server error:", error);

	res.status(500).json({
		message: "An unexpected server error occurred.",
	});
});

/*
=========================
Start Server
=========================
*/

initializeDatabase();

app.listen(PORT, () => {
	console.log(`GTV Dev Hub API is running at http://localhost:${PORT}`);
});