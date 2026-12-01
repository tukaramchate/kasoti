import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { UserContext } from "../context/UserContext";
import { ProtectedRoute, RoleGuard, GuestRoute } from "../components/RouteGuards";

const renderAt = (path, user, element) =>
  render(
    <UserContext.Provider value={{ user, setUser: jest.fn(), logout: jest.fn() }}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/login" element={<div>Login page</div>} />
          <Route path="/home" element={<div>Home page</div>} />
          <Route path="/target" element={element} />
        </Routes>
      </MemoryRouter>
    </UserContext.Provider>
  );

const asUser = (role, extra = {}) => ({ token: "t", user: { username: "x", role, ...extra } });

describe("ProtectedRoute", () => {
  test("redirects anonymous users to /login", () => {
    renderAt("/target", null, <ProtectedRoute><div>Secret</div></ProtectedRoute>);
    expect(screen.getByText("Login page")).toBeInTheDocument();
    expect(screen.queryByText("Secret")).not.toBeInTheDocument();
  });

  test("renders children for logged-in users", () => {
    renderAt("/target", asUser("STUDENT"), <ProtectedRoute><div>Secret</div></ProtectedRoute>);
    expect(screen.getByText("Secret")).toBeInTheDocument();
  });
});

describe("RoleGuard", () => {
  const guarded = (roles) => <RoleGuard roles={roles}><div>Admin area</div></RoleGuard>;

  test("allows a matching role", () => {
    renderAt("/target", asUser("ADMIN"), guarded(["ADMIN"]));
    expect(screen.getByText("Admin area")).toBeInTheDocument();
  });

  test("redirects a student away from admin pages", () => {
    renderAt("/target", asUser("STUDENT"), guarded(["ADMIN"]));
    expect(screen.getByText("Home page")).toBeInTheDocument();
  });

  test("allows a teacher on teacher pages", () => {
    renderAt("/target", asUser("TEACHER"), guarded(["TEACHER", "ADMIN"]));
    expect(screen.getByText("Admin area")).toBeInTheDocument();
  });

  test("honours legacy is_teacher flag", () => {
    renderAt("/target", asUser("STUDENT", { is_teacher: true }), guarded(["TEACHER"]));
    expect(screen.getByText("Admin area")).toBeInTheDocument();
  });

  test("a teacher cannot reach admin-only pages", () => {
    renderAt("/target", asUser("TEACHER"), guarded(["ADMIN"]));
    expect(screen.getByText("Home page")).toBeInTheDocument();
  });

  test("anonymous users are redirected", () => {
    renderAt("/target", null, guarded(["ADMIN"]));
    expect(screen.getByText("Home page")).toBeInTheDocument();
  });
});

describe("GuestRoute", () => {
  test("shows guest pages to anonymous users", () => {
    renderAt("/target", null, <GuestRoute><div>Register form</div></GuestRoute>);
    expect(screen.getByText("Register form")).toBeInTheDocument();
  });

  test("sends logged-in users to /home", () => {
    renderAt("/target", asUser("STUDENT"), <GuestRoute><div>Register form</div></GuestRoute>);
    expect(screen.getByText("Home page")).toBeInTheDocument();
  });
});
