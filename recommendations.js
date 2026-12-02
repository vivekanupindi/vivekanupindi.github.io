(() => {
  "use strict";

  const init = () => {
    const form = document.getElementById("recommendation-form");
    const status = document.getElementById("recommendation-form-status");
    const note = document.getElementById("recommendation-note");
    const noteCount = document.getElementById("recommendation-note-count");

    if (!form || !status) return;

    const recipient = "vivekanupindi@gmail.com";
    const subject = "Recommendation_FunBLOG";

    const setStatus = (message, kind) => {
      status.textContent = message;
      status.dataset.state = kind || "info";
    };

    const updateNoteCount = () => {
      if (note && noteCount) {
        noteCount.textContent = note.value.length + " / 500";
      }
    };

    if (note) note.addEventListener("input", updateNoteCount);
    updateNoteCount();

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      setStatus("", "info");

      const honeypot = form.elements.namedItem("website");
      if (honeypot && honeypot.value.trim()) {
        setStatus("Unable to prepare this recommendation. Please try again.", "error");
        return;
      }

      if (!form.reportValidity()) return;

      const kind = form.elements.namedItem("recommendation_type").value;
      const title = form.elements.namedItem("title").value.trim();
      const creator = form.elements.namedItem("creator").value.trim();
      const submittedBy = form.elements.namedItem("submitted_by").value.trim();
      const recommendationNote = form.elements.namedItem("note").value.trim();

      if (!["book", "movie"].includes(kind) ||
          !title || title.length > 120 ||
          !submittedBy || submittedBy.length > 60 ||
          creator.length > 120 ||
          recommendationNote.length > 500) {
        setStatus("Please check the fields and try again.", "error");
        return;
      }

      const body = [
        "A recommendation for the Fun Corner",
        "",
        "Type: " + (kind === "movie" ? "Movie" : "Book"),
        "Title: " + title,
        "Author / director: " + (creator || "Not provided"),
        "Recommended by: " + submittedBy,
        "",
        "Why I recommend it:",
        recommendationNote || "Not provided"
      ].join("\n");

      const mailto = "mailto:" + recipient +
        "?subject=" + encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(body);

      setStatus(
        "Your email app should open with a draft to " + recipient +
        " and the subject " + subject +
        ". Review the message and press Send to deliver it.",
        "email-ready"
      );

      // A mailto link opens the visitor's configured email application.
      // Delivery only happens after the visitor confirms Send in that app.
      window.location.href = mailto;
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
