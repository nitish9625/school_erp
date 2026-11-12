"""
Views for serving the Angular Single Page Application (SPA) bundle from Django root.
"""

import os
import mimetypes
from pathlib import Path
from django.conf import settings
from django.http import HttpResponse, FileResponse, Http404

# Common mime types that may not be registered on some host OS environments
EXTRA_MIME_TYPES = {
    '.js': 'application/javascript',
    '.mjs': 'application/javascript',
    '.css': 'text/css',
    '.html': 'text/html; charset=utf-8',
    '.json': 'application/json',
    '.ico': 'image/x-icon',
    '.svg': 'image/svg+xml',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.ttf': 'font/ttf',
    '.webp': 'image/webp',
}

FALLBACK_HTML = """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>School ERP - Frontend Deployment Setup</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;600;700&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
      background: #0f172a;
      color: #f8fafc;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1.5rem;
    }
    .card {
      background: #1e293b;
      border: 1px solid #334155;
      border-radius: 1rem;
      padding: 2.5rem;
      max-width: 640px;
      width: 100%;
      box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5);
    }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      background: rgba(37, 99, 235, 0.15);
      border: 1px solid rgba(37, 99, 235, 0.4);
      color: #60a5fa;
      font-size: 0.75rem;
      font-weight: 600;
      padding: 0.35rem 0.75rem;
      border-radius: 9999px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      margin-bottom: 1.25rem;
    }
    h1 {
      font-family: 'Outfit', sans-serif;
      font-size: 1.85rem;
      font-weight: 700;
      color: #ffffff;
      margin-bottom: 0.75rem;
      line-height: 1.2;
    }
    p {
      color: #94a3b8;
      font-size: 0.95rem;
      line-height: 1.6;
      margin-bottom: 1.5rem;
    }
    .code-box {
      background: #0b1120;
      border: 1px solid #1e293b;
      border-radius: 0.625rem;
      padding: 1rem 1.25rem;
      font-family: ui-monospace, Menlo, Consolas, monospace;
      font-size: 0.85rem;
      color: #38bdf8;
      line-height: 1.7;
      margin-bottom: 1.75rem;
      overflow-x: auto;
    }
    .code-box span.comment {
      color: #64748b;
    }
    .btn-group {
      display: flex;
      gap: 0.75rem;
      flex-wrap: wrap;
    }
    a.btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 0.625rem 1.25rem;
      border-radius: 0.5rem;
      font-size: 0.875rem;
      font-weight: 600;
      text-decoration: none;
      transition: all 0.2s ease;
    }
    a.btn-primary {
      background: #2563eb;
      color: #ffffff;
    }
    a.btn-primary:hover {
      background: #1d4ed8;
    }
    a.btn-secondary {
      background: #334155;
      color: #e2e8f0;
    }
    a.btn-secondary:hover {
      background: #475569;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">🚀 Django Ready &bull; Frontend Waiting</div>
    <h1>Angular Bundle Not Found</h1>
    <p>Django is running successfully, but the compiled Angular frontend bundle was not found in <code>backend/frontend/</code>.</p>
    
    <div class="code-box">
      <span class="comment"># 1. Build and copy Angular bundle to Django frontend folder:</span><br>
      cd frontend<br>
      npm run build:prod<br>
      <br>
      <span class="comment"># 2. Or manually copy files to backend/frontend/:</span><br>
      cp -r frontend/dist/school-erp-client/browser/* backend/frontend/
    </div>

    <div class="btn-group">
      <a href="/admin/" class="btn btn-primary">Open Django Admin</a>
      <a href="/graphql/" class="btn btn-secondary">Open GraphQL Explorer</a>
    </div>
  </div>
</body>
</html>
"""


def _get_content_type(file_path: Path) -> str:
    """Determine the MIME content type of a static file."""
    ext = file_path.suffix.lower()
    if ext in EXTRA_MIME_TYPES:
        return EXTRA_MIME_TYPES[ext]
    content_type, _ = mimetypes.guess_type(str(file_path))
    return content_type or "application/octet-stream"


def serve_angular_spa(request, path: str = ""):
    """
    Serve the Angular Single Page Application (SPA):
    1. If `path` matches an existing physical file inside FRONTEND_DIR, serve it with proper MIME & caching.
    2. Otherwise (including root '/' and all Angular client-side routes like '/students', '/home', etc.),
       serve FRONTEND_DIR / 'index.html' so Angular Router takes over.
    3. If 'index.html' does not exist yet, render a helpful setup guide page.
    """
    # Never intercept admin or graphql endpoints with the Angular SPA
    clean_p = path.strip("/")
    if clean_p == "admin" or clean_p.startswith("admin/"):
        from django.shortcuts import redirect
        return redirect("/admin/")
    if clean_p == "graphql" or clean_p.startswith("graphql/"):
        from django.shortcuts import redirect
        return redirect("/graphql/")

    frontend_dir: Path = getattr(settings, "FRONTEND_DIR", settings.BASE_DIR / "frontend")

    # If the user requested a specific relative path (e.g. main.js, styles.css, favicon.ico)
    if path:
        target_path = (frontend_dir / path).resolve()

        # Prevent directory traversal attacks
        try:
            target_path.relative_to(frontend_dir.resolve())
        except ValueError:
            raise Http404("Invalid file path.")

        # If it's a physical file inside the frontend bundle, serve it directly
        if target_path.is_file():
            content_type = _get_content_type(target_path)
            response = FileResponse(open(target_path, "rb"), content_type=content_type)

            # Fingerprinted bundles (e.g. main-XXXX.js, styles-XXXX.css) can be aggressively cached
            filename = target_path.name
            if "-" in filename and (filename.endswith(".js") or filename.endswith(".css")):
                response["Cache-Control"] = "public, max-age=31536000, immutable"
            else:
                response["Cache-Control"] = "public, max-age=86400"

            return response

    # For SPA routes (root '/', '/home', '/students', '/school-setup/...', etc.), serve index.html
    index_file = frontend_dir / "index.html"
    if index_file.is_file():
        response = FileResponse(open(index_file, "rb"), content_type="text/html; charset=utf-8")
        # Ensure browsers never cache index.html so frontend updates are instantaneous
        response["Cache-Control"] = "no-cache, no-store, must-revalidate"
        response["Pragma"] = "no-cache"
        response["Expires"] = "0"
        return response

    # Fallback when frontend bundle hasn't been added yet
    return HttpResponse(FALLBACK_HTML, status=200, content_type="text/html; charset=utf-8")
