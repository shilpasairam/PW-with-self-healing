# Playwright AI Agent – Automated Test Generation & Self-Healing

A **full-stack Playwright test automation framework** powered by AI (OpenAI / Google Gemini) that automates test planning, code generation, failure diagnosis, and self-healing of broken tests.

## 🎯 Strategy

### Core Philosophy
- **Zero Manual Scaffolding** – Generate spec files, Page Objects, and test data from ticket descriptions
- **Strict POM Standards** – All selectors live in Page Objects; specs contain only test logic
- **AI-Driven Repair** – Automatically fix flaky tests and heal broken locators after UI changes
- **Framework Agnostic** – Reusable patterns work with any web application

### Four Core Features

| Feature | Purpose | AI Model | Input | Output |
|---------|---------|----------|-------|--------|
| **Planner** | Analyze ticket → produce structured test plan | LLM | Ticket ID (Jira/ADO) | JSON test plan with scenarios |
| **Generator** | Plan → generate Playwright specs, POMs & fixtures | LLM | Test plan JSON | TypeScript specs, Page Objects, fixture JSON |
| **Fixer** | Diagnose failing tests → patch broken specs | LLM | Failed test + error | Corrected spec file |
| **Healer** | Parse test-results → auto-fix broken locators | LLM | Results JSON + errors | Patched Page Object files |

## 🏗️ Approach

### Architecture Layers

```
┌─ CLI (agent/cli.ts) ──────────────────────────┐
│  Interactive mode selection & argument parsing │
└──────────────────┬──────────────────────────────┘
                   │
┌─ Orchestrator (agent/index.ts) ────────────────┐
│  runPlan() → runGenerate() → runFix() → runHeal()│
└──────────────────┬──────────────────────────────┘
                   │
┌─ Skills Layer ────────────────────────────────┐
│  fetchTicket    ← Jira/ADO ticket fetcher      │
│  planTest       ← Test plan generator          │
│  generateTests  ← Spec + POM + Fixture gen     │
│  fixTest        ← Failing test analyzer        │
│  healTest       ← Locator self-healer          │
└──────────────────┬──────────────────────────────┘
                   │
┌─ AI Client (agent/aiClient.ts) ───────────────┐
│  complete()     ← OpenAI / Gemini via prompts  │
│  stripCodeFences() ← Output cleanup            │
└──────────────────┬──────────────────────────────┘
                   │
┌─ Test Framework ──────────────────────────────┐
│  tests/pages/BasePage.ts    ← Shared base      │
│  tests/pages/*.ts           ← Page Objects     │
│  tests/specs/*.spec.ts      ← Test specs       │
│  tests/fixtures/*.json      ← Test data        │
└───────────────────────────────────────────────┘
```

### Framework Standards (Strictly Enforced)

#### 1. **Zero Selectors in Specs**
- **Rule**: Specs ONLY call Page Object methods
- **Why**: Centralized maintenance; specs remain readable and stable

```typescript
// ✅ CORRECT
await loginPage.login(email, password);
await dashboardPage.verifyWelcomeMessage();

// ❌ WRONG
await page.locator('[data-testid="email"]').fill(email);
```

#### 2. **Page Object Structure**
- Private readonly Locators
- Public async methods for actions & assertions
- Extend `BasePage` for shared utilities
- Prefix assertion methods with `verify`

```typescript
export class LoginPage extends BasePage {
  private readonly emailInput: Locator;
  
  async fillEmail(email: string): Promise<void> { }
  async verifyErrorVisible(): Promise<void> { }
}
```

#### 3. **Fixture & Mock Data**
- JSON fixtures in `tests/fixtures/`
- Realistic but synthetic data
- Imported as JSON modules in specs
- One fixture file per feature/page object

#### 4. **Selector Priority (for Healing)**
1. `data-testid` (most stable)
2. ARIA role + accessible name
3. Label text
4. Unique CSS class
5. Text content (fallback)

