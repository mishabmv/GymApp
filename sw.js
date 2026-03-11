const CACHE_NAME = 'gym-cache-v1';
const urlsToCache = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './manifest.json'
];

// Установка: кэшируем файлы интерфейса
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        return cache.addAll(urlsToCache);
      })
  );
});

// Перехват запросов: если нет сети, отдаем файлы из кэша
self.addEventListener('fetch', event => {
  // Запросы к гугл-таблицам не трогаем, за них отвечает app.js
  if (event.request.url.includes('script.google.com')) {
      return;
  }
  
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        // Если файл есть в кэше — отдаем его
        if (response) {
          return response;
        }
        // Иначе пытаемся скачать из интернета
        return fetch(event.request);
      })
  );
});
