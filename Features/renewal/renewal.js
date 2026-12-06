// Renewal page (renewal.html): sends a membership renewal request to RenewalController.cs.
// No login is needed. On success it shows the request number and a link to track it.

document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("request-form");
    const message = document.getElementById("message");

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        hideMessage(message);

        try {
            const result = await api("/api/requests/renewal", "POST", {
                establishmentName: form.elements.establishmentName.value,
                commercialRegistrationNumber: form.elements.commercialRegistrationNumber.value,
                ownerName: form.elements.ownerName.value,
                phone: form.elements.phone.value,
                details: form.elements.details.value
            });

            form.reset();
            showMessage(
                message,
                "تم إرسال طلبك بنجاح. رقم الطلب: <strong>" + esc(result.requestNumber) + "</strong> " +
                '— <a href="/membership-track/membership-track.html?number=' + encodeURIComponent(result.requestNumber) + '">متابعة الطلب</a>',
                "success",
                true);
        } catch (error) {
            showMessage(message, error.message, "error");
        }
    });
});
