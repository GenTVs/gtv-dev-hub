/*
=========================
GTV Dev Hub API Server
=========================
*/

const app = require("./app");
const { initializeDatabase } = require("./database");

const PORT = process.env.PORT || 3000;

/*
=========================
Start Server
=========================
*/

require("./utils/token").getJwtSecret();
initializeDatabase();

app.listen(PORT, () => {
	console.log(`GTV Dev Hub API is running at http://localhost:${PORT}`);
});