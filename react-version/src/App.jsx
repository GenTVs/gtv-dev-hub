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

import ProtectedRoute from "./components/ProtectedRoute";

import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import ProfilePage from "./pages/ProfilePage";

import { useAuth } from "./context/AuthContext";

import {
	createProject,
	deleteProject as deleteProjectFromApi,
	getProjects,
	updateProject as updateProjectFromApi,
} from "./services/projectsApi";

function App() {
	const [projects, setProjects] = useState([]);
	const [isLoading, setIsLoading] = useState(true);
	const [loadError, setLoadError] = useState("");
	const [loadAttempt, setLoadAttempt] = useState(0);
	const [isModalOpen, setIsModalOpen] = useState(false);
	const [editingProject, setEditingProject] = useState(null);

	const [searchInput, setSearchInput] = useState("");
	const [searchQuery, setSearchQuery] = useState("");
	const [statusFilter, setStatusFilter] = useState("all");

	const location = useLocation();
	const navigate = useNavigate();

	const { user, isAuthLoading, logout } = useAuth();

	/*
	=========================
	Load Projects From API
	=========================
	*/

	useEffect(() => {
		if (isAuthLoading) {
			return;
		}
		
		async function loadProjectsFromApi() {
			setIsLoading(true);
			setLoadError("");

			try {
				const projectData = await getProjects();

				setProjects(projectData);
			} catch (error) {
				console.error("Failed to load projects from API:", error);
				setLoadError("Unable to connect to the backend API.");
			} finally {
				setIsLoading(false);
			}
		}

		loadProjectsFromApi();
	}, [loadAttempt, isAuthLoading, user?.id]);

	function handleRetryProjects() {
		setLoadAttempt((currentAttempt) => currentAttempt + 1);
	}

	/*
	=========================
	create-auth protection
	=========================
	*/

	function handleOpenCreateModal() {
		if (!user) {
			navigate("/login");
			return;
		}

		setIsModalOpen(true);
	}

	/*
	=========================
	logout
	=========================
	*/

	function handleLogout() {
		logout();
		setIsModalOpen(false);
		setEditingProject(null);
		navigate("/overview");
	}

	/*
	=========================
	Project Actions
	=========================
	*/

	async function handleCreateProject(projectData) {
		try {
			const createdProject = await createProject(projectData);

			setProjects((currentProjects) => [createdProject, ...currentProjects]);
			setIsModalOpen(false);
		} catch (error) {
			console.error("Failed to create project through API:", error);
			alert(error.message);
		}
	}

	async function handleDeleteProject(projectId) {
		const confirmed = window.confirm("Are you sure you want to delete this project?");

		if (!confirmed) {
			return;
		}

		try {
			await deleteProjectFromApi(projectId);

			setProjects((currentProjects) => currentProjects.filter((project) => project.id !== projectId));

			if (location.pathname === `/project/${projectId}`) {
				navigate("/projects");
			}
		} catch (error) {
			console.error("Failed to delete project through API:", error);
			alert(error.message);
		}
	}

	async function handleUpdateProject(updatedProject) {
		try {
			const savedProject = await updateProjectFromApi(updatedProject.id, {
				name: updatedProject.name,
				description: updatedProject.description,
				language: updatedProject.language,
				status: updatedProject.status,
				visibility: updatedProject.visibility,
				stars: updatedProject.stars,
				forks: updatedProject.forks
			});

			setProjects((currentProjects) => [savedProject, ...currentProjects.filter((project) => project.id !== savedProject.id)]);
			setEditingProject(null);
		} catch (error) {
			console.error("Failed to update project through API:", error);
			alert(error.message);
		}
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
				user={user}
				onLogout={handleLogout}
			/>

			<main className="main-layout">
				<Sidebar />

				{isLoading ? (
					<section className="content">
						<div className="api-state">
							<h2>Loading projects...</h2>
							<p>Please wait while GTV Dev Hub connects to the backend API.</p>
						</div>
					</section>
				) : loadError ? (
					<section className="content">
						<div className="api-state api-state-error">
							<h2>Backend connection failed</h2>
							<p>{loadError}</p>
							<button className="primary-btn" onClick={handleRetryProjects}>
								Retry
							</button>
						</div>
					</section>
				) : (
					<section className="content">
						<Routes>
							<Route path="/" element={<Navigate to="/overview" replace />} />

							<Route
								path="/overview"
								element={
									<OverviewPage
										projects={projects}
										onOpenCreateModal={handleOpenCreateModal}
										onDeleteProject={handleDeleteProject}
										onSelectProject={handleSelectProject}
										currentUser={user}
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
										onOpenCreateModal={handleOpenCreateModal}
										onDeleteProject={handleDeleteProject}
										onSelectProject={handleSelectProject}
										currentUser={user}
									/>
								}
							/>

							<Route
								path="/project/:projectId"
								element={
									<ProjectDetailPage
										projects={projects}
										onEditProject={setEditingProject}
										currentUser={user}
									/>
								}
							/>

							<Route path="/stars" element={<SimplePage title="Starred Projects" />} />
							<Route path="/settings" element={<SimplePage title="Settings" />} />

							<Route
								path="/profile"
								element={
									<ProtectedRoute>
										<ProfilePage />
									</ProtectedRoute>
								}
							/>

							<Route path="/login" element={<LoginPage />} />
							<Route path="/register" element={<RegisterPage />} />

							<Route path="*" element={<NotFoundPage />} />
						</Routes>
					</section>
				)}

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