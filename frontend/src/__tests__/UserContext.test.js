import React from "react";
import { render, screen, act, renderHook } from "@testing-library/react";
import { UserProvider, useAuth } from "../context/UserContext";

const wrapper = ({ children }) => <UserProvider>{children}</UserProvider>;
const sampleUser = { token: "abc", user: { username: "alice", role: "STUDENT" } };

describe("UserContext", () => {
  test("starts logged out when storage is empty", () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    expect(result.current.user).toBeNull();
  });

  test("restores the user from localStorage", () => {
    localStorage.setItem("user", JSON.stringify(sampleUser));
    const { result } = renderHook(() => useAuth(), { wrapper });
    expect(result.current.user).toEqual(sampleUser);
  });

  test("recovers from corrupted localStorage", () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => {});
    localStorage.setItem("user", "{not json");
    const { result } = renderHook(() => useAuth(), { wrapper });
    expect(result.current.user).toBeNull();
    expect(localStorage.getItem("user")).toBeNull();
    spy.mockRestore();
  });

  test("setUser persists to localStorage", () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    act(() => result.current.setUser(sampleUser));
    expect(JSON.parse(localStorage.getItem("user"))).toEqual(sampleUser);
  });

  test("logout clears user and storage", () => {
    localStorage.setItem("user", JSON.stringify(sampleUser));
    const { result } = renderHook(() => useAuth(), { wrapper });
    act(() => result.current.logout());
    expect(result.current.user).toBeNull();
    expect(localStorage.getItem("user")).toBeNull();
  });

  test("auth:expired event logs the user out", () => {
    localStorage.setItem("user", JSON.stringify(sampleUser));
    const { result } = renderHook(() => useAuth(), { wrapper });
    act(() => {
      window.dispatchEvent(new Event("auth:expired"));
    });
    expect(result.current.user).toBeNull();
  });

  test("useAuth outside the provider throws", () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => {});
    const Broken = () => {
      useAuth();
      return null;
    };
    expect(() => render(<Broken />)).toThrow(/within UserProvider/);
    spy.mockRestore();
  });

  test("children render inside the provider", () => {
    render(<UserProvider><span>child</span></UserProvider>);
    expect(screen.getByText("child")).toBeInTheDocument();
  });
});
