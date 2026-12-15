const { database } = require("../database");
const { verifyAuthToken } = require("../utils/token");

function readAuthenticatedUser(req) {
	const authorizationHeader = req.get("Authorization");

	if (!authorizationHeader) {
		return null;
	}

	if (!authorizationHeader.startsWith("Bearer ")) {
		throw new Error("Invalid authorization header.");
	}

	const token = authorizationHeader.slice(7).trim();

	if (!token) {
		throw new Error("Authentication token is missing.");
	}

	const payload = verifyAuthToken(token);
	const userId = Number(payload.sub);

	if (!Number.isSafeInteger(userId) || userId < 1 || !database.prepare("SELECT 1 FROM users WHERE id = ?").get(userId)) {
		throw new Error("Invalid authenticated user.");
	}

	return {
		id: userId,
	};
}

function authenticate(req, res, next) {
	try {
		const user = readAuthenticatedUser(req);

		if (!user) {
			return res.status(401).json({
				message: "Authentication is required.",
			});
		}

		req.user = user;

		next();
	} catch (error) {
		return res.status(401).json({
			message: "Invalid or expired authentication token.",
		});
	}
}

function optionalAuthenticate(req, res, next) {
	try {
		const user = readAuthenticatedUser(req);

		if (user) {
			req.user = user;
		}

		next();
	} catch (error) {
		return res.status(401).json({
			message: "Invalid or expired authentication token.",
		});
	}
}

module.exports = {
	authenticate,
	optionalAuthenticate,
};