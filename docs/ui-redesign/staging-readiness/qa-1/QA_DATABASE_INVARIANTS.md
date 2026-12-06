# TORII — QA-1: DATABASE INVARIANTS & ISOLATION REPORT

- **Verification Date:** 2026-11-20
- **Source Run:** `.local/continuous-qa/20261120-183205-038-24728/postgres-verify.log` (executed **AFTER** `playwright`, `commerce-regression`, `route-measurements`, AND all 8 `seller-real-mode-e2e` write groups `STG-SEL-01`..`08`).

---

## 1. Strict Environment Isolation Proof

| Check | Expected | Verified Value | Status |
| --- | --- | --- | :---: |
| Target Database Name | `torii_demo_db` | `torii_demo_db` | **PASS** |
| Target PostgreSQL Port | `5656` (ephemeral `initdb` cluster under `.local/continuous-qa/.../postgres`) | `5656` | **PASS** |
| Persistent Dev PostgreSQL (`5432`) Touched? | **NO** | **0 connections / 0 writes** | **PASS** |
| Flyway Schema History | Version `26` succeeded, `0` failed migrations | `max(version) = 26`, `failed = 0` | **PASS** |
| Spring Boot Active Profile | `demo` | `demo` | **PASS** |
| External Providers (`VNPay`, `GHN`) | Disabled (`configured = false`) | `vnpay.configured = false`, `ghn.configured = false` | **PASS** |
| Post-Run Cleanup | Stop Vite, Spring Boot, Postgres `5656`, remove temp password files & runtime JAR | Completed cleanly (`exit code 0`) | **PASS** |

---

## 2. Schema Constraint & Data Invariant Verification (`scripts/qa/verify-database.sql`)

Executed directly via `psql` against `127.0.0.1:5656/torii_demo_db` **after all Seller Real-Mode mutations**:

| Invariant / Constraint Check | Expected | Actual Observed | Status |
| --- | :---: | :---: | :---: |
| `CHECK` constraints (`contype = 'c'`) | `69` | **`69`** | **PASS** |
| `FOREIGN KEY` constraints (`contype = 'f'`) | `68` | **`68`** | **PASS** |
| `UNIQUE` constraints (`contype = 'u'`) | `24` | **`24`** | **PASS** |
| Partial unique index `uq_return_requests_non_rejected` (`WHERE status <> 'REJECTED'`) | Present | Present (`DO` block passed) | **PASS** |
| `missing_winner_obligations` | `0` | **`0`** | **PASS** |
| `order_scope_mismatch` (`orders.seller_id <> products.seller_id`) | `0` | **`0`** | **PASS** |
| `wallet_mismatch` (`available_balance` vs `wallet_transactions` ledger) | `0` | **`0`** | **PASS** |
| `locked_balance_mismatch` (`locked_balance` vs `deposits` & ledger) | `0` | **`0`** | **PASS** |
| Stock invariant (`reserved >= 0`, `allocated >= 0`, `sold >= 0`, `stock >= reserved + allocated + sold`) | `0` violations | **`0` violations** | **PASS** |
| Seeded catalog integrity (`300` `demo-product-XXX` rows with `/images/qa-catalog/%.webp`) | `300` | **`300`** | **PASS** |

---

## 3. Seller Mutation-Specific PostgreSQL State Proofs (`seller-e2e-report.json`)

| Group | Table(s) Verified | Actual PostgreSQL State Recorded |
| --- | --- | --- |
| `STG-SEL-01` | `products`, `staff_tasks` | `bea75ce7-...` (`seller02 \| FIXED \| PENDING \| stock=3`), `70336fc3-...` (`seller02 \| CONSIGNMENT \| PENDING \| stock=1`), `2` `PENDING` `REVIEW` tasks |
| `STG-SEL-02` | `products` | `bea75ce7-...` after resubmit: `moderation = PENDING`, `rejection_note = NULL`, updated title persisted |
| `STG-SEL-03` | `products`, `product_revisions` | Live `products.name` remained `"Apple MacBook Air 13 inch M1 · Mã 104"`; `product_revisions` row `c88f22df-...` persisted with `status = PENDING_REVIEW` |
| `STG-SEL-04` | `products` | `paused` transitioned `false → true → false` cleanly |
| `STG-SEL-05` | `consignment_requests`, `staff_tasks` | `401b496a-...` (`ONLINE \| SUBMITTED \| PENDING_POLICY`) and `d97b2f4f-...` (`PREMIUM \| SUBMITTED \| PENDING_POLICY`) |
| `STG-SEL-06` | `appraisal_proposals`, `consignment_requests` | Proposal `v1 = REJECTED` (with Seller feedback), Proposal `v2 = ACCEPTED`, consignment `status = PROPOSAL_ACCEPTED` |
| `STG-SEL-07` | `consignment_requests`, `warehouse_movements`, `warehouse_receipts` | `inbound_carrier = Viettel Post`, `inbound_tracking_number = QA1-SYNTH-VAULT-2026`, `physical_custody = true`, `receipt_status = COMPLETED`, `warehouse_movements = 1` |
| `STG-SEL-08` | `orders`, `products`, `return_requests`, `payout_records` | Confirmed order = `CONFIRMED`; cancelled order = `CANCELLED \| APPROVED`; `products.allocated` restored (`1 → 3 → 2`); `demo-return-155` = `RECEIVED`; `payout_records` `PAID` count = `1` (`1,786,000` VND) |
