# Project rules
- Simple student-level ASP.NET Core code: plain C#, controllers talk to AppDbContext directly. No service layer, interfaces or patterns.
- Short comments that explain what and why, in plain English. Messages shown to users are in Arabic.
- One folder per page: `Features/<page>/` holds `<page>.html`, `<page>.css`, `<page>.js` and one C# file `<Page>Controller.cs` (the controller plus the DTO classes it receives). Links between pages use absolute paths, e.g. `/membership/membership.html`.
- Shared front-end files stay in `wwwroot` (vanilla JS): `wwwroot/shared/common.js`, `site.css` (header/footer), `pages.css`, and `wwwroot/images`. Shared C# stays in `Data/`, `Models/`, `Helpers/`.
- Two separate logins: merchants sign up / log in at `/account/account.html` (role Member, `/api/account/*`); staff log in at `/academy-login/academy-login.html` (role Staff, `/api/auth/login`). Each login refuses the other role.
- Logging in is optional for merchants: requests and course registrations work as a guest; when a merchant is logged in they are saved under the account (UserId) and shown on "my requests".
- Payment portal (`Features/payment/`) is an eFAWATEERcom SIMULATION: no card/bank data is asked for or stored. A bill is created when staff accept a request (fees in `Helpers/BillHelper.cs`) or a course registration (the course fees).
- Rules: duplicate Membership request blocked by commercial registration number; staff decision only on Pending requests, rejection needs a note; course seats are limited; a bill can be paid only once.
