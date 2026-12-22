/**
 * @jest-environment node
 */
import { signUp } from "serverActions/signUp";
import bcrypt from "bcrypt";
import { User } from "models/user";

// signUp opens a database connection before it does anything else, and this
// suite mocks every query it makes (User.create) — so the connection is pure
// overhead. Unmocked it dials MONGODB_CONNECTION for real: fine locally where
// .env.local points at a live database, but in CI there is nothing listening
// and the connector's 30s serverSelectionTimeoutMS blows straight through
// Jest's 5s limit. That is what made these tests fail on CI only.
jest.mock("serverActions/mongoose-connector", () => ({
  connectToDatabase: jest.fn().mockResolvedValue(undefined),
}));

// Registration must never sign the new account in: it is pending until a
// teacher approves it. If signUp ever imports these again, this mock makes
// the call visible instead of letting it silently create a session.
jest.mock("../../auth", () => ({
  getUser: jest.fn(),
  signIn: jest.fn(),
}));
import { signIn } from "../../auth";

// Registration is throttled per connection. The real helper needs a
// database; here it is a switch the "too many" test flips.
jest.mock("utils/rateLimit", () => ({
  consume: jest.fn().mockResolvedValue({ allowed: true, retryAfterSeconds: 0 }),
  rateLimitKey: jest.fn().mockReturnValue("key"),
}));
jest.mock("../../app/lib/clientIp", () => ({
  getClientIp: jest.fn().mockResolvedValue("203.0.113.1"),
}));
import { consume } from "utils/rateLimit";

// The lookup needs a database and has its own tests (credentials.test.ts).
jest.mock("../../app/lib/findUserByEmail", () => ({
  ...jest.requireActual("../../app/lib/findUserByEmail"),
  findUserByEmail: jest.fn().mockResolvedValue(null),
}));
import { findUserByEmail } from "../../app/lib/findUserByEmail";

describe("signUp", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });
  const firstName = "John";
  const lastName = "Doe";
  const email = "john.doe@example.com";
  const password = "password123";
  const hashedPassword = "hashedPassword123";

  const validForm = () => {
    const formData = new FormData();
    formData.append("firstName", firstName);
    formData.append("lastName", lastName);
    formData.append("email", email);
    formData.append("password", password);
    return formData;
  };

  it("creates a PENDING account and does not sign the user in", async () => {
    bcrypt.hash = jest.fn().mockResolvedValueOnce(hashedPassword);
    User.create = jest.fn();

    const result = await signUp(undefined, validForm());

    expect(bcrypt.hash).toHaveBeenCalledWith(password, 10);
    expect(User.create).toHaveBeenCalledWith({
      name: firstName + " " + lastName,
      email,
      password: hashedPassword,
      role: "user",
      status: "pending",
    });
    expect(signIn).not.toHaveBeenCalled();
    expect(result.success).toBe(true);
    expect(result.message).toMatch(/teacher needs to approve/i);
  });

  it("refuses a connection that has registered too often", async () => {
    (consume as jest.Mock).mockResolvedValueOnce({
      allowed: false,
      retryAfterSeconds: 1800,
    });
    User.create = jest.fn();

    const result = await signUp(undefined, validForm());

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/too many registrations/i);
    expect(User.create).not.toHaveBeenCalled();
  });

  it("should return an error if form validation fails", async () => {
    const formData = new FormData();
    formData.append("firstName", "");
    formData.append("lastName", "");
    formData.append("email", "");
    formData.append("password", "");
    const result = await signUp(undefined, formData);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors).toEqual({
        firstName: ["First name must be at least 2 characters long."],
        lastName: ["Last name must be at least 2 characters long."],
        email: ["Please enter a valid email."],
        password: ["Your password must be at least 8 characters long"],
      });
    }
  });

  it("stores the address in lowercase", async () => {
    const create = jest
      .spyOn(User, "create")
      .mockResolvedValueOnce({} as never);
    const formData = validForm();
    formData.set("email", "John.Doe@Example.com");

    await signUp(undefined, formData);

    expect(create).toHaveBeenCalledWith(expect.objectContaining({ email }));
  });

  it("refuses an address that is taken in another capitalisation", async () => {
    const create = jest.spyOn(User, "create");
    (findUserByEmail as jest.Mock).mockResolvedValueOnce({ email: "John.Doe@example.com" });

    const result = await signUp(undefined, validForm());

    expect(result.success).toBe(false);
    expect(result.message).toBe("User with this email already exists.");
    expect(create).not.toHaveBeenCalled();
  });

  it("tells the user when the email is already registered", async () => {
    bcrypt.hash = jest.fn().mockResolvedValue(hashedPassword);
    User.create = jest.fn().mockRejectedValue({ code: 11000 });

    const result = await signUp(undefined, validForm());

    expect(result).toEqual(
      expect.objectContaining({
        success: false,
        message: "User with this email already exists.",
      })
    );
  });

  it("should return an error if user creation fails", async () => {
    bcrypt.hash = jest.fn().mockResolvedValue(hashedPassword);
    User.create = jest
      .fn()
      .mockRejectedValue(new Error("User creation failed"));
    const result = await signUp(undefined, validForm());
    expect(result).toEqual(
      expect.objectContaining({
        success: false,
        message: "Failed to create user",
      })
    );
    expect(signIn).not.toHaveBeenCalled();
  });
});
