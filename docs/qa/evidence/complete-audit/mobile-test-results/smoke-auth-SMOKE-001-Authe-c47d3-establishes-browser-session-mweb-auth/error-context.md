# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: smoke/auth.spec.ts >> SMOKE-001 Authentication >> API signup establishes browser session
- Location: e2e/smoke/auth.spec.ts:50:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator:  getByText('E2E').first()
Expected: visible
Received: hidden
Timeout:  20000ms

Call log:
  - Expect "toBeVisible" getByText('E2E').first() with timeout 20000ms
  - waiting for getByText('E2E').first()
    42 × locator resolved to <p class="truncate text-sm font-medium">E2E User</p>
       - unexpected value "hidden"

```

```yaml
- banner:
  - button "Open menu"
  - button "Search"
  - button "Notifications"
  - button "Account menu": E
- main:
  - heading "Good Afternoon, E2E!" [level=1]
  - paragraph: Track your job applications, learning progress and daily goals.
  - paragraph: Companies Applied
  - paragraph: "0"
  - paragraph: No change this week
  - paragraph: Interviews
  - paragraph: "0"
  - paragraph: 0 upcoming
  - paragraph: Offers / Selected
  - paragraph: "0"
  - paragraph: No new offers this month
  - paragraph: Rejected
  - paragraph: "0"
  - paragraph:
    - link "View all":
      - /url: /applications?status=rejected
  - paragraph: Study Goal (Today)
  - paragraph: 0 / 6 hrs
  - text: 0%
  - paragraph: Total Study Time
  - paragraph: 0 hrs
  - paragraph: This Month
  - heading "Today's Schedule & Tasks" [level=3]
  - link "View All":
    - /url: /tasks
  - button "Add Task"
  - paragraph:
    - text: Nothing scheduled today.
    - link "Add a task":
      - /url: /tasks?new=1
  - heading "Study Time Goal" [level=3]
  - link "Edit Goal":
    - /url: /settings?tab=preferences
  - img
  - text: 0h 00m of 6 hrs
  - list:
    - listitem: Study 0h 00m
    - listitem: Applications 0h 00m
    - listitem: Interview Prep 0h 00m
    - listitem: Other 0h 00m
  - heading "Quick Actions" [level=3]
  - button "Add Company"
  - button "Log Application"
  - button "Add Interview"
  - button "Log Study Time"
  - button "Set Target"
  - button "Add Note"
  - heading "Recent Applications" [level=3]
  - link "View All":
    - /url: /applications
  - list:
    - listitem: No applications yet.
  - heading "Study Topics Progress" [level=3]
  - link "View All":
    - /url: /study-plan
  - list:
    - listitem: No active topics.
  - heading "Active Goals" [level=3]
  - link "Edit":
    - /url: /targets
  - list:
    - listitem: No active goals.
  - heading "Time Distribution (This Week)" [level=3]
  - text: 0m Study 0% Applications 0% Interview Prep 0% Other 0%
  - heading "Upcoming Interviews" [level=3]
  - link "View All":
    - /url: /interviews
  - list:
    - listitem: No upcoming interviews.
  - heading "Application Status" [level=3]
  - link "Analytics":
    - /url: /analytics
  - application
  - text: 0 Total
  - list:
    - listitem: Applied 0
    - listitem: Interview 0
    - listitem: Selected 0
    - listitem: Rejected 0
  - heading "Calendar" [level=3]
  - link "View All":
    - /url: /calendar?date=2026-10-23
  - text: October 2026
  - button "Previous month"
  - button "Next month"
  - text: Sun Mon Tue Wed Thu Fri Sat
  - button "27"
  - button "28"
  - button "29"
  - button "30"
  - button "1"
  - button "2"
  - button "3"
  - button "4"
  - button "5"
  - button "6"
  - button "7"
  - button "8"
  - button "9"
  - button "10"
  - button "11"
  - button "12"
  - button "13"
  - button "14"
  - button "15"
  - button "16"
  - button "17"
  - button "18"
  - button "19"
  - button "20"
  - button "21"
  - button "22"
  - button "23"
  - button "24"
  - button "25"
  - button "26"
  - button "27"
  - button "28"
  - button "29"
  - button "30"
  - button "31"
  - heading "Recent Activities" [level=3]
  - link "View All":
    - /url: /analytics?section=activity
  - list:
    - listitem: Your activity will show up here.
  - paragraph: Welcome to ProgressStack!
  - paragraph: Start by adding your first application or study topic.
  - link "Add Application":
    - /url: /applications?new=1
  - link "Add Topic":
    - /url: /study-plan?new=1
