## Backend QR Code + Registration Uploads – Final Contract

Base URL: `https://kcmi-library-system.vercel.app`

Auth
- Use `Authorization: Bearer <token>` on protected routes
- JSON envelope: `{ success: boolean, data?: any, message?: string }`

QR Endpoints
1) GET `/api/mobile/users/:userId/profile`
- Returns `data.qrCodeImage` (base64) and `data.qrCodeData` (JSON)
- Also returns `data.display.fullName` and `data.display.role`

2) GET `/api/mobile/books/:bookId`
- Returns `data.copies[]` with `id, copyNumber, status, location, condition`
- Each copy includes `qrCodeData` and may include `qrCodeImage`

Image Upload
3) POST `/api/upload` (multipart/form-data)
- Fields: `file`, `type` (`studentPhoto` | `idPhoto`), `userId` (optional)
- Response: `{ success: true, data: { url, publicId } }`
- Client must NOT set `Content-Type` manually

Users
4) POST `/api/users` and PATCH `/api/users/:id`
- Accept `studentPhoto`/`idPhoto` as publicId, URL, or base64; server uploads base64 to Cloudinary

CORS
- Preflight supported; headers include `Content-Type, Authorization`

Updated: 2025-08-27


