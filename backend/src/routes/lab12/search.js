import { json } from "node:stream/consumers";

const { source, pattern } = await json(process.stdin);
try {
  const regexp = new RegExp(pattern, "g");
  const matches = Array.from(source.matchAll(regexp), match => match[0]);
  process.stdout.write(JSON.stringify({ matches }));
} catch (error) {
  process.stdout.write(JSON.stringify({ error: "Ошибка шаблона. " + error.message }));
}
