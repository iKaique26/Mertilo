# Graph Report - Mertilo  (2026-12-05)

## Corpus Check
- 421 files · ~1,710,589 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 93 file(s) not represented in the graph (top: .pak 56, (none) 11, .csv 7)

## Summary
- 5988 nodes · 18653 edges · 209 communities (180 shown, 29 thin omitted)
- Extraction: 91% EXTRACTED · 9% INFERRED · 0% AMBIGUOUS · INFERRED: 1654 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d2d70971`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- IRPFDocuments
- auth.service.ts
- csv-import.service.ts
- elk.bundled.js
- app/package.json
- AssistantService
- TaxIRPFContext.tsx
- email.service.ts
- phase-1.md
- MERTILO — FASE 4.1 — RELATÓRIO TÉCNICO FINAL
- Kfb
- Anb
- converter.py
- api/package.json
- package.json
- .utf8_package.json
- steps
- irpf.controller.ts
- XZd
- HoleriteReader
- file-processor.ts
- .eslintrc.json
- compilerOptions
- build.mjs
- r3b
- Transactions/index.jsx
- Template Conversion Rules
- designSystem.js
- Agent Skill: Principal UI/UX Architect & Motion Choreographer (Awwwards-Tier)
- Getting Started
- SDb
- health.mjs
- vercel.json
- ref_fs
- irpf/types/index.ts
- app.ts
- Adb
- App.jsx
- mkb
- *
- AGENTS.md
- 5. ESTRUTURA OBRIGATÓRIA DO RELATÓRIO
- CLAUDE.md
- .claude/CLAUDE.md
- api/src/yamljs.d.ts
- How to Migrate Email Templates to Mailtrap
- extract.mjs
- ZD
- Strix Cloud (managed, no local infra)
- Quick reference
- qvd
- Receiving emails (Mailtrap Inbound Email)
- UOc
- Quick reference
- main.test.jsx
- scan.mjs
- Dashboard/index.jsx
- nke
- Managing Mailtrap contacts
- Quick reference
- smtpdiag.mjs
- WC
- Vse
- FinancialContext.tsx
- vYd
- Yie
- Gdb
- Response
- Converting email templates
- policy
- f7d
- ExportPanel.jsx
- penetration-testing-with-strix/SKILL.md
- Authorizing Mailtrap API requests
- dependencies
- Test_segurança_site.ps1
- dne
- describe.mjs
- Setting up a Mailtrap sending domain
- open.mjs
- ci-security-scanning-with-strix/SKILL.md
- Find security vulnerabilities in code
- vite-env.d.ts
- Security-test an API
- Application security testing
- Fix Strix findings and verify
- Test against the OWASP Top 10
- Pentest a web application
- c0c
- Hob
- ihb
- abe
- Vmb
- xYd
- TD
- EId
- RXb
- Nhb
- common.mjs
- refresh.mjs
- serve.mjs
- J3b
- vOb
- b
- route-tables.mjs
- s7d
- story.mjs
- cAb
- routes.mjs
- d
- migrations.ts
- Ird
- legal-documents.ts
- schemas/validation.ts
- s_c
- csvDetection.ts
- Qad
- screens.mjs
- extractPhp
- Wjb
- Qb
- kib
- laravelRoutes
- scripts
- health-csharp.mjs
- neb
- F8c
- $Id
- fk
- OXc
- nuxt.mjs
- Unslop
- resolve.mjs
- serverless.mjs
- page-safety.mjs
- server
- bD
- Do
- bz
- pjd
- Tokens
- 40-tour.js
- Ptd
- mQb
- Fre
- OpenCode Browser Validation Skill
- 20-health.js
- rjd
- Writing names and descriptions
- Signs of slop
- hac
- architecture.json schema
- plan.mjs
- dk
- Eclipse Public License - v 2.0
- addDocs
- Browser Validation
- createGraphQuery
- Blueprints: a floorplan of a system that isn't built yet
- VGd
- Usb
- Choosing boundaries
- unslop/SKILL.md
- Right to left
- graph-query.js
- 30-screens.js
- Jhb
- ELKNode
- recent.mjs
- Floorplan
- Effects
- Visuals
- ask
- 10-glossary.js
- utils/validation.ts
- n2b
- nud
- interface
- applyChange
- F6c
- IRPFDependents
- B_c
- interface
- describeCommand
- SVd
- DMb
- Gie
- Design Notes
- install.sh
- 60-export.js
- load
- dib
- jg
- Omd
- lXc
- Iwb

## God Nodes (most connected - your core abstractions)
1. `Anb()` - 382 edges
2. `WC()` - 371 edges
3. `Adb()` - 347 edges
4. `mQb()` - 341 edges
5. `ZD()` - 212 edges
6. `bnb()` - 202 edges
7. `Rmb()` - 181 edges
8. `Kfb()` - 152 edges
9. `UD()` - 145 edges
10. `Vmb()` - 126 edges

## Surprising Connections (you probably didn't know these)
- `Threads, replies, and forwards` --references--> `cc()`  [INFERRED]
  .claude/skills/receiving-emails/SKILL.md → .agents/skills/floorplan/assets/vendor/elk.bundled.js
- `Common mistakes` --references--> `ps()`  [INFERRED]
  .claude/skills/authorizing-api-requests/SKILL.md → .agents/skills/floorplan/assets/vendor/elk.bundled.js
- `Where to put tokens` --references--> `ps()`  [INFERRED]
  .claude/skills/authorizing-api-requests/SKILL.md → .agents/skills/floorplan/assets/vendor/elk.bundled.js
- `Backend IRPF — Fase 8.3` --references--> `requireAuth()`  [INFERRED]
  docs/ARCHITECTURE.md → resources/app/api/src/middleware/auth.middleware.ts
- `Integração` --references--> `apiCall()`  [INFERRED]
  docs/ARCHITECTURE.md → resources/app/src/modules/irpf/services/client.ts

## Import Cycles
- None detected.

## Communities (209 total, 29 thin omitted)

### Community 0 - "IRPFDocuments"
Cohesion: 0.23
Nodes (9): getStatusColor(), IRPFDocuments(), confirmDocument(), handleDelete(), handleDrop(), handleFileUpload(), loadDocuments(), uploadFile() (+1 more)

### Community 1 - "auth.service.ts"
Cohesion: 0.03
Nodes (66): argv, G, here, kind, limit, q, bcryptjs, runDiagnostic() (+58 more)

### Community 2 - "csv-import.service.ts"
Cohesion: 0.05
Nodes (82): confirm1, confirm2, csvOriginal, data, preview1, preview2, acquireFileLock(), DATA_FILE (+74 more)

### Community 3 - "elk.bundled.js"
Cohesion: 0.00
Nodes (250): $9b(), a7b(), aFc(), Aid(), AMb(), aNc(), apb(), Aqc() (+242 more)

### Community 4 - "app/package.json"
Cohesion: 0.06
Nodes (44): eslint, jsdom, react-dom, @testing-library/dom, @testing-library/jest-dom, @testing-library/react, vite, @vitejs/plugin-react (+36 more)

### Community 6 - "TaxIRPFContext.tsx"
Cohesion: 0.12
Nodes (16): Integração, initialState, TaxAction, TaxContext, TaxProvider(), taxReducer(), TaxState, useTax() (+8 more)

### Community 7 - "email.service.ts"
Cohesion: 0.08
Nodes (20): shutdownDatabase(), BrevoEmailProvider, classifyError(), EmailDiagnostic, EmailError, EmailErrorType, EmailMessage, EmailProvider (+12 more)

### Community 8 - "phase-1.md"
Cohesion: 0.07
Nodes (29): 1. Arquivo `__tests__/business-rules.test.ts` não existe, 1. Remoção: `resources/app/api/src/utils/response.ts`, 2. Remoção: `resources/app/electron/main.js`, 2. Vulnerabilidades detectadas no audit, 3. Remoção: Dependências npm não utilizadas, 4. Modificação: `resources/app/src/main.jsx`, Arquivos Modificados, Arquivos Removidos (+21 more)

### Community 9 - "MERTILO — FASE 4.1 — RELATÓRIO TÉCNICO FINAL"
Cohesion: 0.04
Nodes (46): 10.1 Após as correções, 10.2 Testes de isolamento, 10. REGRESSÕES EXECUTADAS, 11. PENDÊNCIAS E LIMITAÇÕES, 12. SKILLS UTILIZADAS E FINALIDADE DE CADA UMA, 13. VEREDITO FINAL, 1. IDENTIFICAÇÃO DA FASE E DO AMBIENTE, 2. DIAGNÓSTICO INICIAL (+38 more)

### Community 10 - "Kfb"
Cohesion: 0.04
Nodes (123): _6b(), A2b(), A3b(), asd(), b5b(), b9b(), Bad(), BMb() (+115 more)

### Community 11 - "Anb"
Cohesion: 0.03
Nodes (162): _9c(), A8c(), Anb(), _B(), b0b(), bGb(), BGc(), bnb() (+154 more)

### Community 12 - "converter.py"
Cohesion: 0.09
Nodes (18): _add_flag_warning(), Change, _comment_out_flagged(), ConversionResult, convert_brevo(), convert_file(), convert_mailgun(), convert_mandrill_handlebars() (+10 more)

### Community 13 - "api/package.json"
Cohesion: 0.11
Nodes (26): ts-node, tsx, @types/better-sqlite3, @types/cors, @types/express, @types/joi, @types/node, @types/swagger-ui-express (+18 more)

### Community 14 - "package.json"
Cohesion: 0.10
Nodes (22): dependencies, gh@^2.8.9, devDependencies, concurrently@^8.2.0, electron-builder@^24.9.1, playwright@^1.65.1, concurrently, electron-builder (+14 more)

### Community 15 - ".utf8_package.json"
Cohesion: 0.11
Nodes (20): dependencies, gh@^2.8.9, devDependencies, concurrently@^8.2.0, electron-builder@^24.9.1, concurrently, electron-builder, gh (+12 more)

### Community 16 - "steps"
Cohesion: 0.10
Nodes (19): runs-on, steps, strategy, jobs, build-test, node-version, name, branches (+11 more)

### Community 17 - "irpf.controller.ts"
Cohesion: 0.07
Nodes (46): backupDatabase(), closeDatabase(), getDatabase(), getDatabasePath(), moduleDir, withTransaction(), alertsRepository, assetsRepository (+38 more)

### Community 18 - "XZd"
Cohesion: 0.10
Nodes (42): _3b(), Al(), atd(), bvd(), Cgd(), csd(), Cud(), d_d() (+34 more)

### Community 19 - "HoleriteReader"
Cohesion: 0.15
Nodes (7): DocumentExtractionResult, documentReaderManager, ExtractedField, HoleriteReader, IDocumentReader, RendimentosReader, TextExtractor

### Community 20 - "file-processor.ts"
Cohesion: 0.07
Nodes (35): tesseract.js, tesseract.js@^7.0.0, checkDuplicate(), checkDuplicateByHash(), checkDuplicatesInBatch(), DuplicateCheckResult, calculateConfidence(), DocumentTypeResult (+27 more)

### Community 21 - ".eslintrc.json"
Cohesion: 0.13
Nodes (14): eslint:recommended, env, browser, es2021, node, extends, parserOptions, ecmaVersion (+6 more)

### Community 22 - "compilerOptions"
Cohesion: 0.14
Nodes (13): compilerOptions, esModuleInterop, forceConsistentCasingInFileNames, lib, module, moduleResolution, outDir, rootDir (+5 more)

### Community 23 - "build.mjs"
Cohesion: 0.03
Nodes (88): scriptCode(), agent, ambiguousEx, archFile, args, AUDIENCES, byId, byKind (+80 more)

### Community 24 - "r3b"
Cohesion: 0.07
Nodes (114): $5b(), A5b(), a6b(), a9b(), A$b(), aac(), aec(), aKc() (+106 more)

### Community 25 - "Transactions/index.jsx"
Cohesion: 0.08
Nodes (37): ConfirmDialog(), FormModal(), EmptyState(), ErrorState(), Skeleton(), SkeletonCard(), SkeletonGrid(), SkeletonRow() (+29 more)

### Community 26 - "Template Conversion Rules"
Cohesion: 0.08
Nodes (24): API field changes (informational, not template-level), Auto-convertible patterns, Auto-convertible patterns, Auto-convertible patterns, Auto-convertible patterns, Auto-convertible patterns, Auto-convertible patterns, Auto-convertible patterns (+16 more)

### Community 27 - "designSystem.js"
Cohesion: 0.18
Nodes (10): borderRadius, breakpoints, colors, iconMap, iconSizes, shadows, spacing, transitions (+2 more)

### Community 28 - "Agent Skill: Principal UI/UX Architect & Motion Choreographer (Awwwards-Tier)"
Cohesion: 0.11
Nodes (18): top(), 1. Meta Information & Core Directive, 2. THE "ABSOLUTE ZERO" DIRECTIVE (STRICT ANTI-PATTERNS), 3. THE CREATIVE VARIANCE ENGINE, 4. HAPTIC MICRO-AESTHETICS (COMPONENT MASTERY), 5. MOTION CHOREOGRAPHY (FLUID DYNAMICS), 6. PERFORMANCE GUARDRAILS, 7. EXECUTION PROTOCOL (+10 more)

### Community 29 - "Getting Started"
Cohesion: 0.22
Nodes (8): Building for Production, Features, Getting Started, Installation, License, Package the app for your platform, Prerequisites, Project Structure

### Community 30 - "SDb"
Cohesion: 0.06
Nodes (70): _7b(), Agc(), Ahc(), Alc(), aoc(), axb(), bfd(), CDb() (+62 more)

### Community 31 - "health.mjs"
Cohesion: 0.05
Nodes (83): blockComments(), ARRAY_CAST, arrayItems(), blockAfter(), buildHealth(), charClass(), CONFIG_LANGS, count() (+75 more)

### Community 32 - "vercel.json"
Cohesion: 0.29
Nodes (6): buildCommand, framework, installCommand, outputDirectory, rewrites, $schema

### Community 33 - "ref_fs"
Cohesion: 0.05
Nodes (21): done(), email(), pitch(), use(), view(), text, tmpFilePath, result (+13 more)

### Community 34 - "irpf/types/index.ts"
Cohesion: 0.18
Nodes (10): Account, AppData, Category, FinancialAction, FinancialImportHistoryEntry, FinancialState, ImportedFinancialTransaction, MonthlyHistory (+2 more)

### Community 35 - "app.ts"
Cohesion: 0.05
Nodes (67): Arquitetura, Backend IRPF — Fase 8.3, Dependências compartilhadas, Estado anterior, Limites desta etapa, Organização atual, express, allowedOrigins (+59 more)

### Community 36 - "Adb"
Cohesion: 0.03
Nodes (124): Adb(), Ahe(), AKd(), Au(), Aue(), Bhe(), BKd(), BMd() (+116 more)

### Community 37 - "App.jsx"
Cohesion: 0.09
Nodes (44): lucide-react, react, react-router-dom, RequireAuth(), AuthContext, AuthProvider(), init(), safeTokenGet() (+36 more)

### Community 38 - "mkb"
Cohesion: 0.06
Nodes (48): _9d(), A4d(), b2d(), B4d(), B5d(), c4d(), CYd(), d4d() (+40 more)

### Community 39 - "*"
Cohesion: 0.50
Nodes (4): *, bcryptjs, jsonwebtoken, nodemailer

### Community 41 - "5. ESTRUTURA OBRIGATÓRIA DO RELATÓRIO"
Cohesion: 0.05
Nodes (37): 10. PRINCÍPIO FINAL DE OPERAÇÃO, 1. IDENTIDADE E RESPONSABILIDADES, 2. REGRAS PERMANENTES DO PROJETO, 3.1. Browser Validation — Navegador real e E2E, 3.2. Unslop — Qualidade visual e identidade do Mertilo, 3.3. Floorplan — Mapeamento visual da arquitetura, 3.4. Graphify — Grafo de conhecimento do código, 3.5. Seleção inteligente das ferramentas (+29 more)

### Community 52 - "How to Migrate Email Templates to Mailtrap"
Cohesion: 0.12
Nodes (16): From Amazon SES, From Brevo, From Mailgun, From Mandrill, From Postmark, From SendGrid, How to Migrate Email Templates to Mailtrap, Prerequisites (+8 more)

### Community 53 - "extract.mjs"
Cohesion: 0.06
Nodes (83): callArgs(), forwardIndexOf(), importStatements(), argsAt(), callableCalls(), callableCallsVia(), callablePath(), callsVia() (+75 more)

### Community 54 - "ZD"
Cohesion: 0.04
Nodes (54): aAd(), ACd(), CFd(), $D(), dB(), Deb(), Di(), DQb() (+46 more)

### Community 55 - "Strix Cloud (managed, no local infra)"
Cohesion: 0.12
Nodes (15): 0. Credits & top-ups, 1. Register the target as an asset, 2. Launch a scan, 3. Wait for completion, 4. Read findings, 5. Export & report, 6. PR reviews, 7. Continuous testing (schedules & webhooks) (+7 more)

### Community 56 - "Quick reference"
Cohesion: 0.12
Nodes (16): Choosing how to send, Common mistakes, Email API, Examples (`curl`), How to integrate (preference order), JSON body (non-template), JSON body (template), Overview (+8 more)

### Community 57 - "qvd"
Cohesion: 0.05
Nodes (90): a6d(), aBd(), ane(), aWd(), AYd(), b6d(), bbd(), bCd() (+82 more)

### Community 58 - "Receiving emails (Mailtrap Inbound Email)"
Cohesion: 0.13
Nodes (14): API base and auth, Common mistakes, Create an inbox, Endpoints, Forwarding rules, How to integrate (preference order), Overview, Quick reference (+6 more)

### Community 59 - "UOc"
Cohesion: 0.08
Nodes (27): APc(), Az(), cic(), CJb(), FPc(), gPc(), iPc(), JPc() (+19 more)

### Community 60 - "Quick reference"
Cohesion: 0.12
Nodes (15): API base, Common mistakes, Example API paths, Key parameters, Overview, Quick reference, Sandbox email address, SDKs (+7 more)

### Community 61 - "main.test.jsx"
Cohesion: 0.08
Nodes (33): App(), Header(), pageMetadata, periodOptions, STORAGE_KEYS, MainLayout(), formatCurrency(), Sidebar() (+25 more)

### Community 62 - "scan.mjs"
Cohesion: 0.03
Nodes (59): fmtNum(), phpPages(), EDGE_PREFIX, edgeFunctionOf(), edgeFunctionRoutes(), args, big, bigConfigs (+51 more)

### Community 63 - "Dashboard/index.jsx"
Cohesion: 0.26
Nodes (15): Loading(), AccountsPanel(), CategoryDistribution(), formatCurrency(), formatMonth(), HeroCard(), HistoryPanel(), PendingBills() (+7 more)

### Community 64 - "nke"
Cohesion: 0.07
Nodes (67): Age(), Ake(), Bge(), Ble(), cge(), Dfe(), Dge(), Dke() (+59 more)

### Community 65 - "Managing Mailtrap contacts"
Cohesion: 0.14
Nodes (13): Authorization, Bulk import (array of contacts), Campaigns use case, Common mistakes, Concepts, CRM and sync, Custom event (event name + payload), Endpoints (replace placeholders) (+5 more)

### Community 67 - "Quick reference"
Cohesion: 0.14
Nodes (13): API operations, Authorization, Common mistakes, Example (`curl`) — template send, Generating template HTML, Handlebars (supported patterns), Overview, Payload shape (+5 more)

### Community 68 - "smtpdiag.mjs"
Cohesion: 0.29
Nodes (6): dotenv, nodemailer, dotenv@^16.4.5, nodemailer@^6.9.4, envPath, transporter

### Community 69 - "WC"
Cohesion: 0.04
Nodes (62): Akb(), ATc(), avc(), BId(), bnd(), bvc(), _Cb(), fDc() (+54 more)

### Community 70 - "Vse"
Cohesion: 0.15
Nodes (25): Bte(), cte(), eue(), fte(), Gre(), gte(), hue(), ite() (+17 more)

### Community 71 - "FinancialContext.tsx"
Cohesion: 0.11
Nodes (21): FinancialContext, FinancialProvider(), financialReducer(), initialState, baseTransactions, descriptions(), rows(), AccountInput (+13 more)

### Community 72 - "vYd"
Cohesion: 0.13
Nodes (25): AXd(), cCd(), Czd(), jwd(), jZd(), kVd(), Lcd(), M1d() (+17 more)

### Community 73 - "Yie"
Cohesion: 0.05
Nodes (83): aEd(), aFb(), aFd(), Ao(), BDd(), Bed(), bve(), C2b() (+75 more)

### Community 74 - "Gdb"
Cohesion: 0.11
Nodes (24): DYc(), FYc(), GBb(), Gdb(), HBb(), HYc(), imb(), jmb() (+16 more)

### Community 76 - "Converting email templates"
Cohesion: 0.17
Nodes (11): Converting email templates, Inline conversion (no file), Input, Purpose, Rules, Step 1: Detect mode, Step 2: Run the converter script, Step 3: Handle flags (Deep mode) (+3 more)

### Community 78 - "f7d"
Cohesion: 0.09
Nodes (22): aie(), bje(), Cie(), Cje(), Dje(), dvd(), eie(), f7d() (+14 more)

### Community 79 - "ExportPanel.jsx"
Cohesion: 0.16
Nodes (12): RFC-4180, ExportPanel(), getPreparedRows(), handleExport(), formatCurrency(), ImportacaoFinanceira(), previewFallback, financialImportService (+4 more)

### Community 80 - "penetration-testing-with-strix/SKILL.md"
Cohesion: 0.18
Nodes (10): Exit codes (headless), Option A — Open-source CLI (self-hosted), Option B — Managed cloud (no local infra), Prerequisites, Reading results, Reporting & next steps, Run a Strix pentest, Running a scan (+2 more)

### Community 81 - "Authorizing Mailtrap API requests"
Cohesion: 0.17
Nodes (12): i3b(), ps(), API tokens, Auth headers (two equivalent forms), Authorizing Mailtrap API requests, Common mistakes, Overview, Quick reference (+4 more)

### Community 82 - "dependencies"
Cohesion: 0.09
Nodes (22): cors, express-rate-limit, jsonwebtoken, mailtrap, morgan, pdf-parse, sharp, swagger-ui-express (+14 more)

### Community 83 - "Test_segurança_site.ps1"
Cohesion: 0.44
Nodes (10): Invoke-ModuleA_HttpRecon(), Invoke-ModuleB_FileExposure(), Invoke-ModuleC_GitAudit(), Invoke-ModuleD_FrontendAudit(), Invoke-ModuleE_ApiAudit(), Invoke-ModuleF_DocumentSecurity(), Invoke-ModuleG_InjectionAudit(), Invoke-SafeWebRequest() (+2 more)

### Community 84 - "dne"
Cohesion: 0.03
Nodes (66): Ahb(), Aoe(), Ape(), Aqe(), Bqe(), coe(), cpe(), cqe() (+58 more)

### Community 85 - "describe.mjs"
Cohesion: 0.06
Nodes (38): args, blockEnd(), byNode, CAP, descDir, excerpt(), fileByPath, g (+30 more)

### Community 86 - "Setting up a Mailtrap sending domain"
Cohesion: 0.20
Nodes (9): Authorization, Automating setup (API and DNS providers), DNS provider guides (documentation), Important DNS caveat (proxied DNS), Overview, Setting up a Mailtrap sending domain, When not to use, When to use (+1 more)

### Community 87 - "open.mjs"
Cohesion: 0.10
Nodes (17): AGENTS, CLI_NAMES, cliLabel(), DETECT, detectAgent(), isUnattended(), readJsonFile(), args (+9 more)

### Community 88 - "ci-security-scanning-with-strix/SKILL.md"
Cohesion: 0.29
Nodes (6): GitHub Actions, Option A — Self-hosted OSS CLI in the runner, Option B — Managed platform (no runner infra), Optional: upload findings to GitHub code scanning, Other CI systems, Set up Strix in CI/CD

### Community 89 - "Find security vulnerabilities in code"
Cohesion: 0.29
Nodes (6): Complementary tooling, Find security vulnerabilities in code, Fix and verify, Read the results, Reviewing a pull request instead of the whole repo, Run it

### Community 92 - "Security-test an API"
Cohesion: 0.33
Nodes (5): 1. Gather what the agents need, 2. Run the scan, 3. Verify findings, 4. Fix, re-test, and keep it tested, Security-test an API

### Community 93 - "Application security testing"
Cohesion: 0.33
Nodes (5): 1. Map the assets, 2. Pick the right test per asset, 3. Consolidate into one plan, 4. Be honest about coverage, Application security testing

### Community 94 - "Fix Strix findings and verify"
Cohesion: 0.33
Nodes (5): 1. Triage, 2. Fix, 3. Verify by re-running Strix, 4. Report, Fix Strix findings and verify

### Community 95 - "Test against the OWASP Top 10"
Cohesion: 0.33
Nodes (5): Report honestly, Run it, Test against the OWASP Top 10, Then fix and re-test, What is and is not testable by an agent

### Community 96 - "Pentest a web application"
Cohesion: 0.33
Nodes (5): 1. Confirm authorization and scope, 2. Run the scan, 3. Review results, 4. Fix and verify, Pentest a web application

### Community 97 - "c0c"
Cohesion: 0.04
Nodes (67): _2c(), $3c(), $4c(), _5c(), a4c(), a5c(), b1c(), b2c() (+59 more)

### Community 98 - "Hob"
Cohesion: 0.19
Nodes (20): ACb(), _Bb(), bCb(), BOb(), bPb(), fQb(), gPb(), Hob() (+12 more)

### Community 99 - "ihb"
Cohesion: 0.15
Nodes (22): cA(), DA(), EA(), fA(), gA(), ihb(), jA(), KA() (+14 more)

### Community 100 - "abe"
Cohesion: 0.04
Nodes (57): abe(), aE(), bbe(), bce(), bde(), $be(), cbe(), Cce() (+49 more)

### Community 101 - "Vmb"
Cohesion: 0.07
Nodes (75): _8b(), a0b(), a1b(), Asc(), b$b(), bEc(), C0b(), c6b() (+67 more)

### Community 102 - "xYd"
Cohesion: 0.06
Nodes (51): _5d(), a_d(), Cde(), CVd(), Dxd(), e_d(), Exd(), f1d() (+43 more)

### Community 103 - "TD"
Cohesion: 0.05
Nodes (100): agd(), arc(), bGd(), bQc(), c1b(), ctb(), Cvc(), cZc() (+92 more)

### Community 104 - "EId"
Cohesion: 0.09
Nodes (24): CVb(), EBb(), ey(), Fod(), ho(), hQd(), Iqd(), kPd() (+16 more)

### Community 105 - "RXb"
Cohesion: 0.10
Nodes (23): aZb(), bYb(), CWd(), CYb(), Fmd(), Gzb(), iBb(), Lhb() (+15 more)

### Community 106 - "Nhb"
Cohesion: 0.10
Nodes (25): a2d(), Bne(), Cae(), cne(), Ene(), fHd(), fne(), Gb() (+17 more)

### Community 107 - "common.mjs"
Cohesion: 0.09
Nodes (37): relPath(), ASSET_EXT, compileGlob(), CONFIG_EXT, DATA_EXT, discover(), DOC_EXT, explainGitError() (+29 more)

### Community 108 - "refresh.mjs"
Cohesion: 0.05
Nodes (36): r(), o(), added, addedLeft, arch, archFile, args, before (+28 more)

### Community 109 - "serve.mjs"
Cohesion: 0.06
Nodes (26): argv, asked, CLOSED, convos, dismissedFile, editorSetting, ENGINES, EXPORT_DEFAULT (+18 more)

### Community 110 - "J3b"
Cohesion: 0.08
Nodes (28): _1b(), A4b(), Acc(), C3b(), Cac(), Ccc(), D1b(), d3b() (+20 more)

### Community 111 - "vOb"
Cohesion: 0.06
Nodes (33): BQb(), Brb(), Bsb(), cPb(), CRb(), Dsb(), eQb(), Esb() (+25 more)

### Community 112 - "b"
Cohesion: 0.03
Nodes (71): $0b(), aEb(), AJb(), beb(), BTc(), CCb(), Ceb(), cib() (+63 more)

### Community 113 - "route-tables.mjs"
Cohesion: 0.14
Nodes (30): balancedEnd(), branchAtoms(), bunRoutes(), dataRoutes(), enclosingBrace(), entries(), groupOptions(), HANDLER_KEYS (+22 more)

### Community 114 - "s7d"
Cohesion: 0.07
Nodes (30): _8d(), a8d(), b8d(), b9d(), C7d(), C8d(), d9d(), e8d() (+22 more)

### Community 115 - "story.mjs"
Cohesion: 0.06
Nodes (26): args, chrome, positionals, args, chrome, file, frame, frames (+18 more)

### Community 116 - "cAb"
Cohesion: 0.17
Nodes (13): bzb(), cAb(), czb(), dAb(), f$b(), gAb(), HAb(), iAb() (+5 more)

### Community 117 - "routes.mjs"
Cohesion: 0.16
Nodes (25): accessOf(), clientScope(), conventionalRoutes(), dedupe(), exportOf(), hasAccess(), inertiaLinks(), inheritedAction() (+17 more)

### Community 118 - "d"
Cohesion: 0.08
Nodes (33): $ad(), Add(), aQb(), bfb(), g(), cQb(), DFb(), eib() (+25 more)

### Community 119 - "migrations.ts"
Cohesion: 0.05
Nodes (41): db, tables, db, tables, better-sqlite3, db, db, rows (+33 more)

### Community 120 - "Ird"
Cohesion: 0.19
Nodes (18): Ard(), brd(), drd(), erd(), frd(), hjd(), Hrd(), Ird() (+10 more)

### Community 121 - "legal-documents.ts"
Cohesion: 0.22
Nodes (12): currentLegalDocuments(), __dirname, __filename, getFilePath(), getLegalDocument(), LEGAL_DOCUMENTS, LegalDocument, legalDocumentHash() (+4 more)

### Community 122 - "schemas/validation.ts"
Cohesion: 0.15
Nodes (11): joi, joi@^17.12.0, accountSchema, categorySchema, historySchema, salarySchema, vehicleExpenseSchema, accountSchema (+3 more)

### Community 123 - "s_c"
Cohesion: 0.10
Nodes (26): a0c(), B0c(), Dmd(), Emd(), hUc(), J0c(), k0c(), L0c() (+18 more)

### Community 124 - "csvDetection.ts"
Cohesion: 0.33
Nodes (6): detectDateFormat(), detectDelimiter(), detectEncoding(), escapeRegExp(), isValidDate(), parseMonetary()

### Community 125 - "Qad"
Cohesion: 0.08
Nodes (30): $A(), aA(), aB(), aBb(), bA(), c2d(), gFb(), Hhb() (+22 more)

### Community 126 - "screens.mjs"
Cohesion: 0.17
Nodes (18): bracketCloser(), buildScreens(), enclosingBrace(), fileBasedScreen(), findScreens(), importBindings(), isCatchAll(), joinUrl() (+10 more)

### Community 127 - "extractPhp"
Cohesion: 0.36
Nodes (9): blank(), extractPhp(), phpBare(), phpBrackets(), phpBudget(), phpClassResolver(), phpParts(), stripPhp() (+1 more)

### Community 128 - "Wjb"
Cohesion: 0.06
Nodes (53): $4b(), aic(), AYb(), bv(), c8b(), cUb(), cv(), dnb() (+45 more)

### Community 129 - "Qb"
Cohesion: 0.03
Nodes (81): AGb(), ar(), As(), cLb(), cr(), Dl(), dLb(), dq() (+73 more)

### Community 130 - "kib"
Cohesion: 0.29
Nodes (7): Bue(), kib(), Kqe(), nIb(), Nue(), Que(), yue()

### Community 131 - "laravelRoutes"
Cohesion: 0.26
Nodes (17): joinUri(), laravelRoutes(), phpArrayBody(), phpIsArray(), phpNamed(), phpPairs(), phpPath(), phpSplit() (+9 more)

### Community 132 - "scripts"
Cohesion: 0.33
Nodes (6): scripts, build, dev, dev:ts-node, start, test

### Community 133 - "health-csharp.mjs"
Cohesion: 0.19
Nodes (16): csLastName(), callerCheckingMethods(), closers(), CS_GLOBAL_GUARDS, csBlank(), csBuildContext(), csCors(), csFinding() (+8 more)

### Community 134 - "neb"
Cohesion: 0.40
Nodes (5): Cid(), FFb(), lz(), neb(), uId()

### Community 137 - "F8c"
Cohesion: 0.13
Nodes (18): _6c(), a7c(), b7c(), B8c(), b9c(), c7c(), d9c(), e7c() (+10 more)

### Community 139 - "$Id"
Cohesion: 0.22
Nodes (9): ALb(), $Id(), jD(), kD(), pD(), rTb(), Tjd(), Wjd() (+1 more)

### Community 140 - "fk"
Cohesion: 0.33
Nodes (6): fk(), gj(), kj(), qj(), rk(), wi()

### Community 141 - "OXc"
Cohesion: 0.07
Nodes (44): bDb(), __c(), dDb(), EXc(), fDb(), hDb(), HEb(), hxc() (+36 more)

### Community 142 - "nuxt.mjs"
Cohesion: 0.27
Nodes (14): blankBlockComments(), componentName(), conventionLists(), generatedLists(), kebabToPascal(), nuxtApps(), nuxtAutoImports(), ownNames() (+6 more)

### Community 143 - "Unslop"
Cohesion: 0.12
Nodes (16): 1. Spacing, 2. Color, 3. Icons, 4. Copy, 5. Type, 6. Layout, 7. Details, 8. Visuals (+8 more)

### Community 145 - "resolve.mjs"
Cohesion: 0.21
Nodes (13): MAX_CONFIG_BYTES, readJsonLoose(), stripJsonComments(), balancedArgs(), bestSubpathImport(), createResolver(), JS_EXTS, matchStarPattern() (+5 more)

### Community 146 - "serverless.mjs"
Cohesion: 0.24
Nodes (14): authName(), BACKGROUND, describeTrigger(), HANDLER_EXT, handlerTarget(), httpEvent(), isServerlessConfig(), parseYaml() (+6 more)

### Community 147 - "page-safety.mjs"
Cohesion: 0.19
Nodes (13): EDITOR_DEFAULT, EDITOR_PRESETS, EDITOR_SCHEMES, editorTemplate(), isEnd(), JSON_ESCAPES, LINK_BREAKERS, POLICIES (+5 more)

### Community 148 - "server"
Cohesion: 0.20
Nodes (14): scriptJson(), builtBy, cleanDismissal(), cleanFlows(), cloudPrompt(), exportMap(), joinWaitlist(), readDismissed() (+6 more)

### Community 149 - "bD"
Cohesion: 0.04
Nodes (57): ahd(), aMd(), bD(), bHd(), cFb(), cFc(), chd(), Did() (+49 more)

### Community 150 - "Do"
Cohesion: 0.60
Nodes (6): Bo(), Do(), Eo(), Fo(), kp(), yo()

### Community 151 - "bz"
Cohesion: 0.17
Nodes (23): bz(), cz(), Dz(), ez(), FId(), gz(), hkc(), IOc() (+15 more)

### Community 152 - "pjd"
Cohesion: 0.09
Nodes (51): aib(), BJb(), bub(), EMb(), eoc(), ePc(), fJb(), gJb() (+43 more)

### Community 154 - "Tokens"
Cohesion: 0.14
Nodes (14): Accent, App layout, Buttons, Dark, Depth, Icons, Light, Motion (+6 more)

### Community 155 - "40-tour.js"
Cohesion: 0.32
Nodes (12): autoSteps(), back(), buildSteps(), end(), flowStep(), go(), next(), place() (+4 more)

### Community 156 - "Ptd"
Cohesion: 0.07
Nodes (47): AMc(), BMc(), bZc(), Dkc(), DMc(), DTb(), EMc(), fkc() (+39 more)

### Community 159 - "mQb"
Cohesion: 0.04
Nodes (96): aOb(), B8b(), Boc(), BXb(), C5b(), C7b(), C9b(), Cod() (+88 more)

### Community 161 - "Fre"
Cohesion: 0.16
Nodes (22): ate(), Dre(), egb(), Ere(), Fre(), hib(), iib(), Jre() (+14 more)

### Community 163 - "OpenCode Browser Validation Skill"
Cohesion: 0.17
Nodes (11): Architecture, Development, Install for one project, Install globally (recommended), OpenCode Browser Validation Skill, Prerequisites, References, Repository layout (+3 more)

### Community 164 - "20-health.js"
Cohesion: 0.32
Nodes (11): closeList(), fixWith(), listHtml(), notAProblem(), openList(), refresh(), resolveHere(), saveDismissal() (+3 more)

### Community 165 - "rjd"
Cohesion: 0.06
Nodes (59): $2b(), ajd(), Asb(), atb(), aUc(), B3b(), bjd(), Bsd() (+51 more)

### Community 166 - "Writing names and descriptions"
Cohesion: 0.17
Nodes (12): Descriptions, Examples, How to work, Jargon → plain, Names, Plain language, Quality bar, Rules (+4 more)

### Community 167 - "Signs of slop"
Cohesion: 0.17
Nodes (12): Components, Copy, Icons, Landing pages and heroes, Motion, Right to left, Signs of slop, Spacing (+4 more)

### Community 170 - "hac"
Cohesion: 0.10
Nodes (20): $ac(), Adc(), bbc(), bDc(), cc(), DDc(), Dkb(), $Eb() (+12 more)

### Community 171 - "architecture.json schema"
Cohesion: 0.18
Nodes (12): annotations, architecture.json schema, edges, flows, Full example, Glob syntax, How files get assigned, nodes (+4 more)

### Community 172 - "plan.mjs"
Cohesion: 0.13
Nodes (20): ACCESS, buildPlanHealth(), isStr(), METHODS, parseCall(), planToScan(), routeKey(), strArr() (+12 more)

### Community 174 - "dk"
Cohesion: 0.06
Nodes (41): Aj(), bOd(), cj(), ct(), dk(), Fd(), Fn(), gk() (+33 more)

### Community 175 - "Eclipse Public License - v 2.0"
Cohesion: 0.20
Nodes (9): 1. DEFINITIONS, 2. GRANT OF RIGHTS, 3. REQUIREMENTS, 4. COMMERCIAL DISTRIBUTION, 5. NO WARRANTY {#warranty}, 6. DISCLAIMER OF LIABILITY {#disclaimer}, 7. GENERAL, Eclipse Public License - v 2.0 (+1 more)

### Community 176 - "addDocs"
Cohesion: 0.36
Nodes (10): addDocs(), cleanDoc(), commentBefore(), csXmlDoc(), extract(), hashHeader(), headerComment(), liquidDoc() (+2 more)

### Community 177 - "Browser Validation"
Cohesion: 0.22
Nodes (8): agent-browser toolbox, Applicable work, Boundaries, Browser Validation, Choosing the tool, Evidence guide, playwright-cli toolbox, snapshot()

### Community 178 - "createGraphQuery"
Cohesion: 0.47
Nodes (8): createGraphQuery(), brief(), connections(), find(), normId(), owners(), path(), show()

### Community 180 - "Blueprints: a floorplan of a system that isn't built yet"
Cohesion: 0.40
Nodes (5): Blueprints: a floorplan of a system that isn't built yet, Changes from the map, plan.json, Planning well, What the design review checks

### Community 182 - "VGd"
Cohesion: 0.33
Nodes (9): bkb(), glb(), Hte(), khc(), llb(), lte(), Sgd(), VGd() (+1 more)

### Community 183 - "Usb"
Cohesion: 0.07
Nodes (30): _7c(), AWb(), bwb(), cwb(), dwb(), Et(), ewb(), fWb() (+22 more)

### Community 187 - "Choosing boundaries"
Cohesion: 0.25
Nodes (7): Choosing boundaries, Covering the files, Flows, Sanity checks before you finish, Second level (3–12 per chip), Summaries, The top-level board (3–9 chips)

### Community 189 - "Right to left"
Cohesion: 0.25
Nodes (8): Copy, Direction, Icons, Mixed text, Numbers, Right to left, Scripture and quoted text, Type

### Community 190 - "graph-query.js"
Cohesion: 0.29
Nodes (3): FLOORPLAN_ANSWER_SCHEMA, FLOORPLAN_CHANGE_SCHEMA, FLOORPLAN_FLOW_SCHEMA

### Community 191 - "30-screens.js"
Cohesion: 0.52
Nodes (6): closeMenu(), openMenu(), place(), renderList(), renderMenu(), showScreen()

### Community 193 - "Jhb"
Cohesion: 0.29
Nodes (8): Jhb(), pse(), Rhb(), shb(), tAb(), tse(), uAb(), use()

### Community 195 - "ELKNode"
Cohesion: 0.33
Nodes (5): _classCallCheck(), ELK(), ELKNode(), _possibleConstructorReturn(), PromisedWorker()

### Community 197 - "recent.mjs"
Cohesion: 0.11
Nodes (21): block(), excludeLocally(), read(), stripBlock(), writeClaudeMd(), git(), gitInfo(), args (+13 more)

### Community 200 - "Floorplan"
Cohesion: 0.29
Nodes (7): 9. Opening the map and asking questions, A map already exists? Refresh it instead, Floorplan, Notes, Nothing built yet? Draw a blueprint, Sharing a copy, What else the map gives them (automatic)

### Community 201 - "Effects"
Cohesion: 0.29
Nodes (7): Dithering, Duotone, Effects, Glyphs, Halftone dots, Implementation, Performance

### Community 202 - "Visuals"
Cohesion: 0.29
Nodes (7): Decide what the visual is, Generate it, Objects for moments, Prompt recipe, Put it on the page, Styles that work, Visuals

### Community 203 - "ask"
Cohesion: 0.47
Nodes (6): ask(), changePlan(), claudeEmail(), cliEnv(), failCode(), runAgent()

### Community 208 - "utils/validation.ts"
Cohesion: 0.43
Nodes (4): TripType, validateCategoryPayload(), validateHistorySummary(), validateVehicleExpense()

### Community 211 - "n2b"
Cohesion: 0.40
Nodes (6): H5b(), n2b(), N5b(), o5b(), P5b(), y2b()

### Community 213 - "nud"
Cohesion: 0.33
Nodes (6): Bud(), fUd(), nud(), Qud(), TTd(), utd()

### Community 214 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 215 - "applyChange"
Cohesion: 0.50
Nodes (5): applyChange(), problems(), restore(), skillScript(), undoChange()

### Community 217 - "F6c"
Cohesion: 0.50
Nodes (5): A6c(), C6c(), D6c(), F6c(), z6c()

### Community 221 - "IRPFDependents"
Cohesion: 0.53
Nodes (5): IRPFDependents(), handleAddDependent(), handleDeleteDependent(), loadDependents(), validateCPF()

### Community 222 - "B_c"
Cohesion: 0.28
Nodes (9): A_c(), B_c(), C$c(), D_c(), F_c(), LZc(), nZc(), pZc() (+1 more)

### Community 223 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 224 - "describeCommand"
Cohesion: 0.67
Nodes (4): describeCommand(), describeTool(), nameFor(), rel()

### Community 225 - "SVd"
Cohesion: 0.11
Nodes (46): Aee(), afe(), AVd(), Bee(), Bfe(), BXd(), Cee(), Cfe() (+38 more)

### Community 229 - "DMb"
Cohesion: 0.50
Nodes (4): DMb(), FMb(), QKb(), YMb()

### Community 230 - "Gie"
Cohesion: 0.50
Nodes (4): fke(), Gie(), gke(), Hie()

### Community 259 - "dib"
Cohesion: 0.11
Nodes (23): Cob(), dib(), DOb(), DSd(), eOb(), FOb(), gGb(), GIb() (+15 more)

### Community 291 - "Omd"
Cohesion: 0.33
Nodes (7): Ade(), Fde(), Omd(), Pmd(), Qmd(), Rmd(), Tmd()

### Community 302 - "lXc"
Cohesion: 0.09
Nodes (33): aYc(), BIb(), CBb(), Cpc(), CWc(), cYc(), e6b(), _ec() (+25 more)

## Knowledge Gaps
- **2 isolated node(s):** `eslint:recommended`, `RFC-4180`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1464 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **29 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `r()` connect `refresh.mjs` to `Kfb`, `elk.bundled.js`, `describe.mjs`, `build.mjs`?**
  _High betweenness centrality (0.391) - this node is a cross-community bridge._
- **What connects `eslint:recommended`, `RFC-4180` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `auth.service.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.030416911332941866 - nodes in this community are weakly interconnected._
- **Why does `requireAuth()` connect `app.ts` to `MERTILO — FASE 4.1 — RELATÓRIO TÉCNICO FINAL`, `csv-import.service.ts`, `auth.service.ts`?**
  _High betweenness centrality (0.138) - this node is a cross-community bridge._
- **Should `csv-import.service.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.048959048272706474 - nodes in this community are weakly interconnected._
- **Should `elk.bundled.js` be split into smaller, more focused modules?**
  _Cohesion score 0.004796796455653063 - nodes in this community are weakly interconnected._
- **Should `app/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.05603864734299517 - nodes in this community are weakly interconnected._