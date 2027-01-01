"use strict";

if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("in");
        observer.unobserve(entry.target);
      }
    }
  });
  document.querySelectorAll(".reveal").forEach(element => observer.observe(element));
}

const form = document.getElementById("contactForm");
form.noValidate = true;
const submitButton = document.getElementById("submitBtn");
const labels = {
  de: ["Name", "E-Mail", "Unternehmen", "Betreff", "Website"],
  en: ["Name", "Email", "Company", "Subject", "Website"],
  fr: ["Nom", "Adresse e-mail", "Entreprise", "Objet", "Site web"]
}[document.documentElement.lang];

document.querySelectorAll("[data-contact-subject]").forEach(link => {
  link.addEventListener("click", () => {
    form.elements.subject.value = link.dataset.contactSubject;
  });
});

function validate() {
  let firstInvalid;
  for (const field of form.querySelectorAll("[required]")) {
    const valid = field.validity.valid && field.value.trim().length >= (field.minLength || 0);
    document.getElementById(field.id + "-error").textContent = valid ? "" : field.dataset.error;
    field.setAttribute("aria-invalid", String(!valid));
    if (!valid && !firstInvalid) firstInvalid = field;
  }
  firstInvalid?.focus();
  return !firstInvalid;
}

function composeEmail(data, subject) {
  const [name, email, company, topic, site] = labels;
  const lines = [
    name + ": " + data.firstName + " " + data.lastName,
    email + ": " + data.email
  ];
  if (data.company) lines.push(company + ": " + data.company);
  lines.push(topic + ": " + subject, "", data.message);
  location.href = "mailto:contact@wksolutions.app?subject=" +
    encodeURIComponent("[" + site + "] " + subject) +
    "&body=" + encodeURIComponent(lines.join("\n"));
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (!validate()) return;
  const data = {};
  for (const name of ["firstName", "lastName", "email", "company", "subject", "message"]) {
    data[name] = form.elements[name].value.trim();
  }
  // Keep the API's stable option values, but use the translated text in email.
  const subject = form.elements.subject.selectedOptions[0].textContent;
  const originalLabel = submitButton.textContent;
  submitButton.disabled = true;
  submitButton.textContent = submitButton.dataset.sending;
  try {
    const response = await fetch(form.action, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    if (!response.ok) throw new Error("HTTP " + response.status);
    document.getElementById("formSuccess").classList.add("show");
    form.hidden = true;
  } catch {
    composeEmail(data, subject);
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = originalLabel;
  }
});
