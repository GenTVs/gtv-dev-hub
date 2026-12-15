import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { MemoryRouter } from "react-router";
import App from "./App";
import { AuthProvider } from "./context/AuthContext";
import { getAuthToken, saveAuthToken } from "./utils/authStorage";

const account = { id: 1, username: "Azul", email: "a@example.org", createdAt: "2026-01-01" };
const project = {
	id: 1,
	name: "Orchid",
	description: "Tools",
	language: "Rust",
	status: "Active",
	visibility: "Private",
	ownerId: 1,
	ownerUsername: account.username,
	updatedAt: account.createdAt
};

function openPage(path, signedIn = false, api = () => []) {
	if (signedIn) saveAuthToken("fixture");
	vi.stubGlobal("fetch", vi.fn(async (url, options) => {
		if (url.endsWith("/auth/me")) return Response.json(account);
		if (url.includes("/auth/")) return Response.json({ user: account, token: "fixture" });
		return Response.json(await api(url, options));
	}));
	render(<MemoryRouter initialEntries={[path]}><AuthProvider><App /></AuthProvider></MemoryRouter>);
	return userEvent.setup();
}

test("guest profile redirects to login and returns after authentication", async () => {
	const user = openPage("/profile");
	await user.type(await screen.findByLabelText("Username or Email"), account.username);
	await user.type(screen.getByLabelText("Password"), "test-only");
	await user.click(screen.getByRole("button", { name: "Sign In" }));
	expect(await screen.findByText(account.email)).toBeVisible();
	expect(getAuthToken()).toBe("fixture");
	await user.click(screen.getByText("Logout"));
	expect(getAuthToken()).toBeNull();
	expect(screen.getByText("Login")).toBeVisible();
});

test("registration validates matching inputs before saving a session", async () => {
	const user = openPage("/register");
	await user.type(await screen.findByLabelText("Username"), account.username);
	await user.type(screen.getByLabelText("Email"), account.email);
	await user.type(screen.getByLabelText("Password"), "test-only");
	await user.type(screen.getByLabelText("Confirm Password"), "test");
	const submit = screen.getByRole("button", { name: "Create Account" });
	await user.click(submit);
	expect(screen.getByText("Passwords do not match.")).toBeVisible();
	await user.type(screen.getByLabelText("Confirm Password"), "-only");
	await user.click(submit);
	expect(await screen.findByText("Logout")).toBeVisible();
	expect(getAuthToken()).toBe("fixture");
});

test("restored owner can cancel deletion and logout clears private projects", async () => {
	const user = openPage("/projects", true, (_, options) => options.headers.Authorization ? [project] : []);
	expect(await screen.findByText("Private")).toBeVisible();
	expect(fetch).toHaveBeenCalledWith(expect.stringMatching(/auth\/me$/), { headers: { Authorization: "Bearer fixture" } });
	await user.click(screen.getByText("Delete"));
	await user.click(screen.getByText("Cancel"));
	expect(screen.queryByRole("dialog")).toBeNull();
	await user.click(screen.getByText("Logout"));
	await screen.findByText("No projects found.");
	expect(screen.queryByText(project.name)).toBeNull();
});

test("public project is readable without owner permissions", async () => {
	openPage("/project/1", false, () => [{ ...project, visibility: "Public" }]);
	expect(await screen.findByText("Public")).toBeVisible();
	expect(screen.queryByText("Edit Project")).toBeNull();
});

test("create sends user-selected visibility and language", async () => {
	const user = openPage("/projects", true, (_, options) => options.method ? project : []);
	await user.click(await screen.findByText("New Project"));
	await user.type(screen.getByLabelText("Project name"), project.name);
	await user.clear(screen.getByLabelText("Language"));
	await user.type(screen.getByLabelText("Language"), "Rust");
	await user.selectOptions(screen.getByLabelText("Visibility"), "Private");
	await user.click(screen.getByText("Create"));
	expect(await screen.findByText("Edit Project")).toBeVisible();
	expect(JSON.parse(fetch.mock.calls.find(([, options]) => options.method === "POST")[1].body)).toMatchObject({ language: "Rust", visibility: "Private" });
});

test("star and unstar update the personal collection", async () => {
	const user = openPage("/project/1", true, (url, options) => url.endsWith("/star") ? { ...project, starred: options.method === "PUT" } : [project]);
	await user.click(await screen.findByText("Star"));
	await user.click(screen.getByText("Stars"));
	await user.click(screen.getByText(project.name));
	await user.click(screen.getByText("Unstar"));
	await user.click(screen.getByText("Stars"));
	expect(screen.getByText(/Star a project/)).toBeVisible();
});

test("owner edits README and sees literal markup", async () => {
	let saved = project;
	const user = openPage("/project/1", true, (_, options) => {
		if (options.method !== "PUT") return [saved];
		saved = { ...project, ...JSON.parse(options.body) };
		return saved;
	});
	await user.click(await screen.findByText("Edit Project"));
	await user.type(screen.getByLabelText("README"), "<b>Text</b>");
	await user.click(screen.getByText("Save Changes"));
	expect(await screen.findByText("<b>Text</b>")).toBeVisible();
});

test("fork opens the owned copy with a parent link", async () => {
	const user = openPage("/project/1", true, (url) => url.endsWith("/fork") ? { ...project, id: 2, parentId: 1, parentName: project.name } : [project]);
	await user.click(await screen.findByText("Fork"));
	expect(await screen.findByText("Forked from Orchid")).toHaveAttribute("href", "/project/1");
});
