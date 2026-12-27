# APNA CAMPUS — AI Chatbot Privacy & Data Protection Policy

**Institution:** GIFT Autonomous College, Bhubaneswar  
**Effective Phase:** Phase 0.3 (22 December 2026)

---

## 1. Data Privacy Architecture

```text
User Query (React UI — NO user/role object sent!)
   │  Authorization: Bearer <JWT>
   ▼
Global APP_GUARD (JwtAuthGuard → RolesGuard → PermissionsGuard: chatbot.query)
   │  401 if unauthenticated / inactive / expired
   │  403 if role lacks chatbot.query
   ▼
ChatbotRateLimiterService (20 req / 60s per user.id → 429)
   ▼
ChatbotQueryDto + Message Length Guard (default 600 chars → 400)
   ▼
1. Prompt Injection Shield (blocks policy/role override phrases → access-denied)
2. Sensitive Data & SQL Shield (blocks secrets/passwords/PII/mutations → access-denied)
3. Deterministic RBAC-Scoped Prisma Engine (explicit `select` ONLY — NEVER sent to Gemini!)
   └─ Empty DB / DB error → honest `data-unavailable` (ZERO fabricated data!)
4. Optional External AI (Gemini 1.5 Flash)
   └─ ONLY if CHATBOT_GEMINI_ENABLED=true AND query is general/non-sensitive
   └─ ZERO DB records, ZERO user name/email/phone/roll/ID transmitted
   └─ API key in `x-goog-api-key` header + separated `systemInstruction` + 5s timeout
   ▼
Safe Pure-JSX Rendering in Frontend (no raw HTML injection)
User-Isolated History (`apna_ai_chat_v2_${account.id}`, max 20 msgs, wiped on logout / 401)
```

---

## 2. Prohibited Disclosures (Hard-Blocked)

The chatbot is strictly prohibited from accessing, returning, or forwarding:
- Passwords, default passwords, or `passwordHash`
- JWTs, access tokens, refresh tokens, activation tokens, reset tokens
- `GEMINI_API_KEY`, `JWT_SECRET`, `DYNAMIC_QR_SECRET`, `DATABASE_URL`, `.env` values
- Aadhaar numbers, PAN cards, bank account numbers, IFSC codes, CVV/card/UPI PINs
- Private phone numbers, home addresses, personal emails, guardian/parent phone numbers
- Other students' records or unapproved/unpublished internal marks
- Confidential administrative documents or raw SQL / database mutation commands

---

## 3. Conversation Storage & Retention

- **Server-side logs:** Operational metadata only (`role`, `message.length`). **Full private message contents are NEVER logged.**
- **Client-side storage:** Strictly keyed per authenticated `account.id` (`apna_ai_chat_v2_${userId}`), capped at **20 messages**, excludes `access-denied` warnings, reloads cleanly when accounts switch, and **is completely wiped on logout or HTTP `401` session expiration**.
- **External AI retention:** Zero PII or database records ever leave the server. Gemini integration stays **disabled by default** (`CHATBOT_GEMINI_ENABLED=false`) pending GIFT Autonomous legal/privacy approval.

---

## 4. Known Privacy Limitations
- Server-side `AiChatSession` audit table is not yet created (tracked for future DB schema phase).
- Single-instance rate limiter (`ChatbotRateLimiterService`) resets on restart; Redis recommended for multi-instance production deployments.

