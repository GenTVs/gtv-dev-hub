/*
=========================
Overview Page
=========================
*/

import ProjectGrid from "../components/ProjectGrid";

function OverviewPage({
	projects,
	onOpenCreateModal,
	onDeleteProject,
	onSelectProject,
}) {
	return (
		<>
			<div className="hero">
				<h1>Build. Share. Grow.</h1>
				<p>
					A developer hub for GTV Community projects, bots, tools, and experiments.
				</p>
			</div>

			<div className="section-header">
				<h2>Featured Projects</h2>

				<button className="primary-btn" onClick={onOpenCreateModal}>
					New Project
				</button>
			</div>

			<ProjectGrid
				projects={projects}
				onDeleteProject={onDeleteProject}
				onSelectProject={onSelectProject}
			/>
		</>
	);
}

export default OverviewPage;