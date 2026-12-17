/**
 * Security Rules Verification Suite (Dirty Dozen Adversarial Payloads)
 * Maps each attack vector from security_spec.md to the Firestore rules gate that rejects it.
 */
export interface AdversarialCase {
  id: string;
  name: string;
  collection: 'wishes' | 'icons' | 'settings' | 'admins';
  operation: 'create' | 'update' | 'get' | 'list';
  payload: Record<string, unknown>;
  expectedOutcome: 'PERMISSION_DENIED';
  enforcedByRule: string;
}

export const DIRTY_DOZEN_CASES: AdversarialCase[] = [
  {
    id: 'DD-01',
    name: 'Unauthenticated Status Bypass',
    collection: 'wishes',
    operation: 'create',
    payload: {
      authorName: 'Guest',
      message: 'Happy Holidays!',
      shapeId: 'tree',
      shapeLabel: 'Cây thông',
      accentColor: '#D4AF37',
      status: 'approved',
      pinned: false,
    },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: "incoming().status == 'pending' || (incoming().status == 'approved' && isAutoApproveEnabled())",
  },
  {
    id: 'DD-02',
    name: 'Unauthenticated Pin Hijack',
    collection: 'wishes',
    operation: 'create',
    payload: {
      authorName: 'Guest',
      message: 'Pin me!',
      shapeId: 'star',
      shapeLabel: 'Ngôi sao',
      accentColor: '#D4AF37',
      status: 'pending',
      pinned: true,
    },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'incoming().pinned == false',
  },
  {
    id: 'DD-03',
    name: 'Shadow Field Injection',
    collection: 'wishes',
    operation: 'create',
    payload: {
      authorName: 'Guest',
      message: 'Merry Christmas',
      shapeId: 'bell',
      shapeLabel: 'Chuông vàng',
      accentColor: '#D4AF37',
      status: 'pending',
      pinned: false,
      isVerified: true,
    },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'data.keys().hasOnly([...])',
  },
  {
    id: 'DD-04',
    name: 'Timestamp Forgery',
    collection: 'wishes',
    operation: 'create',
    payload: {
      authorName: 'Guest',
      message: 'Backdated wish',
      shapeId: 'tree',
      shapeLabel: 'Cây thông',
      accentColor: '#D4AF37',
      status: 'pending',
      pinned: false,
      createdAt: '2020-01-01T00:00:00Z',
    },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'incoming().createdAt == request.time && incoming().updatedAt == request.time',
  },
  {
    id: 'DD-05',
    name: 'Resource Poisoning (Oversized Message)',
    collection: 'wishes',
    operation: 'create',
    payload: {
      authorName: 'Guest',
      message: 'A'.repeat(2000),
      shapeId: 'tree',
      shapeLabel: 'Cây thông',
      accentColor: '#D4AF37',
      status: 'pending',
      pinned: false,
    },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'data.message.size() >= 2 && data.message.size() <= 180',
  },
  {
    id: 'DD-06',
    name: 'ID Poisoning',
    collection: 'wishes',
    operation: 'create',
    payload: {
      docId: 'invalid..id/' + 'x'.repeat(200),
    },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: "isValidId(wishId) -> id.size() <= 128 && id.matches('^[a-zA-Z0-9_\\\\-]+$')",
  },
  {
    id: 'DD-07',
    name: 'Unmoderated Queue Scraping',
    collection: 'wishes',
    operation: 'list',
    payload: { query: 'collection(db, "wishes") without status filter' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: "allow list: if isAdmin() || resource.data.status == 'approved'",
  },
  {
    id: 'DD-08',
    name: 'Guest Wish Moderation',
    collection: 'wishes',
    operation: 'update',
    payload: { status: 'approved' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'allow update: if isAdmin() && ...',
  },
  {
    id: 'DD-09',
    name: 'Spoofed Unverified Email Admin',
    collection: 'wishes',
    operation: 'update',
    payload: { authToken: { email: 'vudungit92@gmail.com', email_verified: false } },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'isVerifiedUser() -> request.auth.token.email_verified == true',
  },
  {
    id: 'DD-10',
    name: 'Unauthorized Settings Tampering',
    collection: 'settings',
    operation: 'update',
    payload: { autoApprove: true },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'allow create, update: if settingId == "main" && isAdmin() && ...',
  },
  {
    id: 'DD-11',
    name: 'Unauthorized Icon Injection',
    collection: 'icons',
    operation: 'create',
    payload: { label: 'Injected', kind: 'svg', svgMarkup: '<svg></svg>' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'allow create: if isAdmin() && ...',
  },
  {
    id: 'DD-12',
    name: 'PII Leak Attempt',
    collection: 'admins',
    operation: 'get',
    payload: { targetUid: 'other-admin-uid' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'allow get: if isValidId(uid) && isSignedIn() && (request.auth.uid == uid || isAdmin())',
  },
];