- region "Notifications alt+T"
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | import { TEST_PASSWORD, loginViaUi, logoutViaUi, signupViaApi, uniqueEmail } from '../helpers/auth';
  3  | import { trackRuntimeErrors } from '../helpers/console';
  4  | 
  5  | test.describe('SMOKE-001 Authentication', () => {
  6  |   test('signup → logout → login → invalid login → forgot-password', async ({ page }) => {
  7  |     const runtime = trackRuntimeErrors(page);
  8  |     const email = uniqueEmail('auth');
  9  |     const password = TEST_PASSWORD;
  10 | 
  11 |     await page.goto('/signup');
  12 |     await page.getByPlaceholder('Enter your full name').fill('Auth Tester');
  13 |     await page.getByPlaceholder('Enter your email address').fill(email);
  14 |     await page.getByPlaceholder('Create a password').fill(password);
  15 |     await page.getByPlaceholder('Confirm your password').fill(password);
  16 |     await page.getByRole('button', { name: /create account|sign up|get started/i }).click();
  17 |     await expect(page).toHaveURL(/\/($|\?)/, { timeout: 20_000 });
  18 |     await expect(page.getByRole('heading').first()).toBeVisible();
  19 | 
  20 |     await logoutViaUi(page);
  21 | 
  22 |     await loginViaUi(page, email, password);
  23 |     await expect(page.getByRole('heading').first()).toBeVisible();
  24 | 
  25 |     await logoutViaUi(page);
  26 |     await page.goto('/login');
  27 |     await page.getByPlaceholder('Enter your email address').fill(email);
  28 |     await page.getByPlaceholder('Enter your password').fill('WrongPass1!');
  29 |     await page.getByRole('button', { name: /^login$/i }).click();
  30 |     await expect(page.getByText(/invalid email or password/i)).toBeVisible();
  31 | 
  32 |     await page.getByRole('link', { name: /forgot password/i }).click();
  33 |     await expect(page).toHaveURL(/\/forgot-password/);
  34 |     await expect(page.getByText('Enter your account email and choose a new password')).toBeVisible();
  35 |     const newPassword = 'Reset@123';
  36 |     await page.getByPlaceholder('Enter your email address').fill(email);
  37 |     await page.getByPlaceholder('Create a new password').fill(newPassword);
  38 |     await page.getByPlaceholder('Confirm your new password').fill('Mismatch@1');
  39 |     await page.getByRole('button', { name: /update password/i }).click();
  40 |     await expect(page.getByText('Passwords do not match')).toBeVisible();
  41 |     await page.getByPlaceholder('Confirm your new password').fill(newPassword);
  42 |     await page.getByRole('button', { name: /update password/i }).click();
  43 |     await expect(page).toHaveURL(/\/login/);
  44 |     await loginViaUi(page, email, newPassword);
  45 |     await expect(page.getByRole('heading').first()).toBeVisible();
  46 | 
  47 |     runtime.assertClean();
  48 |   });
  49 | 
  50 |   test('API signup establishes browser session', async ({ page }) => {
  51 |     const account = await signupViaApi(page.request);
  52 |     await page.goto('/');
  53 |     await expect(page).not.toHaveURL(/\/login/);
> 54 |     await expect(page.getByText(account.fullName.split(' ')[0], { exact: false }).first()).toBeVisible({ timeout: 20_000 });
     |                                                                                            ^ Error: expect(locator).toBeVisible() failed
  55 |   });
  56 | });
  57 | 
```