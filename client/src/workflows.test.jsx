import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import api from "./api";
import { useAuth } from "./authContext";
import AuthPage from "./pages/AuthPage";
import Dashboard from "./pages/Dashboard";

vi.mock("./api", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
  errorMessage: (error) => error?.response?.data?.message || "Something went wrong",
}));

vi.mock("./authContext", () => ({
  useAuth: vi.fn(),
}));

const task = (id, title, status = "pending") => ({
  _id: id,
  title,
  subject: "Operating Systems",
  type: "assignment",
  dueDate: "2027-01-15T00:00:00.000Z",
  status,
  daysLeft: 5,
  score: 0.6,
});

const renderInRouter = (component) => render(
  <MemoryRouter>{component}</MemoryRouter>
);

beforeEach(() => {
  vi.clearAllMocks();
  useAuth.mockReturnValue({
    user: { id: "user-1", name: "Test User", email: "test@example.com" },
    authenticate: vi.fn().mockResolvedValue(undefined),
    logout: vi.fn(),
  });
  api.get.mockResolvedValue({ data: [] });
  api.post.mockResolvedValue({ data: {} });
  api.put.mockResolvedValue({ data: {} });
});

afterEach(() => cleanup());

describe("authentication workflow", () => {
  test("submits registration details", async () => {
    const user = userEvent.setup();
    const authenticate = vi.fn().mockResolvedValue({ message: "Check email" });
    useAuth.mockReturnValue({ authenticate });

    renderInRouter(<AuthPage mode="register" />);

    await user.type(screen.getByLabelText("Name"), "Test User");
    await user.type(screen.getByLabelText("Email"), "test@example.com");
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    await waitFor(() => {
      expect(authenticate).toHaveBeenCalledWith("register", {
        name: "Test User",
        email: "test@example.com",
        password: "password123",
      });
    });
  });
});

describe("dashboard workflow", () => {
  test("loads tasks and filters by search and status", async () => {
    const user = userEvent.setup();
    api.get.mockResolvedValue({
      data: [
        task("task-1", "OS report"),
        task("task-2", "Math worksheet", "done"),
      ],
    });

    renderInRouter(<Dashboard />);

    expect(await screen.findByText("OS report")).toBeTruthy();
    expect(screen.getByText("Math worksheet")).toBeTruthy();

    await user.type(screen.getByRole("searchbox"), "math");
    expect(screen.queryByText("OS report")).toBeNull();
    expect(screen.getByText("Math worksheet")).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.getByText("Math worksheet")).toBeTruthy();
  });

  test("creates a task and reloads the list", async () => {
    const user = userEvent.setup();
    api.get
      .mockResolvedValueOnce({ data: [] })
      .mockResolvedValueOnce({ data: [task("task-new", "New OS report")] });

    renderInRouter(<Dashboard />);
    await screen.findByText("Nothing due yet");
    await user.click(screen.getByRole("button", { name: "+ New task" }));
    await user.type(screen.getByLabelText("Title"), "New OS report");
    await user.type(screen.getByLabelText("Subject"), "Operating Systems");
    await user.type(screen.getByLabelText("Due date"), "2027-01-15");
    await user.click(screen.getByRole("button", { name: "Save task" }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith("/tasks", {
        title: "New OS report",
        subject: "Operating Systems",
        type: "assignment",
        dueDate: "2027-01-15",
      });
    });
    expect(await screen.findByText("New OS report")).toBeTruthy();
  });

  test("updates task status and reloads the list", async () => {
    const user = userEvent.setup();
    api.get
      .mockResolvedValueOnce({ data: [task("task-1", "OS report")] })
      .mockResolvedValueOnce({ data: [task("task-1", "OS report", "done")] });

    renderInRouter(<Dashboard />);
    await screen.findByText("OS report");
    await user.selectOptions(screen.getByLabelText("Status"), "done");

    await waitFor(() => {
      expect(api.put).toHaveBeenCalledWith("/tasks/task-1", { status: "done" });
    });
    await waitFor(() => {
      expect(screen.getByLabelText("Status").value).toBe("done");
    });
  });
});
