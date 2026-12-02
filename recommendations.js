(() => {
  "use strict";

  const init = () => {
    const form = document.getElementById("recommendation-form");
    const list = document.getElementById("recommendation-list");
    const count = document.getElementById("recommendation-count");
    const status = document.getElementById("recommendation-form-status");
    const note = document.getElementById("recommendation-note");
    const noteCount = document.getElementById("recommendation-note-count");
    const submitButton = document.getElementById("recommendation-submit");

    if (!form || !list || !status || !submitButton) return;

    const config = window.RECOMMENDATION_CONFIG || {};
    const projectUrl = String(config.projectUrl || "").trim().replace(/\/+$/, "");
    const publishableKey = String(config.publishableKey || "").trim();
    const validProjectUrl = /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(projectUrl);
    const validPublicKey = /^(sb_publishable_[A-Za-z0-9_-]+|eyJ[A-Za-z0-9._-]+)$/.test(publishableKey);
    const ready = validProjectUrl && validPublicKey;
    const endpoint = ready ? projectUrl + "/rest/v1/recommendations" : "";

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

    const disableForm = () => {
      form.querySelectorAll("input, select, textarea, button").forEach((control) => {
        if (control.name !== "website") control.disabled = true;
      });
      setStatus(
        "The recommendation wall is not connected yet. The site owner needs to add the Supabase Project URL and Publishable key to recommendations-config.js and run the setup SQL.",
        "setup"
      );
    };

    const createElement = (tag, className, text) => {
      const element = document.createElement(tag);
      if (className) element.className = className;
      if (text !== undefined && text !== null) element.textContent = String(text);
      return element;
    };

    const renderRecommendations = (rows) => {
      list.replaceChildren();
      if (count) count.textContent = String(rows.length).padStart(2, "0");

      if (!rows.length) {
        list.appendChild(createElement(
          "p",
          "recommendation-list-state",
          "The shelf is waiting for its first approved recommendation."
        ));
        return;
      }

      rows.forEach((item, index) => {
        const card = createElement("article", "recommendation-item");
        const top = createElement("div", "recommendation-item-top");
        const type = createElement("span", "recommendation-kind", item.kind === "movie" ? "FILM" : "BOOK");
        const number = createElement("span", "recommendation-item-number", String(index + 1).padStart(2, "0"));
        top.append(type, number);

        const title = createElement("h5", "recommendation-item-title", item.title);
        card.append(top, title);

        if (item.creator) {
          card.appendChild(createElement("p", "recommendation-item-creator", item.kind === "movie" ? "Directed by " + item.creator : "By " + item.creator));
        }

        if (item.note) {
          card.appendChild(createElement("p", "recommendation-item-note", "“" + item.note + "”"));
        }

        const footer = createElement("div", "recommendation-item-footer");
        footer.appendChild(createElement("span", "", "Recommended by " + item.submitted_by));
        if (item.created_at) {
          const date = new Date(item.created_at);
          if (!Number.isNaN(date.getTime())) {
            footer.appendChild(createElement("time", "", date.toLocaleDateString(undefined, {
              year: "numeric", month: "short", day: "numeric"
            })));
          }
        }
        card.appendChild(footer);
        list.appendChild(card);
      });
    };

    const requestHeaders = {
      apikey: publishableKey,
      Accept: "application/json"
    };

    const loadRecommendations = async () => {
      list.setAttribute("aria-busy", "true");
      if (!ready) {
        list.replaceChildren(createElement(
          "p",
          "recommendation-list-state",
          "The community shelf will appear here once its database is connected."
        ));
        if (count) count.textContent = "—";
        list.setAttribute("aria-busy", "false");
        disableForm();
        return;
      }

      try {
        const response = await fetch(
          endpoint + "?select=id,kind,title,creator,submitted_by,note,created_at&status=eq.approved&order=created_at.desc&limit=50",
          { method: "GET", headers: requestHeaders, cache: "no-store" }
        );
        if (!response.ok) {
          throw new Error("The recommendation shelf could not be loaded (HTTP " + response.status + ").");
        }
        const rows = await response.json();
        renderRecommendations(Array.isArray(rows) ? rows : []);
      } catch (error) {
        list.replaceChildren(createElement(
          "p",
          "recommendation-list-state recommendation-list-error",
          error && error.message ? error.message : "The recommendation shelf is temporarily unavailable."
        ));
        if (count) count.textContent = "—";
      } finally {
        list.setAttribute("aria-busy", "false");
      }
    };

    if (!ready) {
      loadRecommendations();
      return;
    }

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      setStatus("", "info");

      const honeypot = form.elements.namedItem("website");
      if (honeypot && honeypot.value.trim()) {
        form.reset();
        updateNoteCount();
        setStatus("Thanks — your recommendation has been received.", "success");
        return;
      }

      if (!form.reportValidity()) return;

      const payload = {
        kind: form.elements.namedItem("recommendation_type").value,
        title: form.elements.namedItem("title").value.trim(),
        creator: form.elements.namedItem("creator").value.trim() || null,
        submitted_by: form.elements.namedItem("submitted_by").value.trim(),
        note: form.elements.namedItem("note").value.trim() || null
        // The database applies status = 'pending' by default. The public
        // role is deliberately not granted permission to set status.
      };

      if (!["book", "movie"].includes(payload.kind) ||
          !payload.title || payload.title.length > 120 ||
          !payload.submitted_by || payload.submitted_by.length > 60 ||
          (payload.creator && payload.creator.length > 120) ||
          (payload.note && payload.note.length > 500)) {
        setStatus("Please check the fields and try again.", "error");
        return;
      }

      submitButton.disabled = true;
      submitButton.classList.add("is-loading");
      submitButton.dataset.originalLabel = submitButton.textContent;
      submitButton.textContent = "Sending…";

      try {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: {
            ...requestHeaders,
            "Content-Type": "application/json",
            Prefer: "return=minimal"
          },
          body: JSON.stringify(payload)
        });

        if (!response.ok) {
          let detail = "";
          try {
            const errorBody = await response.json();
            detail = errorBody.message || errorBody.details || "";
          } catch {
            // Keep a useful status message even when the API sends no JSON.
          }
          throw new Error(detail || "Your recommendation could not be sent (HTTP " + response.status + ").");
        }

        form.reset();
        updateNoteCount();
        setStatus("Thank you! Your recommendation is in the review queue. It will appear on the community shelf after approval.", "success");
      } catch (error) {
        setStatus(error && error.message ? error.message : "Something went wrong. Please try again.", "error");
      } finally {
        submitButton.disabled = false;
        submitButton.classList.remove("is-loading");
        submitButton.innerHTML = 'Send recommendation <span aria-hidden="true">↗</span>';
      }
    });

    loadRecommendations();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
