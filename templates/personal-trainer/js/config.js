/*
 * YOUR SETTINGS: this is the main file to edit.
 * Everything here is sample (demo) content. Change it, save, refresh the page.
 * The wording of the page itself (headlines, about text, FAQ) lives in index.html.
 */
window.TEMPLATE_CONFIG = {

  // ---- Brand ------------------------------------------------------------
  brand: {
    name: "Fieldhouse Coaching",          // shown in the header, footer and tab title
    coach: "Jordan Example",              // the coach's name, used in the footer and enquiry text
    tagline: "Strength coaching for real life"
  },

  // ---- Money display ----------------------------------------------------
  locale: "en-US",                        // how numbers are written, e.g. "en-NZ", "en-GB", "de-DE"
  currency: "USD",                        // e.g. "NZD", "GBP", "EUR"

  // ---- Enquiry form -----------------------------------------------------
  // mode "off"      (default) nothing is sent anywhere. The form only shows a preview message.
  // mode "mailto"   opens the visitor's own email app with the enquiry filled in. Set "email".
  // mode "endpoint" sends the enquiry to a form service you control. Set "endpoint" to its
  //                 https:// address AND add that address to connect-src in the
  //                 Content-Security-Policy line at the top of index.html (see README, step 5).
  enquiry: {
    mode: "off",
    email: "",                            // used by "mailto", e.g. "you@yourdomain.com"
    endpoint: "",                         // used by "endpoint"
    successMessage: "Thanks! Your enquiry has been sent. I will reply within two working days."
  },

  // ---- Pricing planner (all prices are SAMPLES) -------------------------
  // type    "toggle" (on/off) or "quantity" (a number per week)
  // billing "week" (repeats weekly) or "once" (one-off)
  // price   cost of one unit, in whole currency units (e.g. 38 or 12.5)
  // includes (toggle only) ids of other items this one already covers for free
  // min/max (quantity only) allowed range
  planner: {
    items: [
      { id: "programme",  type: "toggle",   billing: "week", price: 38, name: "Online programme",
        note: "A written training plan, refreshed every four weeks, with video demos of every lift.",
        includes: ["checkins"] },
      { id: "checkins",   type: "toggle",   billing: "week", price: 12, name: "Weekly check-in",
        note: "A fifteen-minute review of your week by message, with one clear change for the next." },
      { id: "sessions",   type: "quantity", billing: "week", price: 65, name: "Personal sessions",
        note: "One-to-one, hands-on coaching at the studio. Per week.", min: 0, max: 4 },
      { id: "classes",    type: "quantity", billing: "week", price: 16, name: "Small-group classes",
        note: "Up to six people, coached on form. Per week.", min: 0, max: 3 },
      { id: "assessment", type: "toggle",   billing: "once", price: 90, name: "Starter assessment",
        note: "A ninety-minute movement and strength baseline, so we start from facts." },
      { id: "guide",      type: "toggle",   billing: "once", price: 40, name: "Eating-habits guide",
        note: "A short, practical guide to eating for energy. No meal plans, no banned foods." }
    ],
    // Commitment lengths. discountPercent is taken off the weekly total only.
    terms: [
      { weeks: 4,  discountPercent: 0,  label: "4 weeks" },
      { weeks: 12, discountPercent: 5,  label: "12 weeks" },
      { weeks: 24, discountPercent: 10, label: "24 weeks" }
    ],
    // What is ticked when the page first loads
    defaults: { selected: ["programme"], qty: {}, termIndex: 1 }
  }
};
