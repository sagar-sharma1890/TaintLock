// Paste your real links here when the builds are ready.
var CHROME_URL = '';   // Chrome Web Store listing

function wire(el, url) {
  if (url) { el.href = url; return; }
  el.href = '#msg';
  el.addEventListener('click', function () {
    document.getElementById('msg').textContent = 'This build is not published yet.';
  });
}
wire(document.getElementById('chrome'), CHROME_URL);
