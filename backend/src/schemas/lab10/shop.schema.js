export const id = { type: "integer", minimum: 1, maximum: 2147483647 };
export const urlId = { type: "string", pattern: "^[1-9][0-9]{0,9}$" };
export const idParams = object({ id: urlId });
export const text = maxLength => ({ type: "string", pattern: "^(?=[\\s\\S]*\\S)[^\\u0000]+$", maxLength });
export const integer = (minimum, maximum) => ({ type: "integer", minimum, maximum });

export function object(properties, required = Object.keys(properties)) {
  return { type: "object", properties, required, additionalProperties: false };
}

export const productsQuery = object({
  page: { ...urlId, default: "1" },
  category: urlId,
  q: { type: "string", maxLength: 100, pattern: "^[^\\u0000]*$" },
}, []);
export const category = object({ name: text(100) });
export const product = object({
  title: text(255),
  description: text(3000),
  price: integer(0, 2147483647),
  amount: integer(0, 2147483647),
  category_id: { anyOf: [id, { type: "null" }] },
}, ["title", "description", "price", "amount"]);
export const order = object({
  items: {
    type: "array",
    minItems: 1,
    maxItems: 100,
    items: object({ id, quantity: integer(1, 5) }),
  },
});
