import { useEffect, useRef, useState } from "react";

export default function ProjectModal({ project, deleteName, onSave, onClose }) {
	const dialog = useRef(null);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");

	useEffect(() => {
		const element = dialog.current;
		element.showModal();
		return () => element.close();
	}, []);

	async function submit(event) {
		event.preventDefault();
		const data = Object.fromEntries(new FormData(event.currentTarget));
		if (!deleteName && (!data.name.trim() || !data.language.trim())) {
			return setError("Enter a project name and language.");
		}

		setBusy(true);
		try {
			await onSave(data);
		} catch (error) {
			setError(error.message);
			setBusy(false);
		}
	}

	return (
		<dialog ref={dialog} className="modal" aria-labelledby="modal-title" onCancel={(event) => {
			event.preventDefault();
			if (!busy) onClose();
		}}>
			<form onSubmit={submit} className="auth-form">
				<h2 id="modal-title">{deleteName ? "Delete " + deleteName + "?" : project ? "Edit Project" : "Create New Project"}</h2>
				{deleteName ? <p>This permanently removes the project and its history.</p> : (
					<>
						<label>Project name<input name="name" required defaultValue={project?.name} /></label>
						<label>Description<textarea name="description" defaultValue={project?.description} /></label>
						<label>README<textarea name="readme" defaultValue={project?.readme} /></label>
						<label>Language<input name="language" required defaultValue={project?.language ?? "JavaScript"} /></label>
						<label>Status
							<select name="status" defaultValue={project?.status}>
								<option>Planning</option>
								<option>Active</option>
								<option>Beta</option>
							</select>
						</label>
						<label>Visibility
							<select name="visibility" defaultValue={project?.visibility}>
								<option>Public</option>
								<option>Private</option>
							</select>
						</label>
					</>
				)}
				{error && <p role="alert">{error}</p>}
				<div className="modal-actions">
					<button className={deleteName ? "delete-project-btn" : "primary-btn"} disabled={busy}>
						{busy ? "Working..." : deleteName ? "Confirm deletion" : project ? "Save Changes" : "Create"}
					</button>
					<button type="button" className="secondary-btn" disabled={busy} onClick={onClose}>Cancel</button>
				</div>
			</form>
		</dialog>
	);
}
