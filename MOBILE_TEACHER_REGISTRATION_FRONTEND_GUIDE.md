## Mobile Teacher Registration: Pending-first Flow and Photo Approval

This guide describes the required frontend behavior so that when a user registers as a teacher on mobile, the account appears under the Pending Registrations tab (not Active), and librarians can approve the 2x2 photo and ID photo independently.

### Backend Behavior (already implemented)

- All STUDENT and TEACHER registrations are created with `status: PENDING` regardless of sent status.
- Librarians can approve `studentPhoto` and `idPhoto` separately via `POST /api/users/{id}/photo-approval`.
- Account activates automatically after both photos are approved.

### Register as Teacher (Mobile)

Use `POST /api/users` via multipart FormData. Do not send `status` or rely on it; the backend forces PENDING for teachers.

Required fields:

- `firstName`, `lastName`, `email`, `password`
- `role = TEACHER`
- `department` (string)

Optional fields:

- `studentPhoto` (2x2/profile) — File
- `idPhoto` (ID image) — File

Example:

```typescript
const form = new FormData();
form.append("firstName", firstName);
form.append("lastName", lastName);
form.append("email", email);
form.append("password", password);
form.append("role", "TEACHER");
form.append("department", department);
if (studentPhotoFile) form.append("studentPhoto", studentPhotoFile);
if (idPhotoFile) form.append("idPhoto", idPhotoFile);

await fetch("/api/users", { method: "POST", body: form });
```

### Post-registration UX

- Show a confirmation screen: “Registration submitted. Your account is pending verification.”
- If you display account state, treat `status !== 'ACTIVE'` as pending/locked.

### Pending Registrations Listing (Web/Admin UI)

- Teachers with `status: 'PENDING'` should appear under the Pending tab of User Management with `type=teacher` and `status=pending`.
- Students behave the same way.

### Separate Photo Approval (Librarian)

- Librarian UI calls `POST /api/users/{userId}/photo-approval` with payloads:
  - Approve 2x2/profile: `{ studentPhotoApproved: true }`
  - Approve ID image: `{ idPhotoApproved: true }`
- Rejections can include reasons and be resubmitted later.
- Once both photos are approved, backend sets user status to ACTIVE automatically.

### Loading States for Sidebar Navigation

When switching between Students/Teachers/Librarians and tabs (Active/Pending/Inactive), render a clear loading state instead of a flicker.

Recommended pattern:

- Maintain `isLoading` while requesting `/api/users?type={role}&status={tab}`.
- During `isLoading`, render a skeleton or centered spinner with a short label (e.g., “Loading teacher accounts…”).
- Only render results after the response resolves.

Minimal example:

```tsx
const [isLoading, setIsLoading] = useState(false);
const [users, setUsers] = useState<User[]>([]);

useEffect(() => {
  let cancelled = false;
  setIsLoading(true);
  fetch(`/api/users?type=${type}&status=${status}`)
    .then((r) => r.json())
    .then((d) => {
      if (!cancelled) setUsers(d);
    })
    .finally(() => {
      if (!cancelled) setIsLoading(false);
    });
  return () => {
    cancelled = true;
  };
}, [type, status]);

return isLoading ? (
  <div className="flex items-center justify-center py-12 text-muted-foreground">
    <Spinner />
    <span className="ml-2">Loading {type} accounts…</span>
  </div>
) : (
  <UsersTable data={users} />
);
```

Notes:

- Keep request cancellation on tab/role change to avoid stale flashes.
- Prefer skeletons for table rows when appropriate.

### QA Checklist

- Register a teacher — verify it appears under Pending → Teacher Accounts.
- Register a student — verify it appears under Pending → Student Accounts.
- Approve only 2x2 — user remains PENDING.
- Approve only ID — user remains PENDING.
- Approve both — user transitions to ACTIVE automatically.
- Switching tabs/roles shows a smooth loading state without blink.
