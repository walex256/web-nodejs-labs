const login = { type: "string", minLength: 3, maxLength: 40, pattern: "^(?=[\\s\\S]*\\S)[^\\u0000]+$" };
const password = { type: "string", minLength: 8, maxLength: 72 };
const role = { type: "string", enum: ["user", "admin"] };

function object(properties, required = Object.keys(properties)) {
  return { type: "object", properties, required, additionalProperties: false };
}

export const credentials = object({ login, password });
export const changePassword = object({ currentPassword: password, newPassword: password });
export const createUser = object({ login, role, password }, ["login", "role"]);
export const editUser = object({ login, role });
export const userId = object({ id: { type: "string", pattern: "^[1-9][0-9]{0,9}$" } });
