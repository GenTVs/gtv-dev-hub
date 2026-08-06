export function formatUpdatedAt(updatedAt) {
	const updatedTime = new Date(updatedAt).getTime();

	if (Number.isNaN(updatedTime)) {
		return "Updated recently";
	}

	const elapsedSeconds = Math.max(0, Math.floor((Date.now() - updatedTime) / 1000));

	if (elapsedSeconds < 60) {
		return "Updated just now";
	}

	const elapsedMinutes = Math.floor(elapsedSeconds / 60);

	if (elapsedMinutes < 60) {
		return `Updated ${elapsedMinutes} minute${elapsedMinutes === 1 ? "" : "s"} ago`;
	}

	const elapsedHours = Math.floor(elapsedMinutes / 60);

	if (elapsedHours < 24) {
		return `Updated ${elapsedHours} hour${elapsedHours === 1 ? "" : "s"} ago`;
	}

	const elapsedDays = Math.floor(elapsedHours / 24);

	if (elapsedDays < 30) {
		return `Updated ${elapsedDays} day${elapsedDays === 1 ? "" : "s"} ago`;
	}

	const formattedDate = new Date(updatedAt).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });

	return `Updated on ${formattedDate}`;
}