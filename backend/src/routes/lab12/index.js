import { rules, validate } from "../../../../public/lab12/rules.mjs";
import { recordBookSchema, studentSchema } from "../../schemas/lab12/record-book.schema.js";

export default async function lab12Routes(app) {
  app.post("/manual-check", async (request, reply) => {
    const recordBookNumber = request.body?.recordBookNumber;
    if (validate("recordBookNumber", recordBookNumber)) {
      return reply.code(400).send({ error: "Некорректный формат номера зачетной книжки" });
    }
    return { message: "Проверка успешно пройдена", recordBookNumber };
  });

  async function checked(request) {
    return { message: "Валидация схемы успешно пройдена", student: request.body };
  }

  app.post("/schema-check", { schema: recordBookSchema }, checked);
  app.post("/student/schema-check", { schema: studentSchema }, checked);
  app.post("/student/manual-check", async (request, reply) => {
    const errors = {};
    const student = {};
    for (const name of Object.keys(rules)) {
      const value = request.body?.[name];
      const error = validate(name, value);
      if (error) errors[name] = error;
      else student[name] = value;
    }
    if (Object.keys(errors).length) {
      return reply.code(400).send({ error: "Проверьте поля формы", errors });
    }
    return { message: "Проверка успешно пройдена", student };
  });

  // Учебный пример обхода клиентской проверки. Данные нигде не сохраняются.
  app.post("/no-check", async request => ({
    message: "Данные приняты без проверки на сервере",
    student: request.body,
  }));
}
