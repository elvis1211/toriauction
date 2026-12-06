# TORII — QA-3A: AUTH, CORS, PROXY & COOKIE VERIFICATION

- **Verification Date:** 2026-11-21
- **Test Classes Executed:** `ProdSecurityProfileHardeningTest` (`@ActiveProfiles({"test", "prod"})`), `ProviderDiagnosticsConfigTest` (`@ActiveProfiles("test")`), `AuthIntegrationTest`, `JwtTokenSecurityTest`, `SecurityConfigTest`, plus disposable Real-Backend Playwright QA (`demo` profile).

---

## 1. CORS Profile Isolation Verification (`SEC-CORS-01`)

| Case | Active Profile | Origin Header | `Access-Control-Request-Method` | Expected | Actual Observed | Classification |
| --- | --- | --- | :---: | --- | --- | :---: |
| Approved Staging/Prod HTTPS origin | `prod` (`application-prod.yml`) | `https://torii-staging.example.com` | `GET` | `200`, `ACAO: https://torii-staging.example.com`, `ACAC: true` | Matched (`200`, `ACAC: true`) | **PASS — Local JUnit/MockMvc** |
| `localhost` origin under `prod` (even if listed in config) | `prod` | `http://localhost:5173` | `GET` | `403`, no `ACAO` header | Matched (`403`, `ACAO=null`) | **PASS — Local JUnit/MockMvc** |
| `127.0.0.1` origin under `prod` | `prod` | `http://127.0.0.1:5284` | `GET` | `403`, no `ACAO` header | Matched (`403`, `ACAO=null`) | **PASS — Local JUnit/MockMvc** |
| Unapproved remote origin under `prod` | `prod` | `https://evil.example.net` | `GET` | `403`, no `ACAO` header | Matched (`403`, `ACAO=null`) | **PASS — Local JUnit/MockMvc** |
| Wildcard `*` entry in `nexus.cors.allowed-origins` | `prod` | Any unapproved origin | `GET` | Stripped by `CorsConfig`; rejected `403` | Matched (`403`) | **PASS — Local JUnit/MockMvc** |
| Local dev/test loopback origin | `test` | `http://localhost:5173` | `GET` | `200`, `ACAO: http://localhost:5173`, `ACAC: true` | Matched (`200`) | **PASS — Local JUnit/MockMvc** |
| Disposable QA Real-Backend browser login & API calls | `demo` (`127.0.0.1:5284 → 8284`) | `http://127.0.0.1:5284` | All methods | Zero CORS errors across 5 actors | All Playwright suites PASS | **PASS — Disposable Real Backend** |
| Live HTTPS Staging browser credentialed preflight | `staging` (HTTPS) | `https://<staging-host>` | `OPTIONS` / `POST` | Pending Staging deployment | Not executed in QA-3A | **NOT TESTED — HTTPS Staging** |

---

## 2. Trusted Proxy & Client IP Handling Verification (`SEC-XFF-01`)

| Case | Verification Method | Expected | Actual Observed | Classification |
| --- | --- | --- | --- | :---: |
| Spoofed `X-Forwarded-For: 203.0.113.99` on login without trusted proxy | `ProviderDiagnosticsConfigTest.localAuthIgnoresSpoofedXffAndSetsLocalRefreshCookie` (`remoteAddr = 198.51.100.10`) | `AuthServiceImpl.extractClientIp()` returns `198.51.100.10` (ignores spoofed header) | `198.51.100.10` | **PASS — Local JUnit/MockMvc** |
| Consistent IP source across Auth & VNPay | Static & runtime audit (`AuthServiceImpl.java:495-503` & `BuyerOrderController.java:114`) | Both read `HttpServletRequest#getRemoteAddr()` exclusively | Verified | **PASS — Local JUnit/MockMvc** |
| No permissive trust-all proxy configuration committed | Audited `application.yml`, `application-staging.yml`, `application-prod.yml` | Zero `internal-proxies: .*` or invented CIDRs | Verified | **PASS — Local JUnit/MockMvc** |
| Real HTTPS reverse-proxy forwarding (`X-Forwarded-For` / `X-Forwarded-Proto`) | Staging/Production ingress test | Pending actual verified ingress proxy CIDR from infrastructure team | Not testable in MockMvc alone | **BLOCKED — Missing Authorization or Infrastructure** |

### Required Infrastructure Ingress Configuration (When Real CIDR Is Provided)
When Staging/Production infrastructure supplies its exact reverse proxy CIDR (e.g., private ALB/Nginx subnet), apply ONLY the verified subnet regex (never `.*`):
```yaml
server:
  forward-headers-strategy: native
  tomcat:
    remoteip:
      internal-proxies: "<EXACT_VERIFIED_PROXY_CIDR_REGEX>"
      remote-ip-header: X-Forwarded-For
      protocol-header: X-Forwarded-Proto
```
And at the edge proxy (Nginx / ALB / Cloudflare), **overwrite or strip** any client-supplied `X-Forwarded-For` and `X-Forwarded-Proto` before forwarding to Spring Boot.

---

## 3. Refresh Cookie Security Verification (`SEC-COOKIE-01`)

| Case | Active Profile | Inspected `Set-Cookie` Header Attributes | Expected | Actual Observed | Classification |
| --- | --- | --- | --- | --- | :---: |
| Local loopback login | `test` (`application.yml` default `TORII_COOKIE_SECURE=false`) | `HttpOnly`, `SameSite=Lax`, `Path=/api/v1/auth`, NO `Secure` | Preserved local non-Secure cookie | Matched | **PASS — Local JUnit/MockMvc** |
| Production-profile login | `prod` (`application-prod.yml` `cookie-secure: true`) | **`Secure`**, **`HttpOnly`**, **`SameSite=Lax`**, **`Path=/api/v1/auth`** | All 4 attributes present | Matched | **PASS — Local JUnit/MockMvc** |
| Staging-profile defaults | `staging` (`application-staging.yml`) | `cookie-secure: ${TORII_COOKIE_SECURE:true}` | Defaults `true` over HTTPS | Verified in YAML | **PASS — Local Static / Config** |
| Real browser HTTPS cookie transmission & refresh rotation | HTTPS Staging | Browser sends refresh cookie ONLY over HTTPS | Pending Staging HTTPS host | Not executed in QA-3A | **NOT TESTED — HTTPS Staging** |

---

## 4. Swagger / OpenAPI & Safety Defaults Verification (`SEC-SWAGGER-01`)

| Check | Active Profile | Expected | Actual Observed | Classification |
| --- | --- | --- | --- | :---: |
| `GET /v3/api-docs` | `prod` | `404 Not Found` (`springdoc.api-docs.enabled=false`) | `404` | **PASS — Local JUnit/MockMvc** |
| `GET /swagger-ui/index.html` | `prod` | `404 Not Found` (`springdoc.swagger-ui.enabled=false`) | `404` | **PASS — Local JUnit/MockMvc** |
| `nexus.wallet.allow-direct-topup` | `prod` / `staging` | `false` | `false` | **PASS — Local JUnit/MockMvc** |
| `torii.test-carrier` | `prod` / `staging` | `false` | `false` | **PASS — Local JUnit/MockMvc** |
| Local developer docs (`dev`/`test`) | `dev` / `test` | Enabled (unchanged) | Preserved | **PASS — Local JUnit/MockMvc** |
