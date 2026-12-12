function handler(event) {
  var request = event.request;
  var uri = request.uri;

  // Directory request: serve its index.html (internal rewrite, URL unchanged)
  if (uri.endsWith('/')) {
    request.uri = uri + 'index.html';
    return request;
  }

  // Extensionless path (/dnd): redirect to /dnd/ so relative links resolve correctly
  if (!uri.split('/').pop().includes('.')) {
    return {
      statusCode: 301,
      statusDescription: 'Moved Permanently',
      headers: { location: { value: uri + '/' } }
    };
  }

  // Real file (/css/style.css, /files/resume.pdf): pass through untouched
  return request;
}
