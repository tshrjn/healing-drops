// Site configuration for Healing Drops (drsheetaljain.com)
// Buttondown username for the HomeoHeals newsletter. Empty means "coming soon".
window.HD_NEWSLETTER = "healingdrops";

// Consultation concierge channels
window.HD_WHATSAPP = "919205429871";
window.HD_CONTACT_EMAIL = "mail@drsheetaljain.com";
// Optional form backend URL (e.g. Formspree / Web3Forms / Worker) for silent website submissions.
// When empty, Contact opens a pre-addressed email draft with in-window copy & WhatsApp options.
window.HD_FORM_ENDPOINT = "";

// Implicit online video consultation fee schedule (selected silently by visitor IP country)
window.HD_ONLINE_FEES = {
  IN:   { amount: "\u20B91,000", plain: "Rs 1,000", duration: "60 min video consultation" },
  INTL: { amount: "$150",        plain: "$150",     duration: "60 min video consultation" }
};
