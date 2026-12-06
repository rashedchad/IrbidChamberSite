# Backend spec (short)
Tables: Users (Member = merchant, Staff = employee), Requests, RequestDocuments, Courses, CourseRegistrations, Articles.
Requests and CourseRegistrations have an optional UserId: set when a logged-in merchant sends them.
Bills: one per accepted request or accepted course registration (BillNumber, Amount, Status Unpaid/Paid, DueDate, PaidAt, PaymentReference).

Endpoints, by page folder (`Features/<page>/<Page>Controller.cs`):
- home: GET /api/stats
- news: GET /api/articles?type=&q=&limit= (also used by the home page)
- article: GET /api/articles/{id}
- membership: POST /api/requests/membership (form with files, no login)
- membership-track: GET /api/requests/track/{number}
- membership-dashboard (staff): GET /api/staff/requests?status=&type=; GET /api/staff/documents/{id}; POST /api/staff/requests/{id}/decision
- renewal: POST /api/requests/renewal (no login)
- certificate: POST /api/requests/certificate (no login)
- academy: GET /api/courses; POST /api/courses/{id}/register (no login)
- account (merchants): POST /api/account/register; POST /api/account/login (Member only); GET /api/account/my-requests (Member only)
- academy-login (staff): POST /api/auth/login (Staff only); POST /api/auth/logout and GET /api/auth/me (shared by everyone)
- academy-dashboard (staff): GET /api/staff/registrations; POST /api/staff/registrations/{id}/decision
- payment (eFAWATEERcom simulation): GET /api/payment/fees; POST /api/payment/bills/generate (request number → bill, accepted requests only); GET /api/payment/bills/{billNumber}; POST /api/payment/bills/{billNumber}/pay
- academy-courses (staff): POST /api/staff/courses; PUT /api/staff/courses/{id}; DELETE /api/staff/courses/{id}

Rules:
- One membership request per commercial registration number.
- Staff decide only on Pending requests / registrations; a rejected request needs a note.
- Accepting a request or a registration creates its bill; a bill is paid only once.
- Course seats are limited; a rejected registration frees its seat; seats cannot go below the people registered; a course with registrations cannot be deleted.
