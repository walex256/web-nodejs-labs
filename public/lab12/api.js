export async function post(path, body) {
  const response = await fetch("/api/lab12/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
  const data = await response.json().catch(() => ({ error: "Сервер не вернул JSON." }));
  return { http: response.status, data };
}
