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

function openPage(path, signedIn = false, api = () => [], events = []) {
	if (signedIn) saveAuthToken("fixture");
	vi.stubGlobal("fetch", vi.fn(async (url, options) => {
		if (url.endsWith("/activity")) return Response.json(events);
		if (url.endsWith("/auth/me")) return Response.json(account);
		if (url.includes("/auth/")) return Response.json({ user: account, token: "fixture" });
		const result = await api(url, options);
		return result instanceof Response ? result : Response.json(result);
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
	await user.type(screen.getByLabelText("Confirm Password"), "test-onl");
	const submit = screen.getByRole("button", { name: "Create Account" });
	await user.click(submit);
	expect(screen.getByText("Passwords do not match.")).toBeVisible();
	await user.type(screen.getByLabelText("Confirm Password"), "y");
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
	const user = openPage("/projects", true, (_, options) => options.method === "POST" ? project : []);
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

async function records(change, initial = {}) {
	const user = openPage("/project/1", true, (url, options) => {
		if (url.endsWith("/projects")) return [project];
		return {
			issues: [],
			comments: [],
			branches: [{ id: 1, name: "main" }],
			commits: [],
			pulls: [],
			releases: [],
			...initial,
			...(options.method === "GET" ? {} : change(url, JSON.parse(options.body ?? "{}")))
		};
	});
	await user.click(await screen.findByText("View issues, branches, commits, pull requests and releases"));
	await screen.findByText(/Issues \(/);
	return user;
}

test("issue form, comments and closing update displayed records", async () => {
	const issue = { id: 3, title: "Crash", state: "open" };
	const user = await records((url, values) => {
		if (url.endsWith("/issues")) issue.title = values.title;
		if (values.state) issue.state = values.state;
		return { issues: [issue], comments: values.body ? [{ id: 1, issue_id: 3, body: values.body }] : [] };
	});
	await user.type(screen.getByLabelText("Issue title"), "Failing build");
	await user.click(screen.getByText("Open issue"));
	await user.type(screen.getByLabelText("Comment on #3"), "Resolved");
	await user.click(screen.getByText("Comment"));
	expect(screen.getByText("Resolved")).toBeVisible();
	await user.click(screen.getByText("Close issue"));
	expect(screen.getByText(/Failing build.*closed/)).toBeVisible();
});

test("owner records a commit on a new branch and confirms removal", async () => {
	const branches = [{ id: 1, name: "main" }];
	const user = await records((url, data) => {
		if (data.name) branches.push({ id: 2, name: data.name });
		if (url.endsWith("/branches/2")) branches.pop();
		return { branches, commits: data.message ? [{ ...data, id: 1 }] : [] };
	});
	await user.click(screen.getByText(/Branches \(/));
	expect(screen.queryByText("Delete main")).toBeNull();
	await user.type(screen.getByLabelText("Branch name"), "dev");
	await user.click(screen.getByText("Create branch"));
	await user.selectOptions(screen.getByLabelText("Commit branch"), "dev");
	await user.type(screen.getByLabelText("Commit message"), "Polish");
	await user.click(screen.getByText("Record commit"));
	expect(screen.getByText("Polish")).toBeVisible();
	await user.click(screen.getByText("Delete dev"));
	await user.click(screen.getByText("Confirm removal"));
	expect(screen.queryByText("Delete dev")).toBeNull();
});

test("open and merge between distinct branches", async () => {
	const pull = { state: "open", id: 1 };
	const user = await records((_, data) => ({ pulls: [Object.assign(pull, data)] }), { branches: [{ id: 1, name: "main" }, { id: 2, name: "dev" }] });
	await user.click(screen.getByText(/Pull requests/));
	await user.type(screen.getByLabelText("Request title"), "Fix");
	await user.click(screen.getByText("Open pull request"));
	expect(screen.getByText(/dev.*main/)).toBeVisible();
	await user.click(screen.getByText("Merge"));
	expect(screen.getByText(/Fix.*merged/)).toBeVisible();
	expect(screen.queryByText("Merge")).toBeNull();
});

test("publish release displays tag and notes", async () => {
	const user = await records((_, data) => ({ releases: [{ id: 1, ...data }] }));
	await user.click(screen.getByText(/Releases/));
	await user.type(screen.getByLabelText("Version tag"), "v1");
	await user.type(screen.getByLabelText("Release title"), "First");
	await user.type(screen.getByLabelText("Release notes"), "Stable");
	await user.click(screen.getByText("Publish release"));
	expect(screen.getByText(/v1.*First/)).toBeVisible();
	expect(screen.getByText("Stable")).toBeVisible();
});

test("activity links to the recorded project", async () => {
	openPage("/overview", false, () => [], [{ id: 3, username: "Ada", name: "Tools", action: "opened issue", projectId: 9 }]);
	expect((await screen.findByText("Ada opened issue")).closest("a")).toHaveAttribute("href", "/project/9");
});

test("search by owner and filter by status, then open the project by link", async () => {
	const user = openPage("/projects", true, () => [project]);
	await user.type(await screen.findByRole("searchbox"), "azul{Enter}");
	await user.click(screen.getByRole("button", { name: "Beta" }));
	expect(screen.getByText("No projects found.")).toBeVisible();
	await user.click(screen.getByRole("button", { name: "All" }));
	expect(screen.getByRole("link", { name: "Orchid" })).toHaveAttribute("href", "/project/1");
});

test("unknown project has a usable return link", async () => {
	openPage("/project/999");
	expect(await screen.findByText("Project Not Found")).toBeVisible();
	expect(screen.getByText("Explore projects")).toHaveAttribute("href", "/projects");
});

test("an API failure is recoverable without reloading", async () => {
	let fail = true;
	const user = openPage("/projects", false, () => {
		if (fail) throw new Error("Offline");
		return [];
	});
	expect(await screen.findByRole("alert")).toHaveTextContent("Offline");
	fail = false;
	await user.click(screen.getByText("Retry"));
	expect(await screen.findByText("No projects found.")).toBeVisible();
});

test("an expired session clears stored credentials and returns to public projects", async () => {
	openPage("/projects", true, (_, options) => options.headers.Authorization ? Response.json({ message: "Expired" }, { status: 401 }) : []);
	await screen.findByText("No projects found.");
	expect(getAuthToken()).toBeNull();
	expect(screen.getByText("Login")).toBeVisible();
});

test("failed save keeps the dialog and draft open", async () => {
	const user = openPage("/projects", true, (_, options) => options.method === "POST" ? Response.json({ message: "Too long" }, { status: 413 }) : []);
	await user.click(await screen.findByText("New Project"));
	await user.type(screen.getByLabelText("Project name"), "Draft");
	await user.click(screen.getByText("Create"));
	expect(await screen.findByRole("alert")).toHaveTextContent("Too long");
	expect(screen.getByLabelText("Project name")).toHaveValue("Draft");
});
