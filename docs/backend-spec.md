# Backend spec (short)
Tables: Users (Member = merchant, with MembershipNumber / MembershipExpiresAt once a member; ChamberStaff; AcademyStaff), Requests, RequestDocuments, Courses, CourseRegistrations, Articles, Bills, Feedbacks.
Requests and CourseRegistrations have a UserId: the logged-in merchant who sent them (demo rows may have none).
Bills: at most one per accepted request or accepted course registration (14-digit BillNumber, Amount typed by the merchant, Status Unpaid/Paid, DueDate, PaidAt, PaymentReference).

Endpoints, by page folder (`Features/<page>/<Page>Controller.cs`):
- home: GET /api/stats
- news: GET /api/articles?type=&q=&limit= (also used by the home page)
- article: GET /api/articles/{id}
- membership: POST /api/requests/membership (form with files, Member login, not already a member)
- membership-track: GET /api/requests/track/{number} (anyone with the number)
- renewal: POST /api/requests/renewal (form: MembershipNumber + one document; members only)
- certificate: POST /api/requests/certificate (form: OriginType Foreign/ArabLeague, DestinationCountry, GoodsDescription, 3 documents for the type; members only)
- academy: GET /api/courses; POST /api/courses/{id}/register (Member login)
- account (merchants): POST /api/account/register; POST /api/account/login (Member only); GET /api/account/my-requests; GET /api/auth/me; POST /api/auth/logout
- staff-login (chamber staff): POST /api/auth/staff-login (ChamberStaff only)
- academy-login (academy staff): POST /api/auth/academy-login (AcademyStaff only)
- membership-dashboard (ChamberStaff): GET /api/staff/requests?status=&type=; GET /api/staff/documents/{id}; POST /api/staff/requests/{id}/decision;
  GET /api/staff/feedback; POST /api/staff/feedback/{id}/done; DELETE /api/staff/feedback/{id}; POST /api/feedback (anyone);
  POST /api/staff/articles; PUT /api/staff/articles/{id}; DELETE /api/staff/articles/{id}
- academy-dashboard (AcademyStaff): GET /api/staff/registrations; POST /api/staff/registrations/{id}/decision
- academy-courses (AcademyStaff): POST /api/staff/courses; PUT /api/staff/courses/{id}; DELETE /api/staff/courses/{id}
- payment (eFAWATEERcom simulation): GET /api/payment/payables (Member); POST /api/payment/bills/issue {itemKind, itemId, amount}; GET /api/payment/bills/{billNumber}; POST /api/payment/bills/{billNumber}/pay

Rules:
- One membership request per commercial registration number (rejected requests do not count).
- Staff decide only on Pending requests / registrations; a rejected request needs a note.
- Accepting a membership request gives the merchant a 6-digit membership number (from 100001) valid one year; accepting a renewal adds one year.
- A bill can be issued only for the merchant's own accepted item and is paid only once.
- Course seats are limited; a rejected registration frees its seat; seats cannot go below the people registered; a course with registrations cannot be deleted.
