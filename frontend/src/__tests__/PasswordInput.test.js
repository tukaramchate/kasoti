import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import PasswordInput from "../components/PasswordInput";

describe("PasswordInput", () => {
  test("hides the password by default", () => {
    render(<PasswordInput placeholder="Password" />);
    expect(screen.getByPlaceholderText("Password")).toHaveAttribute("type", "password");
    expect(screen.getByRole("button", { name: /show password/i })).toBeInTheDocument();
  });

  test("toggles visibility when the eye button is clicked", () => {
    render(<PasswordInput placeholder="Password" />);
    const input = screen.getByPlaceholderText("Password");

    fireEvent.click(screen.getByRole("button", { name: /show password/i }));
    expect(input).toHaveAttribute("type", "text");

    fireEvent.click(screen.getByRole("button", { name: /hide password/i }));
    expect(input).toHaveAttribute("type", "password");
  });

  test("passes props through and calls onChange", () => {
    const onChange = jest.fn();
    render(<PasswordInput placeholder="Password" name="pwd" className="field" onChange={onChange} />);
    const input = screen.getByPlaceholderText("Password");

    expect(input).toHaveAttribute("name", "pwd");
    expect(input).toHaveClass("field");
    fireEvent.change(input, { target: { value: "Secret@1" } });
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  test("toggle button is not a form submit button", () => {
    render(<PasswordInput placeholder="Password" />);
    expect(screen.getByRole("button")).toHaveAttribute("type", "button");
  });
});
