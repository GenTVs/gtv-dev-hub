const { randomBytes, scrypt, timingSafeEqual } = require("node:crypto");
const { promisify } = require("node:util");

const scryptAsync = promisify(scrypt);

const KEY_LENGTH = 64;
const SCRYPT_COST = 2 ** 15;
const SCRYPT_BLOCK_SIZE = 8;
const SCRYPT_PARALLELIZATION = 3;
const SCRYPT_MAX_MEMORY = 64 * 1024 * 1024;

async function deriveKey(password, salt, cost, blockSize, parallelization) {
	return scryptAsync(password, salt, KEY_LENGTH, {
		cost,
		blockSize,
		parallelization,
		maxmem: SCRYPT_MAX_MEMORY,
	});
}

async function hashPassword(password) {
	const salt = randomBytes(16);

	const derivedKey = await deriveKey(password, salt, SCRYPT_COST, SCRYPT_BLOCK_SIZE, SCRYPT_PARALLELIZATION);

	return [
		"scrypt",
		SCRYPT_COST,
		SCRYPT_BLOCK_SIZE,
		SCRYPT_PARALLELIZATION,
		salt.toString("hex"),
		derivedKey.toString("hex"),
	].join("$");
}

async function verifyPassword(password, storedHash) {
	if (typeof storedHash !== "string") {
		return false;
	}

	const parts = storedHash.split("$");

	if (parts.length !== 6) {
		return false;
	}

	const [algorithm, costValue, blockSizeValue, parallelizationValue, saltHex, hashHex] = parts;

	if (algorithm !== "scrypt" || !/^[0-9a-f]+$/i.test(saltHex) || !/^[0-9a-f]+$/i.test(hashHex)) {
		return false;
	}

	const cost = Number(costValue);
	const blockSize = Number(blockSizeValue);
	const parallelization = Number(parallelizationValue);

	if (!Number.isInteger(cost) || !Number.isInteger(blockSize) || !Number.isInteger(parallelization)) {
		return false;
	}

	const expectedKey = Buffer.from(hashHex, "hex");
	const actualKey = await deriveKey(password, Buffer.from(saltHex, "hex"), cost, blockSize, parallelization);

	if (actualKey.length !== expectedKey.length) {
		return false;
	}

	return timingSafeEqual(actualKey, expectedKey);
}

module.exports = {
	hashPassword,
	verifyPassword,
};