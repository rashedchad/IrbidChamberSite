# موقع غرفة تجارة إربد (مشروع تخرج)

Backend: ASP.NET Core (.NET 10) + SQL Server (the local default instance, `localhost`). The pages are served by the same program, so one command runs everything.

## How to run
1. Make sure the SQL Server service (MSSQLSERVER) is running, with TCP/IP enabled on port 1433. The same database can be opened in DBeaver: host `localhost`, port `1433`, Windows Authentication, "Trust Server Certificate" ticked.
2. Open a terminal inside this folder.
3. Run: `dotnet run -p:UseAppHost=false`
4. Open http://localhost:5223 (it opens the home page, /home/home.html)

The database `IrbidChamberDemoDb` is created and filled with fake data on the first run. To start from fresh data, drop that database and run again:
`sqlcmd -S localhost -E -C -Q "DROP DATABASE IrbidChamberDemoDb"`
(Drop it once after this restructure too: the appointments table and the member accounts were removed. `EnsureCreated()` does not change an existing database.)

## Demo accounts
- Merchant: member@chamber.test / Member@123 — log in at /account/account.html (the 3 demo requests are his)
- Staff: staff@chamber.test / Staff@123 — log in at /academy-login/academy-login.html
- The two logins are separate: a merchant account cannot use the staff login, and the other way around.
- Demo request numbers to try in tracking: R-{current year}-0001, 0002, 0003
- Demo bills to try on the payment portal (/payment/payment.html): {current year}000001 (membership, 100 JD) and {current year}000002 (Power BI course, 50 JD)

## Payment portal (eFAWATEERcom simulation)
- When the staff accept a request or a course registration, a bill is created (membership 100 JD, renewal 50 JD, certificate 10 JD — demo amounts in `Helpers/BillHelper.cs`; courses use their own fees).
- The merchant sees the bill number on the tracking page and on "حسابي", and pays it on /payment/payment.html. The staff see the payment status in both dashboards.
- On the portal the merchant can also generate the bill from the request number ("إصدار فاتورة"): it shows the bill number and the amount. Only accepted requests get a bill, and one request has only one bill. The portal also shows the fees table.
- This is a simulation: no card or bank details are asked for and no money is taken. A real eFAWATEERcom connection needs a biller contract with Madfooatcom; the "pay" endpoint would then be replaced by eFAWATEERcom's payment notification.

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
| `membership-dashboard` | staff: requests (membership, renewal, certificate) | `MembershipDashboardController` |
| `renewal` | membership renewal form | `RenewalController` |
| `certificate` | certificate request form | `CertificateController` |
| `academy` | courses + registration | `AcademyController` |
| `account` | merchant sign up / log in, and "my requests" | `AccountController` |
| `payment` | payment portal: bill inquiry and payment (eFAWATEERcom simulation) | `PaymentController` |
| `academy-login` | staff login (+ shared logout / "me") | `AcademyLoginController` |
| `academy-dashboard` | staff: course registrations | `AcademyDashboardController` |
| `academy-courses` | staff: add / edit / delete courses | `AcademyCoursesController` |

Shared code:
- `wwwroot/shared/` common.js (API calls, helpers, header/footer), site.css (header/footer), pages.css (forms, lists); `wwwroot/images/`
- `Models/` tables, `Data/` DbContext and seed data, `Helpers/` password hashing, login cookie and request numbers
- `App_Data/uploads/` files attached to membership requests (outside the served folders, so only staff can open them)
- `docs/backend-spec.md` the tables, rules and endpoints

## Notes
- Login uses a cookie (not JWT), because the site and the API are served together.
- Only .html, .css and .js are served from `Features/`; the .cs files are never sent to the browser.
- Passwords are hashed with PBKDF2 in `Helpers/PasswordHelper.cs`.
- Tables are created with `EnsureCreated()` (no migrations).
- If Windows Smart App Control blocks the build, that is a Windows setting; try another machine or turn it off.
