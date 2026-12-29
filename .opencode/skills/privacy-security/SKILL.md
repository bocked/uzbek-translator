---
name: privacy-security
description: Use when changing headers, CSP, analytics, localStorage, the Cloudflare Worker or vendor libraries.
---
- No request may carry user text, file content or file names. Verify in the Network panel.
- Yandex Metrika: webvisor:false; mask input, result and history areas.
- Do not weaken CSP, X-Frame-Options or Permissions-Policy. Ask before adding any external domain.
- Worker: validate input, rate-limit code checks, keep secrets in environment secrets.
- History can be turned off and cleared.
- Vendor libraries: record the version and check known vulnerabilities before updating. SheetJS must be >= 0.20.2.
- Limit unpacked size as well as upload size for DOCX/XLSX.
