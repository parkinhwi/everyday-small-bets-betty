// 자동재생 영상이 화면 밖에서 로딩되다 멈춰 있으면, 화면에 들어왔을 때 재생을 시작시킴
(() => {
  const origin = 'https://player.vimeo.com';
  const waiting = new Set(document.querySelectorAll('iframe[src*="autoplay=1"]'));
  const visible = new Set();
  const send = (frame, message) => frame.contentWindow.postMessage(JSON.stringify(message), origin);

  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) isIntersecting ? visible.add(target) : visible.delete(target);
  });
  waiting.forEach(frame => observer.observe(frame));

  // 한 번 재생되기 시작한 영상은 더 건드리지 않음 (보는 사람이 직접 멈출 수 있게)
  addEventListener('message', event => {
    if (event.origin !== origin) return;
    let data = event.data;
    if (typeof data === 'string') { try { data = JSON.parse(data); } catch { return; } }
    if (data?.event !== 'timeupdate' || !(data.data?.seconds > 0)) return;
    for (const frame of waiting) if (frame.contentWindow === event.source) { waiting.delete(frame); observer.unobserve(frame); }
  });

  const timer = setInterval(() => {
    if (!waiting.size) return clearInterval(timer);
    for (const frame of waiting) if (visible.has(frame)) {
      send(frame, { method: 'addEventListener', value: 'timeupdate' });
      send(frame, { method: 'play' });
    }
  }, 1000);
})();
