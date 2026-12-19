# موقع غرفة تجارة إربد (مشروع تخرج)

**© 2026 The_RNJ_Dev. All rights reserved.** Designed and developed by The_RNJ_Dev. See [LICENSE](LICENSE): no copying, reuse or submission as someone else's work without written permission.

Backend: ASP.NET Core (.NET 10) + SQL Server (the local default instance, `localhost`). The pages are served by the same program, so one command runs everything.

## How to run
1. Make sure the SQL Server service (MSSQLSERVER) is running, with TCP/IP enabled on port 1433. The same database can be opened in DBeaver: host `localhost`, port `1433`, Windows Authentication, "Trust Server Certificate" ticked.
2. Open a terminal inside this folder.
3. Run: `dotnet run -p:UseAppHost=false`
4. Open http://localhost:5223 (it opens the home page, /home/home.html)

The database `IrbidChamberDemoDb` is created and filled with fake data on the first run. To start from fresh data, drop that database and run again:
`sqlcmd -S localhost -E -C -Q "DROP DATABASE IrbidChamberDemoDb"`
(Drop it once after this update too: membership numbers, certificate of origin types, feedback and the two staff roles changed the tables. `EnsureCreated()` does not change an existing database.)

## Demo accounts
- Member with a membership: member@chamber.test / Member@123 (membership number 100001) — log in at /account/account.html (requests R-{year}-0001..0003 are his)
- Merchant without a membership: trader@chamber.test / Trader@123 — can send a membership request and register in courses, but not renew or request a certificate of origin
- Chamber staff: staff@chamber.test / Staff@123 — log in at /staff-login/staff-login.html (requests, feedback, news)
- Academy staff: academy@chamber.test / Academy@123 — log in at /academy-login/academy-login.html (course registrations, courses)
- The logins are separate: each one refuses the other roles.
- Demo request numbers to try in tracking: R-{current year}-0001 to 0011
- Demo paid bill: {current year}0101000001 (membership of R-{current year}-0001)

## Who can use what
- Tracking a request: anyone with the reference number.
- Membership request and course registration: a logged-in merchant account.
- Renewal and certificate of origin: a logged-in merchant who is a chamber member (has a membership number).
- Payment: a logged-in merchant, for their own accepted items. The membership number is given when the membership request is accepted, so e-service fees are always paid by a member; course fees can be paid by any account.
- The pages show a message with a login / sign up button, or "for members only", instead of the form.

## Payment portal (eFAWATEERcom simulation)
- When the staff accept a request or a course registration, it appears on the payment portal for its owner.
- The merchant chooses the request or course, types the amount (the official fee in `Helpers/BillHelper.cs` is shown as a hint) and gets a 14-digit bill number, then pays it. Anyone can look up a bill by its number.
- The tracking page, "حسابي" and both staff dashboards show the payment status. A bill is paid only once.
- This is a simulation: no card or bank details are asked for and no money is taken. A real eFAWATEERcom connection needs a biller contract with Madfooatcom; the "pay" endpoint would then be replaced by eFAWATEERcom's payment notification.

## AI assistants (n8n)
- **Visitors' assistant** ("مساعد الغرفة", every visitor page): answers about the services, tracks a request by its number, lists courses and news.
- **Staff assistant** ("مساعد الموظف", chamber staff dashboard): request summary, review of one request (missing documents), rejection-note and news drafts, feedback analysis. It only reads and suggests; the staff decide.
- Both are n8n Cloud workflows, saved in `docs/n8n/` (import them with "Import JSON"). They reach the site through a public VS Code dev tunnel on port 5223.
- To turn the staff assistant on, create `appsettings.Local.json` (it is in `.gitignore`, never commit it):
  ```json
  { "StaffAssistant": { "ChatUrl": "<the staff workflow's Production chat URL>", "Key": "<a long random text>" } }
  ```
  In n8n, give the staff chat node a Basic Auth credential (user `chamber-site`, password = Key) and the three tools a Header Auth credential (`X-Assistant-Key` = Key), then Publish.
- For the demo, all of these must be on: the PC, the site (`dotnet run`), the tunnel (Public), and both workflows (Published).

## Folder map
Each page has its own folder in `Features/` with its html, css, js and C# controller:

| Folder | Page | C# |
|---|---|---|
| `home` | home page | `HomeController` (statistics) |
| `news` | news list | `NewsController` |
| `article` | one news item | `ArticleController` |
| `membership` | membership form (with files) | `MembershipController` |
| `membership-success` | confirmation after sending | (none) |
| `membership-track` | track any request by number | `MembershipTrackController` |
| `membership-dashboard` | chamber staff: requests (membership, renewal, certificate of origin), charts, feedback, news | `MembershipDashboardController` |
| `renewal` | membership renewal form | `RenewalController` |
| `certificate` | certificate of origin form (two types) | `CertificateController` |
| `academy` | courses + registration | `AcademyController` |
| `account` | merchant sign up / log in, "my requests" (+ shared logout / "me") | `AccountController` |
| `payment` | payment portal: issue a bill, look it up and pay (eFAWATEERcom simulation) | `PaymentController` |
| `staff-login` | chamber staff login | `StaffLoginController` |
| `academy-login` | academy staff login | `AcademyLoginController` |
| `academy-dashboard` | academy staff: course registrations | `AcademyDashboardController` |
| `academy-courses` | academy staff: add / edit / delete courses | `AcademyCoursesController` |

Shared code:
- `wwwroot/shared/` common.js (API calls, helpers, header/footer, feedback button, login / member checks), site.css (header/footer), pages.css (forms, lists), service-form.css (e-service forms), staff-dashboard.css (staff pages); `wwwroot/images/`
- `Models/` tables, `Data/` DbContext and seed data, `Helpers/` password hashing, login cookie, request, membership and bill numbers, uploads
- `App_Data/uploads/` files attached to the requests (outside the served folders, so only staff can open them)
- `docs/backend-spec.md` the tables, rules and endpoints

## Notes
- Login uses a cookie (not JWT), because the site and the API are served together.
- Only .html, .css and .js are served from `Features/`; the .cs files are never sent to the browser.
- Passwords are hashed with PBKDF2 in `Helpers/PasswordHelper.cs`.
- Tables are created with `EnsureCreated()` (no migrations).
- If Windows Smart App Control blocks the build, that is a Windows setting; try another machine or turn it off.
