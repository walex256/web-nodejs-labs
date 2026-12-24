import { checkRegex } from "./regex.js";
import { rules, validate } from "../../../../public/lab12/rules.mjs";
import { recordBookSchema, studentSchema } from "../../schemas/lab12/record-book.schema.js";

export default async function lab12Routes(app) {
  app.post("/regex-check", checkRegex);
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
  function studentErrors(body) {
    const errors = {};
    for (const name of Object.keys(rules)) {
      const error = validate(name, body?.[name]);
      if (error) errors[name] = error;
    }
    return errors;
  }

  app.post("/student/manual-check", async (request, reply) => {
    const errors = studentErrors(request.body);
    if (Object.keys(errors).length) {
      return reply.code(400).send({ error: "Проверьте поля формы", errors });
    }
    const student = Object.fromEntries(Object.keys(rules).map(name => [name, request.body[name]]));
    return { message: "Проверка успешно пройдена", student };
  });

  app.post("/student/schema-check", {
    schema: studentSchema,
    attachValidation: true,
  }, async (request, reply) => {
    if (request.validationError) {
      // Собираем подсказки для всех полей, даже если схема остановилась на первой ошибке.
      return reply.code(400).send({
        code: request.validationError.code,
        error: "Проверьте поля формы",
        errors: studentErrors(request.body),
      });
    }
    return checked(request);
  });

  // Учебный пример обхода клиентской проверки. Данные нигде не сохраняются.
  app.post("/no-check", async request => ({
    message: "Данные приняты без проверки на сервере",
    student: request.body,
  }));
}
