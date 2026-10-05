// Applies the saved theme before first paint to avoid a light/dark flash. Kept as a static file
// (not inline in index.html) so the Content-Security-Policy can forbid inline scripts.
try {
  var t = localStorage.getItem('ps-theme');
  var dark = t === 'dark' || ((!t || t === 'system') && matchMedia('(prefers-color-scheme: dark)').matches);
  if (dark) document.documentElement.classList.add('dark');
  var c = localStorage.getItem('ps-color');
  if (c) document.documentElement.dataset.color = c;
} catch (e) {}
