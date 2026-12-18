export function calculate(calls, value, bookingRate) {
  return (
    (Math.max(0, Number(calls) || 0) *
      Math.max(0, Number(value) || 0) *
      Math.min(100, Math.max(0, Number(bookingRate) || 0))) /
    100
  );
}
export function initCalculator() {
  const calculator = document.querySelector(".revenueCalculator");
  if (!calculator) return;
  const inputs = [...calculator.querySelectorAll(".revenueInputs input")],
    result = calculator.querySelector(".revenueResult");
  const money = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
  const update = () => {
    const monthly = calculate(...inputs.map((i) => i.value));
    result.querySelector("strong").textContent = money.format(monthly);
    result.querySelector("span").textContent =
      money.format(monthly * 12) + " per year";
  };
  inputs.forEach((input) => input.addEventListener("input", update));
  update();
  calculator
    .querySelector(".revenueLeadButton")
    .addEventListener("click", (event) => {
      event.target.hidden = true;
      result.insertAdjacentHTML(
        "beforeend",
        '<form class="revenueLeadForm"><label>Name<input name="name" autocomplete="name" required></label><label>Email<input name="email" type="email" autocomplete="email" required></label><label class="revenueConsent"><input name="consent" type="checkbox" required> I agree that Mojo Labs may email me about this estimate and its AI receptionist service.</label><button type="submit">Send my estimate</button><p class="revenueLeadNotice" role="status"></p></form>',
      );
      const form = result.querySelector("form");
      let submissionId;
      form.addEventListener('input',()=>{submissionId=undefined;});
      inputs.forEach(input=>input.addEventListener('input',()=>{submissionId=undefined;}));
      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        const button = form.querySelector("button"),
          notice = form.querySelector("[role=status]");
        button.disabled = true;
        try {
          const values = Object.fromEntries(new FormData(form));
          const response = await fetch("/api/revenue-estimate.php", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...values,
              submissionId: submissionId ||= 'ESTIMATE-'+crypto.randomUUID(),
              consent: values.consent === "on",
              calls: Number(inputs[0].value),
              value: Number(inputs[1].value),
              bookingRate: Number(inputs[2].value),
              monthly: calculate(...inputs.map((i) => i.value)),
              sourcePage: location.href,
            }),
          });
          const data = await response.json();
          if (!response.ok) throw Error(data.error);
          notice.textContent =
            data.preview ? "Preview estimate saved for this preview only. No email was sent." : 'Your estimate request has been sent to Mojo Labs. Our team will follow up with you.';
        } catch (error) {
          notice.textContent = error.message;
        } finally {
          button.disabled = false;
        }
      });
    });
}