---

## 📋 Usage Instructions

### Prerequisites

1. **Node.js 18+** installed
2. **API Key** – OpenAI or Google Gemini
3. **Ticket Source** (optional) – Jira or Azure DevOps credentials
4. **Workspace**: `c:\Automation\Playwright\`

### Setup

#### 1. Install Dependencies
```bash
cd c:\Automation\Playwright
npm install
npx playwright install
```

#### 2. Configure Environment
```bash
cp .env.example .env
```

Edit `.env`:
```env
# Required
BASE_URL=http://localhost:3000
OPENAI_API_KEY=sk-...         # or use GEMINI_API_KEY
OPENAI_MODEL=gpt-4o

# Optional (for ticket fetching)
JIRA_BASE_URL=https://your-org.atlassian.net
JIRA_USER_EMAIL=you@example.com
JIRA_API_TOKEN=your-jira-token
```

### Commands

#### 📋 **Mode 1: Plan** – Generate test plan from ticket
```bash
npm run agent:plan -- --ticket PROJ-123
```
**Output**: `tests/plans/proj-123-plan.json` with structured scenarios

**Interactive Mode**:
```bash
npm run agent
# Select: 📋 Plan
# Enter: PROJ-123
```

---

#### ⚙️ **Mode 2: Generate** – Create specs, Page Objects & fixtures
```bash
npm run agent:generate -- --ticket PROJ-123
```
**Output**:
- `tests/specs/proj-123.spec.ts` (Playwright TypeScript spec)
- `tests/pages/MyFeaturePage.ts` (Page Object class)
- `tests/fixtures/proj-123.json` (test data)
- `tests/plans/proj-123-plan.json` (test plan)

**Full pipeline**: ticket → plan → generate

---

#### 🔧 **Mode 3: Fix** – Repair failing test automatically
```bash
npm run agent:fix \
  --spec tests/specs/login.spec.ts \
  --test "Login with valid credentials" \
  --error "Locator not found: [data-testid='email']"
