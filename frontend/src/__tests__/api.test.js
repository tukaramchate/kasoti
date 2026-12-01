import api, { authAPI, quizAPI } from "../api";

// Pull the registered interceptor functions straight off the axios instance
const requestInterceptor = api.interceptors.request.handlers[0].fulfilled;
const responseErrorInterceptor = api.interceptors.response.handlers[0].rejected;

describe("API client", () => {
  test("uses REACT_APP_API_URL (or localhost) as base URL", () => {
    expect(api.defaults.baseURL).toBe(process.env.REACT_APP_API_URL || "http://localhost:8080");
  });

  describe("request interceptor", () => {
    test("adds the Bearer token when a user is stored", () => {
      localStorage.setItem("user", JSON.stringify({ token: "jwt123" }));
      const config = requestInterceptor({ headers: {} });
      expect(config.headers.Authorization).toBe("Bearer jwt123");
    });

    test("sends no Authorization header when logged out", () => {
      const config = requestInterceptor({ headers: {} });
      expect(config.headers.Authorization).toBeUndefined();
    });

    test("ignores corrupted stored user", () => {
      const spy = jest.spyOn(console, "error").mockImplementation(() => {});
      localStorage.setItem("user", "{broken");
      const config = requestInterceptor({ headers: {} });
      expect(config.headers.Authorization).toBeUndefined();
      spy.mockRestore();
    });
  });

  describe("response interceptor", () => {
    test("401 clears the session and fires auth:expired", async () => {
      localStorage.setItem("user", JSON.stringify({ token: "old" }));
      const listener = jest.fn();
      window.addEventListener("auth:expired", listener);

      const error = { response: { status: 401 } };
      await expect(responseErrorInterceptor(error)).rejects.toBe(error);

      expect(localStorage.getItem("user")).toBeNull();
      expect(listener).toHaveBeenCalledTimes(1);
      window.removeEventListener("auth:expired", listener);
    });

    test("other errors keep the session", async () => {
      localStorage.setItem("user", JSON.stringify({ token: "keep" }));
      const error = { response: { status: 500 } };
      await expect(responseErrorInterceptor(error)).rejects.toBe(error);
      expect(localStorage.getItem("user")).not.toBeNull();
    });
  });

  describe("endpoint helpers", () => {
    afterEach(() => jest.restoreAllMocks());

    test("authAPI.login posts credentials", () => {
      const post = jest.spyOn(api, "post").mockResolvedValue({});
      authAPI.login("alice", "pw");
      expect(post).toHaveBeenCalledWith("/api/auth/login", { username: "alice", password: "pw" });
    });

    test("quizAPI.getAllQuizzes builds the query string and skips 'All'", () => {
      const get = jest.spyOn(api, "get").mockResolvedValue({});
      quizAPI.getAllQuizzes(2, 5, "java", "All", "EASY");
      const url = get.mock.calls[0][0];
      expect(url).toContain("/api/quizzes?");
      expect(url).toContain("page=2");
      expect(url).toContain("size=5");
      expect(url).toContain("search=java");
      expect(url).toContain("difficulty=EASY");
      expect(url).not.toContain("category=");
    });
  });
});
