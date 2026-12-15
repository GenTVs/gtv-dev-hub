import { useState } from "react";
import { projectRequest } from "../services/projectsApi";

export default function Workspace({ project, user, owner }) {
	const [data, setData] = useState(null);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const [confirmId, setConfirmId] = useState(null);
	const options = data?.branches.map((item) => <option key={item.id}>{item.name}</option>);
	const contributor = user && project.ownerId;

	async function send(path, method = "GET", values) {
		setBusy(true);
		setError("");
		try {
			setData(await projectRequest(project.id + "/" + path, method, values));
			if (method !== "GET") window.dispatchEvent(new Event("recordsChanged"));
			return true;
		} catch (error) {
			setError(error.message);
			return false;
		} finally {
			setBusy(false);
		}
	}

	function submit(path) {
		return async (event) => {
			event.preventDefault();
			const form = event.currentTarget;
			if (await send(path, "POST", Object.fromEntries(new FormData(form)))) form.reset();
		};
	}

	return (
		<section className="workspace" aria-busy={busy} aria-label="Project records">
			<button className="secondary-btn" disabled={busy} onClick={() => send("workspace")}>
				{busy ? "Loading..." : data ? "Refresh records" : "View issues, branches, commits, pull requests and releases"}
			</button>
			{error && <p role="alert">{error}</p>}
			{data && (
				<details open>
					<summary>Issues ({data.issues.length})</summary>
					{contributor && (
						<form onSubmit={submit("issues")}>
							<label>Issue title<input name="title" required /></label>
							<label>Details<textarea name="body" /></label>
							<button disabled={busy}>Open issue</button>
						</form>
					)}
					{!data.issues.length && <p>No issues yet.</p>}
					{data.issues.map((issue) => (
						<article key={issue.id}>
							<h3>#{issue.id} {issue.title} · {issue.state}</h3>
							<p>{issue.username} · {issue.created_at} UTC</p>
							<pre>{issue.body}</pre>
							{(owner || user?.id === issue.author_id) && (
								<button disabled={busy} onClick={() => send("issues/" + issue.id, "PATCH", { state: issue.state === "open" ? "closed" : "open" })}>
									{issue.state === "open" ? "Close issue" : "Reopen issue"}
								</button>
							)}
							{data.comments.filter((comment) => comment.issue_id === issue.id).map((comment) => (
								<pre key={comment.id}><strong>{comment.username}</strong> {comment.body}</pre>
							))}
							{contributor && (
								<form onSubmit={submit("issues/" + issue.id + "/comments")}>
									<label>Comment on #{issue.id}<textarea required name="body" /></label>
									<button disabled={busy}>Comment</button>
								</form>
							)}
						</article>
					))}
				</details>
			)}
			{data && (
				<details>
					<summary>Branches ({data.branches.length}) and commits ({data.commits.length})</summary>
					{data.branches.map(({ name, id }) => (
						<p key={id}>
							<strong>{name}</strong> {name === "main" && "Default"}
							{owner && name !== "main" && (
								<button disabled={busy} onClick={() => {
									if (confirmId === id) {
										send("branches/" + id, "DELETE");
										setConfirmId(null);
									} else setConfirmId(id);
								}}>{confirmId === id ? "Confirm removal" : "Delete " + name}</button>
							)}
							{confirmId === id && <button onClick={() => setConfirmId(null)}>Cancel</button>}
						</p>
					))}
					{owner && (
						<>
							<form onSubmit={submit("branches")}>
								<label>Branch name<input required name="name" maxLength={80} /></label>
								<button disabled={busy}>Create branch</button>
							</form>
							<form onSubmit={submit("commits")}>
								<label>Commit branch<select name="branch">{options}</select></label>
								<label>Commit message<input required name="message" /></label>
								<button disabled={busy}>Record commit</button>
							</form>
						</>
					)}
					{!data.commits.length && <p>No commits recorded.</p>}
					{data.commits.map((item) => (
						<article key={item.id}>
							<strong>{item.message}</strong>
							<p>{item.branch} · {item.username} · {item.created_at} UTC</p>
						</article>
					))}
				</details>
			)}
			{data && (
				<details>
					<summary>Pull requests ({data.pulls.length})</summary>
					{owner && (data.branches.length < 2 ? <p>Create a second branch to open a pull request.</p> : (
						<form onSubmit={submit("pulls")}>
							<label>Source<select name="source" defaultValue={data.branches[1].name}>{options}</select></label>
							<label>Target<select name="target">{options}</select></label>
							<label>Request title<input name="title" required /></label>
							<label>Description<textarea name="description" /></label>
							<button disabled={busy}>Open pull request</button>
						</form>
					))}
					{!data.pulls.length && <p>No pull requests yet.</p>}
					{data.pulls.map((pull) => (
						<article key={pull.id}>
							<h3>#{pull.id} {pull.title} · {pull.state}</h3>
							<p>{pull.source} → {pull.target}</p>
							<pre>{pull.description}</pre>
							{owner && pull.state === "open" && (
								<>
									<button disabled={busy} onClick={() => send("pulls/" + pull.id, "PATCH", { state: "merged" })}>Merge</button>
									<button disabled={busy} onClick={() => send("pulls/" + pull.id, "PATCH", { state: "closed" })}>Close request</button>
								</>
							)}
						</article>
					))}
				</details>
			)}
			{data && (
				<details>
					<summary>Releases ({data.releases.length})</summary>
					{owner && (
						<form onSubmit={submit("releases")}>
							<label>Version tag<input name="tag" required /></label>
							<label>Release title<input name="title" required /></label>
							<label>Release notes<textarea name="notes" /></label>
							<button disabled={busy}>Publish release</button>
						</form>
					)}
					{!data.releases.length && <p>No releases yet.</p>}
					{data.releases.map((release) => (
						<article key={release.id}>
							<h3>{release.tag} · {release.title}</h3>
							<p>{release.created_at} UTC</p>
							<pre>{release.notes}</pre>
						</article>
					))}
				</details>
			)}
		</section>
	);
}
