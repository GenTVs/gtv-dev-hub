import { useEffect, useState } from "react";
import { Link } from "react-router";
import { projectRequest } from "../services/projectsApi";

export default function ActivityPanel({ projects }) {
	const [events, setEvents] = useState(null);
	const [attempt, setAttempt] = useState(0);

	useEffect(() => {
		let active = true;
		function refresh() {
			setAttempt((value) => value + 1);
		}

		window.addEventListener("recordsChanged", refresh);
		projectRequest("activity").then((items) => {
			if (active) setEvents(items);
		}).catch(() => {
			if (active) setEvents(false);
		});

		return () => {
			active = false;
			window.removeEventListener("recordsChanged", refresh);
		};
	}, [projects, attempt]);

	return (
		<aside className="activity-panel">
			<h3 className="activity-title">Latest Activity</h3>
			{events === null && <p>Loading activity...</p>}
			{events === false && <button className="secondary-btn" onClick={() => setAttempt(attempt + 1)}>Retry activity</button>}
			{events?.length === 0 && <p>No activity yet.</p>}
			<div className="activity-list">
				{events && events.map((event) => (
					<Link className="activity-item" key={event.id} to={"/project/" + event.projectId}>
						<strong>{event.name}</strong>
						<span>{event.username} {event.action}</span>
						<small>{event.created_at} UTC</small>
					</Link>
				))}
			</div>
		</aside>
	);
}
