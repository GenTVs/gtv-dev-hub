/*
=========================
GTV Dev Hub - React App
=========================
*/

import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router";

import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";
import ActivityPanel from "./components/ActivityPanel";
import ProjectModal from "./components/ProjectModal";
import EditProjectModal from "./components/EditProjectModal";

import OverviewPage from "./pages/OverviewPage";
import ProjectsPage from "./pages/ProjectsPage";
import ProjectDetailPage from "./pages/ProjectDetailPage";
import SimplePage from "./pages/SimplePage";
import NotFoundPage from "./pages/NotFoundPage";

import { projects as initialProjects } from "./data/projects";

const STORAGE_KEY = "gtv-dev-hub-react-projects";

/*
=========================
Load Projects
=========================
*/

function loadProjects() {
	const savedProjects = localStorage.getItem(STORAGE_KEY);

	if (!savedProjects) {
		return initialProjects;
	}

	try {
		return JSON.parse(savedProjects);
	} catch (error) {
		console.error("Failed to load projects:", error);
		return initialProjects;
	}
}

function App() {
	const [projects, setProjects] = useState(loadProjects);
	const [isModalOpen, setIsModalOpen] = useState(false);
	const [editingProject, setEditingProject] = useState(null);

	const [searchInput, setSearchInput] = useState("");
	const [searchQuery, setSearchQuery] = useState("");
	const [statusFilter, setStatusFilter] = useState("all");

	const location = useLocation();
	const navigate = useNavigate();

	/*
	=========================
	Save Projects
	=========================
	*/

	useEffect(() => {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
	}, [projects]);

	/*
	=========================
	Project Actions
	=========================
	*/

	function handleCreateProject(newProject) {
		setProjects((currentProjects) => {
			return [newProject, ...currentProjects];
		});
	}

	function handleDeleteProject(projectId) {
		const confirmed = window.confirm("Are you sure you want to delete this project?");

		if (!confirmed) return;

		setProjects((currentProjects) => {
			return currentProjects.filter((project) => project.id !== projectId);
		});
	}

	function handleUpdateProject(updatedProject) {
		setProjects((currentProjects) => {
			return currentProjects.map((project) => {
				if (project.id === updatedProject.id) {
					return updatedProject;
				}

				return project;
			});
		});
	}

	function handleSelectProject(project) {
		navigate(`/project/${project.id}`);
	}

	/*
	=========================
	Search and Filter
	=========================
	*/

	function handleSearchSubmit() {
		setSearchQuery(searchInput.trim());
		navigate("/projects");
	}

	function handleClearSearch() {
		setSearchInput("");
		setSearchQuery("");
	}

	const visibleProjects = projects.filter((project) => {
		const matchesSearch =
			searchQuery === "" ||
			project.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
			project.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
			project.language.toLowerCase().includes(searchQuery.toLowerCase());

		const matchesStatus =
			statusFilter === "all" || project.status === statusFilter;

		return matchesSearch && matchesStatus;
	});

	const sectionTitle = searchQuery
		? `Results for "${searchQuery}"`
		: "All Projects";

	const showSearch = location.pathname === "/projects";

	return (
		<div className="app">
			<Navbar
				showSearch={showSearch}
				searchValue={searchInput}
				onSearchChange={setSearchInput}
				onSearchSubmit={handleSearchSubmit}
			/>

			<main className="main-layout">
				<Sidebar />

				<section className="content">
					<Routes>
						<Route path="/" element={<Navigate to="/overview" replace />} />

						<Route
							path="/overview"
							element={
								<OverviewPage
									projects={projects}
									onOpenCreateModal={() => setIsModalOpen(true)}
									onDeleteProject={handleDeleteProject}
									onSelectProject={handleSelectProject}
								/>
							}
						/>

						<Route
							path="/projects"
							element={
								<ProjectsPage
									projects={visibleProjects}
									sectionTitle={sectionTitle}
									searchQuery={searchQuery}
									statusFilter={statusFilter}
									onStatusFilterChange={setStatusFilter}
									onClearSearch={handleClearSearch}
									onOpenCreateModal={() => setIsModalOpen(true)}
									onDeleteProject={handleDeleteProject}
									onSelectProject={handleSelectProject}
								/>
							}
						/>

						<Route
							path="/project/:projectId"
							element={
								<ProjectDetailPage
									projects={projects}
									onEditProject={setEditingProject}
								/>
							}
						/>

						<Route
							path="/stars"
							element={<SimplePage title="Starred Projects" />}
						/>

						<Route
							path="/settings"
							element={<SimplePage title="Settings" />}
						/>

						<Route
							path="/profile"
							element={<SimplePage title="Profile" />}
						/>

						<Route path="*" element={<NotFoundPage />} />
					</Routes>
				</section>

				<ActivityPanel />
			</main>

			{isModalOpen && (
				<ProjectModal
					onCreateProject={handleCreateProject}
					onClose={() => setIsModalOpen(false)}
				/>
			)}

			{editingProject && (
				<EditProjectModal
					project={editingProject}
					onUpdateProject={handleUpdateProject}
					onClose={() => setEditingProject(null)}
				/>
			)}
		</div>
	);
}

export default App;