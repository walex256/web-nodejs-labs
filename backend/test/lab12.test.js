import test from "node:test";
import assert from "node:assert/strict";
import Fastify from "fastify";
import routes from "../src/routes/lab12/index.js";

const valid = { fullName: "Ёлкина Анна-Мария Петровна", recordBookNumber: "ИТ-2024-5", group: "ИТ-2403" };

test("ЛР 12. Проверка данных студента", async t => {
  const app = Fastify({ ajv: { customOptions: { coerceTypes: false } } });
  app.register(routes, { prefix: "/api/lab12" });
  t.after(() => app.close());
  const post = (path, payload) => app.inject({ method: "POST", url: "/api/lab12/" + path, payload });

  for (const path of ["student/manual-check", "student/schema-check"]) {
    await t.test(path, async () => {
      for (const group of ["ПИ-2001", "ИТ-2403", "БИ-2604", "ЭС-2102", "МХ-2201", "ЮФ-2303", "ФК-2504"]) {
        const student = { ...valid, group };
        const response = await post(path, { ...student, admin: true });
        assert.equal(response.statusCode, 200);
        assert.deepEqual(response.json().student, student);
      }
      for (const recordBookNumber of ["ПИ-2020-0", "БИ-2026-99"]) {
        assert.equal((await post(path, { ...valid, recordBookNumber })).statusCode, 200);
      }
      const invalid = {
        fullName: ["Дик1 Алексей", "Дик Алексей2", "Дик Алексей Иванович3", "John Smith", "А--Б В", " - ", "Иванов  Иван", "Иванов Иван-", "Иванов Иван!", "А ".repeat(101)],
        group: ["ЯЯ-2401", "ИТ-1901", "ИТ-2701", "ПИ-2400", "ПИ-2405", "ИТ-241", "IT-2401"],
        recordBookNumber: ["ЭС-2024-1", "ИТ-2019-1", "ИТ-2027-1", "ИТ-2024-123", "ИТ-2024-", "ИТ-2024-1 "],
      };
      for (const [field, values] of Object.entries(invalid)) {
        for (const value of [...values, undefined, null, 123, {}, [valid[field]], "", "  "]) {
          const response = await post(path, { ...valid, [field]: value });
          assert.equal(response.statusCode, 400, field + " = " + JSON.stringify(value));
          assert.ok(response.json().errors[field]);
        }
      }
      for (const body of [undefined, {}, [valid]]) {
        assert.equal((await post(path, body)).statusCode, 400);
      }
      const empty = await post(path, { fullName: "", recordBookNumber: "", group: "" });
      assert.equal(empty.statusCode, 400);
      assert.deepEqual(Object.keys(empty.json().errors), Object.keys(valid));
    });
  }

  const arrayInput = await post("manual-check", { recordBookNumber: [valid.recordBookNumber] });
  assert.equal(arrayInput.statusCode, 400);

  const unchecked = { fullName: "123", group: "ИТ-9999" };
  assert.deepEqual((await post("no-check", unchecked)).json().student, unchecked);
});

test("ЛР 12. Статусы тестера регулярных выражений", async t => {
  const app = Fastify();
  app.register(routes, { prefix: "/api/lab12" });
  t.after(() => app.close());
  const check = (source, pattern) => app.inject({
    method: "POST", url: "/api/lab12/regex-check", payload: { source, pattern },
  });
  const result = await check("Заказы 15 и 28", "\\d+");
  assert.equal(result.statusCode, 200, result.body);
  assert.deepEqual(result.json().matches, ["15", "28"]);
  for (const [source, pattern] of [["abc", "z"], ["abc", "["], ["", "."],
    ["abc", ""], [null, "."], ["a", ["a"]], ["a", "a".repeat(513)]]) {
    assert.equal((await check(source, pattern)).statusCode, 400);
  }
});
