/*
=========================
Projects Page
=========================
*/

import ProjectGrid from "../components/ProjectGrid";

function ProjectsPage({
	projects,
	currentUser,
	sectionTitle,
	searchQuery,
	statusFilter,
	onStatusFilterChange,
	onClearSearch,
	onOpenCreateModal,
	onDeleteProject,
	onSelectProject,
}) {
	return (
		<>
			<div className="section-header">
				<h2>{sectionTitle}</h2>

				<div className="section-actions">
					{searchQuery && (
						<button className="secondary-btn" onClick={onClearSearch}>
							Clear Search
						</button>
					)}

					<button className="primary-btn" onClick={onOpenCreateModal}>
						New Project
					</button>
				</div>
			</div>

			<div className="filter-bar">
				<button
					className={`filter-btn ${statusFilter === "all" ? "active" : ""}`}
					onClick={() => onStatusFilterChange("all")}
				>
					All
				</button>

				<button
					className={`filter-btn ${statusFilter === "Active" ? "active" : ""}`}
					onClick={() => onStatusFilterChange("Active")}
				>
					Active
				</button>

				<button
					className={`filter-btn ${statusFilter === "Beta" ? "active" : ""}`}
					onClick={() => onStatusFilterChange("Beta")}
				>
					Beta
				</button>

				<button
					className={`filter-btn ${statusFilter === "Planning" ? "active" : ""}`}
					onClick={() => onStatusFilterChange("Planning")}
				>
					Planning
				</button>
			</div>

			<ProjectGrid
				projects={projects}
				currentUser={currentUser}
				onDeleteProject={onDeleteProject}
				onSelectProject={onSelectProject}
			/>
		</>
	);
}

export default ProjectsPage;