export const RECORD_BOOK_RE = /^(ПИ|ИТ|БИ)-(202[0-6])-\d{1,2}$/;

export const rules = {
  fullName: {
    pattern: /^[А-Яа-яЁё]+(?:-[А-Яа-яЁё]+)*(?: [А-Яа-яЁё]+(?:-[А-Яа-яЁё]+)*)+$/,
    hint: "Введите фамилию и имя, при наличии — отчество. Только русские буквы, одиночные пробелы и дефисы между буквами.",
    limit: 200,
  },
  recordBookNumber: {
    pattern: RECORD_BOOK_RE,
    hint: "Укажите ПИ, ИТ или БИ, год 2020–2026 и одну или две цифры через дефисы. Например, ИТ-2024-5.",
    limit: 10,
  },
  group: {
    pattern: /^(ПИ|ИТ|БИ|ЭС|МХ|ЮФ|ФК)-2[0-6]0[1-4]$/,
    hint: "Код ПИ, ИТ, БИ, ЭС, МХ, ЮФ или ФК, затем дефис, год 20–26 и номер 01–04. Например, ИТ-2403.",
    limit: 7,
  },
};

export function validate(name, value) {
  const { pattern, hint, limit } = rules[name];
  if (typeof value !== "string") return "Требуется строка. " + hint;
  if (!value.trim()) return "Заполните поле.";
  if (value.length > limit) return "Максимум " + limit + " символов. " + hint;
  if (!pattern.test(value)) return hint;
  return "";
}
