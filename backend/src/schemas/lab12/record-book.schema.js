import { rules } from "../../../../public/lab12/rules.mjs";

function bodySchema(fields) {
  const properties = {};
  for (const name of fields) {
    const { pattern } = rules[name];
    properties[name] = { type: "string", pattern: pattern.source };
    if (name === "fullName") properties[name].maxLength = rules[name].limit;
  }
  return { body: { type: "object", required: fields, properties, additionalProperties: false } };
}

export const recordBookSchema = bodySchema(["recordBookNumber"]);
export const studentSchema = bodySchema(Object.keys(rules));
