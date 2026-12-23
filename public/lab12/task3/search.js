// Изолируем поиск, чтобы долгий перебор можно было остановить.
self.onmessage = ({ data: { source, pattern } }) => {
  try {
    const regexp = new RegExp(pattern, "g");
    const matches = Array.from(source.matchAll(regexp), match => match[0]);
    self.postMessage({ matches });
  } catch (error) {
    self.postMessage({ error: "Ошибка шаблона. " + error.message });
  }
};
