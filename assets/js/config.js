/**
 * Единая конфигурация лендинга.
 * Меняйте значения здесь — HTML-ссылки обновятся автоматически.
 */
window.PQ_CONFIG = {
  brand: "PhotoQualy",

  // Ссылка на Telegram-бота. Замените username на свой.
  botUrl: "https://t.me/photoqualy_bot",
  botHandle: "@photoqualy_bot",

  // Яндекс.Метрика.
  // 1. Создайте счётчик на https://metrika.yandex.ru/
  // 2. Вставьте его номер (только цифры) в metrikaId.
  // 3. Оставьте metrikaEnabled: true.
  // Пока metrikaId пустой или содержит заглушку, счётчик не загружается.
  metrikaId: "114907710",
  metrikaEnabled: true,

  // Идентификаторы целей. Создайте их в Метрике с типом «JavaScript-событие»
  // и такими же идентификаторами.
  goals: {
    botClick: "bot_click",
    scroll50: "scroll_50",
    scroll90: "scroll_90",
    beforeAfter: "before_after_interact",
    sceneSwitch: "scene_switch",
    apiCopy: "api_copy",
    faqOpen: "faq_open",
    anchorClick: "anchor_click",
  },
};
