# Borrow Renewal Policy and Frontend Integration Guide

## Overview
This document defines the backend renewal rules and provides clear integration guidance for frontend/mobile apps.

## Renewal Rules by Role
- Student: renewal extends due date by exactly 3 calendar days
- Teacher: renewal extends due date by approximately 1 semester (120 days)
- Others (fallback): 14 days (only used if role is neither STUDENT nor TEACHER)

Notes:
- Extension is applied from max(current dueDate, now) to avoid shortening due dates.
- Existing business rules (eligibility, pending/active status checks) still apply.

## Backend Implementation
Endpoint: PATCH /api/renewal-requests/:id
Body:
```json
{ "action": "approve" | "reject", "approvedBy": "<librarianId>", "reason": "<optional>" }
```
Success (approve):
```json
{
  "success": true,
  "data": {
    "id": "<renewalRequestId>",
    "status": "APPROVED",
    "approvedDate": "<iso>",
    "message": "Renewal approved (+3 days)"
  }
}
```
Depending on role, message will reflect +3 days (Student) or +120 days (Teacher).

## Frontend Integration
1) Build/submit a renewal request as you currently do.
2) When PATCH approve returns success, refresh the associated borrow transaction to get the updated dueDate.
3) Show a toast/snackbar based on message returned (contains number of days added).

### UI Messages
- Student: “Renewal approved. Due date extended by 3 days.”
- Teacher: “Renewal approved. Due date extended by 1 semester.”

### Edge Cases to Handle
- Request not pending: show server message
- Borrow transaction missing: show generic error
- Network failures: retry or prompt user

## Sample Client Code (TypeScript)
```ts
async function approveRenewal(id: string, librarianId: string) {
  const res = await fetch(`/api/renewal-requests/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'approve', approvedBy: librarianId })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || 'Approval failed');
  // Refresh borrow transaction details after success
  return data;
}
```

## QA Checklist
- Student renewal adds 3 days from max(dueDate, now)
- Teacher renewal adds 120 days from max(dueDate, now)
- Response message includes days added
- Existing validations not broken

## Change Log
- Enforced role-based extension in `src/app/api/renewal-requests/[id]/route.ts`