```

**Output**: Patched `tests/specs/login.spec.ts` with inline fix explanations

**Interactive Mode**:
```bash
npm run agent
# Select: 🔧 Fix
# Enter: tests/specs/login.spec.ts
# Enter: Login with valid credentials
# Enter: error message
```

---

#### 💊 **Mode 4: Heal** – Auto-fix broken locators from test results
```bash
npm run pw:test        # Run tests → generates test-results/results.json
npm run agent:heal -- --results test-results/results.json
```

**Output**: Patched `tests/pages/*.ts` with healed locators

The healer:
1. Parses Playwright results JSON
2. Extracts locator failure patterns
3. Generates stable selector alternatives
4. Patches Page Object files with `// healed:` comments

---

### Full Testing Workflow

#### Step 1: Run Tests
```bash
npm run pw:test
npm run pw:test:headed        # With browser UI
npm run pw:test:ui            # Interactive runner
```

#### Step 2: View Reports
```bash
npm run pw:report
```

#### Step 3: Fix Failures (if any)
```bash
npm run agent:heal -- --results test-results/results.json
```

#### Step 4: Re-run Tests
```bash
npm run pw:test
```

---

### Advanced Usage

#### Dry-Run (preview without writing files)
```bash
npm run agent -- --mode generate --ticket PROJ-123 --dry-run
```

#### Overwrite Existing Files
```bash
npm run agent -- --mode generate --ticket PROJ-123 --overwrite
```

#### Use Gemini Instead of OpenAI
```env
AI_PROVIDER=gemini
GEMINI_API_KEY=AIza...
GEMINI_MODEL=gemini-1.5-flash
```

#### Custom Base URL
```env
BASE_URL=https://staging.example.com
```

---

## 📂 Project Structure & Scaffold

### Full Directory Tree

```
c:/Automation/Playwright/
│
├── 📄 Configuration Files
│   ├── .env.example               ← Copy to .env (API keys, BASE_URL)
│   ├── .gitignore                 ← Exclude node_modules, dist, test-results
│   ├── package.json               ← npm scripts & dependencies
│   ├── tsconfig.json              ← TypeScript compiler (main)
│   └── tsconfig.agent.json        ← TypeScript compiler (agent only)
│
├── playwright.config.ts           ← Browser config, retries, reporters, timeout
│
├── 📁 agent/                      ← AI Agent orchestration layer
│   ├── cli.ts                     ← Interactive CLI entry point
│   │   └── Modes: plan | generate | fix | heal
│   ├── index.ts                   ← Orchestrator with 4 run functions
│   │   ├── runPlan()              ← Fetch ticket → generate test plan JSON
│   │   ├── runGenerate()          ← Plan → spec + POM + fixture
│   │   ├── runFix()               ← Analyze failing test → patch spec
│   │   └── runHeal()              ← Parse results JSON → heal Page Objects
│   ├── aiClient.ts                ← Unified AI client (OpenAI + Gemini)
│   │   ├── complete()             ← Send prompt to LLM
│   │   └── stripCodeFences()      ← Clean markdown code blocks
│   ├── types.ts                   ← Shared TypeScript interfaces
│   │   ├── TicketDetails          ← Jira/ADO ticket metadata
│   │   ├── GeneratedFile          ← Output file struct
│   │   ├── TestPlan               ← Structured plan with scenarios
│   │   ├── TestScenario           ← Individual test case
│   │   ├── FailedTest             ← Test failure info
│   │   ├── HealRequest            ← Healer input
│   │   └── AgentRunResult         ← Pipeline output
│   │
│   ├── 📁 prompts/                ← LLM system prompts (framework standards)
│   │   ├── plannerPrompt.ts       ← "Generate structured JSON test plan"
│   │   │   └── Output: { ticketId, title, scenarios[], generatedAt }
│   │   ├── generatorPrompt.ts     ← 3 prompts (spec, page, fixture)
│   │   │   ├── generatorSpecPrompt – "Zero selectors, POM-only calls"
│   │   │   ├── generatorPagePrompt – "Locators private, methods public"
│   │   │   └── generatorFixturePrompt – "Realistic JSON test data"
│   │   ├── fixerPrompt.ts         ← "Analyze error, patch only broken lines"
│   │   │   └── Output: TypeScript spec with inline fix comments
│   │   └── healerPrompt.ts        ← "Update broken selectors (priority: data-testid > role > text)"
│   │       └── Output: Updated locator definitions with // healed: comments
│   │
│   ├── 📁 skills/                 ← Core agent capabilities (modular)
│   │   ├── fetchTicket.ts         ← Ticket retriever
│   │   │   ├── Jira API integration
│   │   │   ├── Azure DevOps API integration
│   │   │   └── Manual fallback (no ticket source)
│   │   ├── planTest.ts            ← Planner skill
│   │   │   └── complete(plannerPrompt) → TestPlan JSON
│   │   ├── generateTests.ts       ← Generator skill (parallel)
│   │   │   ├── generate spec file (generatorSpecPrompt)
│   │   │   ├── generate Page Object (generatorPagePrompt)
│   │   │   └── generate fixture (generatorFixturePrompt)
│   │   ├── fixTest.ts             ← Fixer skill
│   │   │   └── Read spec + error → complete(fixerPrompt) → patched spec
│   │   ├── healTest.ts            ← Healer skill
│   │   │   ├── healTest() – Patch single Page Object
│   │   │   └── parseFailuresFromResults() – Parse Playwright results.json
│   │   │
│   │   └── 📁 utils/              ← Helper utilities
│       ├── logger.ts              ← Chalk-colored console output
│       │   ├── logger.step()      ← Yellow ▶ (in-progress)
│       │   ├── logger.success()   ← Green ✔
│       │   ├── logger.warn()      ← Yellow ⚠
│       │   ├── logger.error()     ← Red ✖
│       │   ├── logger.info()      ← Blue ℹ
│       │   └── logger.divider()   ← Horizontal line
│       └── fileWriter.ts          ← Atomic file writing
│           ├── writeFiles()       ← Batch write with existence checks
│           └── Respects --overwrite flag
│
├── 📁 tests/                      ← Playwright test suite
│   ├── 📁 pages/                  ← Page Object Models (POM)
│   │   ├── BasePage.ts            ← Abstract base class
│   │   │   ├── goto()             ← Navigate to URL
│   │   │   ├── waitForPageLoad()  ← Network idle
│   │   │   ├── verifyUrl()        ← Assert current URL
│   │   │   ├── verifyTitle()      ← Assert page title
│   │   │   ├── verifyVisible()    ← Assert element visibility
│   │   │   ├── verifyText()       ← Assert element text
│   │   │   └── takeScreenshot()   ← Capture screenshot
│   │   ├── LoginPage.ts           ← Example Page Object (extends BasePage)
│   │   │   ├── [Private] emailInput, passwordInput, loginButton, errorMessage
│   │   │   ├── fillEmail()        ← Public action method
│   │   │   ├── fillPassword()     ← Public action method
│   │   │   ├── clickLogin()       ← Public action method
│   │   │   ├── login()            ← Public composite action
│   │   │   ├── verifyLoginPageLoaded() ← Public assertion
│   │   │   ├── verifyErrorMessage()    ← Public assertion
│   │   │   └── verifyErrorNotVisible() ← Public assertion
│   │   └── index.ts               ← Barrel export (BasePage, LoginPage, ...)
│   │
│   ├── 📁 specs/                  ← Playwright test specs (.spec.ts)
│   │   └── login.spec.ts          ← Example spec (zero selectors!)
│   │       ├── test.describe("Login")
│   │       ├── test.beforeEach() – Setup page + instantiate POM
│   │       ├── test("TC-001 – Login with valid credentials")
│   │       │   └── await loginPage.login(...) → assert redirect
│   │       ├── test("TC-002 – Invalid credentials shows error")
│   │       │   └── await loginPage.login(...) → verifyErrorMessage()
│   │       └── test("TC-003 – Render required fields")
│   │           └── await loginPage.verifyLoginPageLoaded()
│   │
│   ├── 📁 fixtures/               ← Test data (JSON)
│   │   └── users.json             ← Example: { users: { valid, admin, invalid, lockedOut } }
│   │
│   ├── 📁 support/                ← Playwright utilities & fixtures
│   │   └── fixtures.ts            ← Extended test fixture with POM injection
│   │       └── test fixture injects loginPage for specs that need it
│   │
│   ├── 📁 plans/                  ← AI-generated test plans (created by planner)
│   │   ├── proj-123-plan.json    ← JSON structure:
│   │   │   ├── ticketId
│   │   │   ├── title
│   │   │   ├── scenarios[] – Array of TestScenario
│   │   │   │   ├── id (TC-001, TC-002, ...)
│   │   │   │   ├── title
│   │   │   │   ├── steps[] – Gherkin-style steps
│   │   │   │   ├── expectedResult
│   │   │   │   └── tags[] – [smoke, regression, e2e, ...]
│   │   │   └── generatedAt – ISO-8601 timestamp
│   │   └── proj-456-plan.json    ← Additional generated plans
│   │
│   └── 📁 screenshots/            ← Captured on test failure
│       └── (auto-generated by Playwright)
│
└── 📁 test-results/               ← Test output (auto-generated)
    ├── results.json               ← Machine-readable test results
    ├── index.html                 ← HTML report
    ├── trace.zip                  ← Trace for debugging
    └── screenshots/               ← Failure screenshots
```

### Key Files Summary

| File | Purpose | Generated? |
|------|---------|-----------|
| `agent/cli.ts` | Interactive CLI mode selector | 🔧 Manual |
| `agent/index.ts` | 4 run functions (plan/generate/fix/heal) | 🔧 Manual |
| `agent/prompts/*.ts` | LLM system prompts enforcing standards | 🔧 Manual |
| `agent/skills/*.ts` | Modular capabilities (fetch, plan, generate, fix, heal) | 🔧 Manual |
| `tests/pages/BasePage.ts` | Abstract base (helpers, assertions) | 🔧 Manual |
| `tests/pages/LoginPage.ts` | Example Page Object | 🔧 Manual |
| `tests/specs/*.spec.ts` | Playwright test specs | 🤖 AI-Generated |
| `tests/fixtures/*.json` | Test data | 🤖 AI-Generated |
| `tests/plans/*.json` | Test plans from planner | 🤖 AI-Generated |

### Generated vs. Manual Files

**🔧 Framework Files (You Create Once)**
- `agent/*` – Agent orchestration & skills
- `tests/pages/BasePage.ts` – Shared base class
- Config files – `playwright.config.ts`, `tsconfig.json`, `.env`

**🤖 Generated by AI Agent (Repeatedly)**
- `tests/specs/*.spec.ts` – From test plans
- `tests/pages/Custom*.ts` – Feature-specific Page Objects
- `tests/fixtures/*.json` – Test data
- `tests/plans/*.json` – Structured test scenarios

---

## 🚀 Quick Start Example

### Scenario: Add tests for a new "Forgot Password" feature

```bash
# 1. Plan
npm run agent:plan -- --ticket PROJ-456

# Review: tests/plans/proj-456-plan.json

# 2. Generate
npm run agent:generate -- --ticket PROJ-456

# Review generated files:
#   - tests/specs/proj-456.spec.ts
#   - tests/pages/ForgotPasswordPage.ts
#   - tests/fixtures/proj-456.json

# 3. Run tests
npm run pw:test -- --grep "Forgot"

# 4. If failures, heal
npm run agent:heal -- --results test-results/results.json

# 5. Re-run
npm run pw:test
```

---

## 📊 Playwright Configuration

### Defaults (from `playwright.config.ts`)
- **Browsers**: Chromium, Firefox, WebKit, Mobile Chrome
- **Timeout**: 30 seconds per test, 5 seconds per expect()
- **Retries**: 0 (local), 2 (CI)
- **Reporters**: List, HTML, JSON
- **Screenshots**: On failure
- **Videos**: On failure
- **Traces**: On first retry

### Custom Configuration
Edit `playwright.config.ts`:
```typescript
retries: 1,                    // Retry failed tests
workers: 4,                    // Parallel workers
timeout: 60_000,               // Per-test timeout
```

---

## 🔍 Troubleshooting

### Issue: "OPENAI_API_KEY is not set"
**Solution**: Create `.env` from `.env.example` and add your key

### Issue: "Locator not found" errors
**Solution**: Run healer to auto-fix:
```bash
npm run agent:heal -- --results test-results/results.json
```

### Issue: Tests timeout
**Solution**: Increase `expect().toBeVisible()` timeout or add explicit wait:
```typescript
await page.waitForLoadState('networkidle');
```

### Issue: Page Object not found on import
**Solution**: Ensure path alias in `tsconfig.json`:
```json
"paths": { "@pages/*": ["tests/pages/*"] }
```

---

## 💡 Best Practices

1. **Always use data-testid** – Most stable for selectors
   ```html
   <button data-testid="login-button">Sign In</button>
   ```

2. **Keep specs business-focused** – Describe what, not how
   ```typescript
   await loginPage.login(validEmail, validPassword);
   // NOT: await page.fill('[data-testid="..."]', ...);
   ```

3. **Generate fixtures with realistic data** – Avoids false passes
   ```json
   { "email": "testuser@example.com", "password": "Test@1234" }
   ```

4. **Run healer after UI changes** – Catch selector drift early
   ```bash
   npm run agent:heal -- --results test-results/results.json
   ```

5. **Use tags for filtering** – Organize test suites
   ```typescript
   test('Login @smoke @regression', async () => { });
   // Run: npm run pw:test -- --grep "@smoke"
   ```

---

## 📝 Example: Creating a New Test Feature

### 1. Create Ticket (or use existing)
- Title: "User Profile Page – Display & Edit"
- Acceptance Criteria:
  - User can view profile information
  - User can edit name/email
  - Invalid email shows error

### 2. Generate Tests
```bash
npm run agent:generate -- --ticket PROJ-789
```

### 3. Review Generated Files
- `tests/specs/proj-789.spec.ts` – All scenarios from AC
- `tests/pages/UserProfilePage.ts` – Locators + methods
- `tests/fixtures/proj-789.json` – Test data

### 4. Customize (if needed)
- Add custom assertions
- Update fixture data for your app
- Add tags for filtering

### 5. Run & Monitor
```bash
npm run pw:test -- --grep "User Profile"
npm run pw:report
```

---

## 🔗 Integration Points

### Jira
```env
JIRA_BASE_URL=https://your-org.atlassian.net
JIRA_USER_EMAIL=you@example.com
JIRA_API_TOKEN=<generated-at-atlassian.net/manage/api-tokens>
```

### Azure DevOps
```env
ADO_ORG=your-organization
ADO_PROJECT=your-project
ADO_PAT=<personal-access-token>
```

### OpenAI
```env
OPENAI_API_KEY=sk-proj-...
OPENAI_MODEL=gpt-4o    # or gpt-4-turbo, gpt-3.5-turbo
```

### Google Gemini
```env
AI_PROVIDER=gemini
GEMINI_API_KEY=AIza...
GEMINI_MODEL=gemini-1.5-flash
```

---

## 📚 TypeScript Paths (Aliases)

For cleaner imports:
```typescript
// Instead of:
import { BasePage } from '../../../pages/BasePage';

// Use:
import { BasePage } from '@pages/BasePage';
```

This is configured in `tsconfig.json`:
```json
"paths": {
  "@pages/*": ["tests/pages/*"],
  "@fixtures/*": ["tests/fixtures/*"],
  "@utils/*": ["tests/utils/*"],
  "@agent/*": ["agent/*"]
}
```

---

## 🎓 Framework Standards Checklist

Before committing tests:
- [ ] All selectors are in Page Objects (zero in specs)
- [ ] All Page Objects extend `BasePage`
- [ ] Assertion methods are prefixed with `verify`
- [ ] Fixture files use `data-testid` attributes
- [ ] Tests are grouped with `test.describe()`
- [ ] No hard-coded `page.waitForTimeout()` calls
- [ ] Specs use `.toBeVisible()`, `.toBeEnabled()`, etc.
- [ ] Generated files have `// Auto-generated` header

---

## 🤝 Contributing

When adding new prompts or skills:
1. Keep prompts focused on one task
2. Always strip code fences in output
3. Output ONLY valid TypeScript/JSON (no prose)
4. Test with both OpenAI and Gemini
5. Validate generated code before committing

---

## 📞 Support & Debugging

### Enable Verbose Logging
```bash
DEBUG=pw:* npm run pw:test
```

### Run Single Test
```bash
npm run pw:test -- tests/specs/login.spec.ts
```

### Run Tests with Trace
```bash
npm run pw:test -- --trace on
# View trace: npx playwright show-trace trace.zip
```

### Check AI Provider Status
```bash
curl https://api.openai.com/v1/models \
  -H "Authorization: Bearer $OPENAI_API_KEY"
```

---

## 📄 License

Internal automation framework – use within your organization.

---

**Last Updated**: 2026-06-21  
**Framework Version**: 1.0.0  
**Playwright Version**: ^1.45.0
