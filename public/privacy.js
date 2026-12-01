"use strict";

fetch("/api/config")
  .then(async response => {
    const config = await response.json();
    if (!response.ok) throw new Error(config.error || "Could not load contact information.");
    const contact = document.getElementById("privacyContact");
    if (config.supportEmail) {
      const link = document.createElement("a");
      link.href = `mailto:${config.supportEmail}`;
      link.textContent = config.supportEmail;
      contact.replaceChildren(link);
    } else {
      contact.textContent = "Privacy contact information has not been configured yet. The site operator should set SUPPORT_EMAIL before public launch.";
    }
  })
  .catch(() => {
    document.getElementById("privacyContact").textContent =
      "Contact information is temporarily unavailable.";
  });
