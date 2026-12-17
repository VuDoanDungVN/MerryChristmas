# Security Specification: Noel Wish Wall

## 1. Data Invariants
1. Public guests can submit wishes (`create` on `/wishes/{wishId}`) ONLY with `status == 'pending'` (unless `settings/main.autoApprove == true` or caller is Admin), `pinned == false`, strict string bounds (`authorName` 1..40, `message` 2..180), and server-enforced timestamps (`createdAt == request.time`, `updatedAt == request.time`).
2. Public guests can ONLY read (`get`/`list`) wishes where `status == 'approved'`. Pending and rejected wishes are strictly hidden from non-admins via both `allow get` and `allow list` (`resource.data.status == 'approved'`).
3. Only verified administrators (`email_verified == true` and either bootstrapped owner email or registered in `/admins/{uid}`) can approve, reject, pin, edit, or delete wishes.
4. Only verified administrators can create, edit, toggle, or delete custom icons (`/icons/{iconId}`) and update `/settings/main`.
5. Admin registry (`/admins/{uid}`) contains PII (`email`) and is readable only by the matching user (`request.auth.uid == uid`) or another admin, never via blanket `isSignedIn()` reads.
6. All document IDs are validated against `^[a-zA-Z0-9_-]+$` (max 128 chars) on single-document operations (`get`, `create`, `update`, `delete`).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Status Bypass**: Guest creates wish with `status: "approved"` while `autoApprove` is `false` -> `PERMISSION_DENIED`.
2. **Unauthenticated Pin Hijack**: Guest creates wish with `pinned: true` -> `PERMISSION_DENIED`.
3. **Shadow Field Injection**: Guest creates wish with extra ghost field `isVerified: true` -> `PERMISSION_DENIED` (`hasOnly` rejects).
4. **Timestamp Forgery**: Guest creates wish with backdated `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
5. **Resource Poisoning (Oversized Message)**: Guest sends 50KB `message` string -> `PERMISSION_DENIED` (`message.size() <= 180`).
6. **ID Poisoning**: Guest writes to `/wishes/a..b` or 500-char doc ID -> `PERMISSION_DENIED` (`isValidId`).
7. **Unmoderated Queue Scraping**: Guest runs `list` query on `/wishes` without `where('status', '==', 'approved')` -> `PERMISSION_DENIED`.
8. **Guest Wish Moderation**: Signed-in non-admin tries to `update` wish `status` to `"approved"` -> `PERMISSION_DENIED`.
9. **Spoofed Unverified Email Admin**: Attacker with `email == 'vudungit92@gmail.com'` and `email_verified == false` attempts admin write -> `PERMISSION_DENIED`.
10. **Unauthorized Settings Tampering**: Non-admin tries to set `settings/main.autoApprove = true` -> `PERMISSION_DENIED`.
11. **Unauthorized Icon Injection**: Non-admin tries to create malicious SVG in `/icons/{iconId}` -> `PERMISSION_DENIED`.
12. **PII Leak Attempt**: Signed-in non-admin tries to read `/admins/{otherUid}` -> `PERMISSION_DENIED`.
