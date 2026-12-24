import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("./search.js", import.meta.url));
let active = 0;

// Отдельный процесс позволяет прервать долгий поиск без блокировки Fastify.
function search(source, pattern) {
  return new Promise((resolve, reject) => {
    const child = execFile(process.execPath, ["--max-old-space-size=64", script],
      { timeout: 2000, windowsHide: true }, (error, stdout) => {
        if (error?.killed) return resolve({ error: "Поиск занял больше 2 секунд. Упростите шаблон." });
        if (error) return reject(error);
        try {
          resolve(JSON.parse(stdout));
        } catch (parseError) {
          reject(parseError);
        }
      });
    child.stdin.on("error", reject);
    child.stdin.end(JSON.stringify({ source, pattern }));
  });
}

export async function checkRegex(request, reply) {
  const { source, pattern } = request.body ?? {};
  if (typeof source !== "string" || !source.length || source.length > 4096) {
    return reply.code(400).send({ error: "Введите строку длиной от 1 до 4096 символов." });
  }
  if (typeof pattern !== "string" || !pattern.length || pattern.length > 512) {
    return reply.code(400).send({ error: "Введите шаблон длиной от 1 до 512 символов." });
  }
  if (active >= 4) return reply.code(429).send({ error: "Сервер занят. Повторите проверку позже." });
  active++;
  try {
    const result = await search(source, pattern);
    if (!result.matches?.length) reply.code(400);
    return result;
  } finally {
    active--;
  }
}
