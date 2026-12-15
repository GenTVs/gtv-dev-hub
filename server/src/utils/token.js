const jwt = require("jsonwebtoken");

const TOKEN_ISSUER = "gtv-dev-hub";

function getJwtSecret() {
	const secret = process.env.JWT_SECRET;

	if (typeof secret !== "string" || secret.length < 32) {
		throw new Error("JWT_SECRET must contain at least 32 characters.");
	}

	return secret;
}

function createAuthToken(userId) {
	return jwt.sign({}, getJwtSecret(), {
		algorithm: "HS256",
		subject: String(userId),
		issuer: TOKEN_ISSUER,
		expiresIn: process.env.JWT_EXPIRES_IN || "7d",
	});
}

function verifyAuthToken(token) {
	return jwt.verify(token, getJwtSecret(), {
		algorithms: ["HS256"],
		issuer: TOKEN_ISSUER,
	});
}

module.exports = {
	getJwtSecret,
	createAuthToken,
	verifyAuthToken,
};