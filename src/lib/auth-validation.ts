export function normalizeUsername(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "");
}

export function validateUsername(username: string): string | null {
  if (!username) return "Username is required";
  if (username.length < 3) return "Username must be at least 3 characters";
  if (username.length > 30) return "Username must be 30 characters or less";
  if (!/^[a-z0-9-]+$/.test(username)) {
    return "Use only lowercase letters, numbers, and hyphens";
  }
  if (username.startsWith("-") || username.endsWith("-")) {
    return "Username cannot start or end with a hyphen";
  }
  return null;
}

export type SignupFormData = {
  name: string;
  username: string;
  email: string;
  phone: string;
  password: string;
};

export function validateSignupForm(data: SignupFormData): Partial<Record<keyof SignupFormData, string>> {
  const errors: Partial<Record<keyof SignupFormData, string>> = {};

  if (!data.name.trim()) errors.name = "Business name is required";
  const usernameError = validateUsername(data.username);
  if (usernameError) errors.username = usernameError;
  if (!data.email.trim()) {
    errors.email = "Email is required";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    errors.email = "Enter a valid email address";
  }
  if (!data.phone.trim()) errors.phone = "Phone number is required";
  if (!data.password) {
    errors.password = "Password is required";
  } else if (data.password.length < 6) {
    errors.password = "Password must be at least 6 characters";
  }

  return errors;
}
