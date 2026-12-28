/* Client feedback form. Posts to the same Cloudflare Worker as the Sakwa Wangara
   enquiry form, which emails PriorityFixa. That email is titled "New Training
   Enquiry", so the programme field is used to mark it as a testimonial. */
(function () {
  const ENDPOINT = "https://sakwa-training-enquiries.priorityfixa.workers.dev";
  const form = document.getElementById("testimonial-form");
  const status = document.getElementById("testimonial-status");
  const done = document.getElementById("testimonial-done");
  if (!form) return;

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    const data = new FormData(form);
    const get = (key) => (data.get(key) || "").trim();

    if (!get("name") || !get("words")) {
      status.textContent = "Please add your name and a few words before sending.";
      return;
    }

    const message = [
      "THEIR WORDS:\n" + get("words"),
      "WOULD TELL OTHERS:\n" + (get("advice") || "Not answered"),
      "RATING: " + (get("rating") ? get("rating") + " out of 5" : "Not answered"),
      "CAN WE PUBLISH IT: " + get("publish")
    ].join("\n\n");

    button.disabled = true;
    button.textContent = "Sending...";
    status.textContent = "";

    try {
      const response = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: get("name"),
          organisation: get("role") || "Not given",
          email: "hello@priorityfixa.com",
          phone: "",
          trainingProgramme: "Client testimonial for PriorityFixa",
          participants: "",
          preferredDate: "",
          message: message
        })
      });
      const result = await response.json();
      if (!response.ok || result.success !== true) throw new Error("Not accepted");
      form.hidden = true;
      done.hidden = false;
      done.focus();
    } catch (error) {
      status.textContent = "That did not send. Your answers are still here, so please try again, or email them to hello@priorityfixa.com.";
      button.disabled = false;
      button.textContent = "Send";
    }
  });
})();
