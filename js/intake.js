const draftKey = "mojo-simple-intake-draft-v1";
const labels = [
  "Business Information",
  "Hours and Services",
  "Receptionist Preferences",
  "Call Handling",
  "Scheduling and Transfers",
  "Questions and Final Notes",
  "Review and Submit",
];
const rowKeys = {
  services: ["name", "detail", "price", "discuss"],
  transfers: ["name", "phone", "calls", "hours", "share"],
  faqs: ["question", "answer"],
};
export async function initIntake() {
  if (location.pathname !== "/intake") return;
  const shell = document.querySelector(".intakeShell"),
    form = shell.querySelector("form"),
    stepper = shell.querySelector(".stepper");
  try {
    const stages = await Promise.all(
      labels.map(async (_, i) => {
        const response = await fetch(`/intake-steps/step-${i}.html`);
        if (!response.ok) throw Error("The intake stage could not load.");
        return response.text();
      }),
    );
    form.innerHTML =
      stages
        .map(
          (html, i) =>
            `<fieldset data-step="${i}" ${i ? "hidden disabled" : ""}>${html}</fieldset>`,
        )
        .join("") +
      '<p class="notice" role="status"></p><div class="actions"><button type="button" class="secondary" data-previous>Previous</button><button type="button" data-next>Continue</button><button type="submit" data-submit>Submit setup information</button></div>';
    let step = 0,
      furthest = 0;
    const fields = [...form.querySelectorAll("fieldset[data-step]")],
      notice = form.querySelector(".notice");
    const read = () => {
      const data = {};
      for (const fieldset of form.querySelectorAll(".checks")) {
        const name = fieldset.querySelector("input")?.name;
        if (name)
          data[name] = [...fieldset.querySelectorAll("input:checked")].map(
            (input) => input.value,
          );
      }
      for (const el of form.querySelectorAll("[name]")) {
        if (el.closest(".checks")) continue;
        const match = el.name.match(
          /^(services|transfers|faqs)\.(\d+)\.(\w+)$/,
        );
        const value = el.type === "checkbox" ? el.checked : el.value;
        if (match) {
          const [, group, index, key] = match;
          if (!rowKeys[group].includes(key)) continue;
          data[group] ??= [];
          data[group][index] ??= {};
          data[group][index][key] = value;
        } else if (!["__proto__", "constructor", "prototype"].includes(el.name))
          data[el.name] = value;
      }
      return data;
    };
    const persist = () => {
      try {
        localStorage.setItem(
          draftKey,
          JSON.stringify({ data: read(), step, furthest }),
        );
      } catch {
        notice.textContent =
          "Your browser could not save this draft. Keep this window open.";
      }
    };
    const renameRows = (group) =>
      form
        .querySelectorAll(`[data-repeat="${group}"]`)
        .forEach((row, i) =>
          row
            .querySelectorAll("input,textarea,select")
            .forEach(
              (el, j) => (el.name = `${group}.${i}.${rowKeys[group][j]}`),
            ),
        );
    const applyData = (data) => {
      for (const [group, keys] of Object.entries(rowKeys)) {
        const rows = form.querySelectorAll(`[data-repeat="${group}"]`);
        const template = rows[0]?.cloneNode(true);
        if (!template || !Array.isArray(data[group])) continue;
        const add = form.querySelector(`[data-add="${group}"]`);
        rows.forEach((row) => row.remove());
        data[group].forEach((values, i) => {
          const row = template.cloneNode(true);
          row.querySelectorAll("input,textarea,select").forEach((el, j) => {
            el.name = `${group}.${i}.${keys[j]}`;
            if (el.type === "checkbox") el.checked = !!values[keys[j]];
            else el.value = values[keys[j]] ?? "";
          });
          add.before(row);
        });
      }
      for (const el of form.querySelectorAll("[name]")) {
        if (el.name.includes(".")) continue;
        const value = data[el.name];
        if (value === undefined) continue;
        if (el.closest(".checks"))
          el.checked = Array.isArray(value) && value.includes(el.value);
        else if (el.type === "checkbox") el.checked = !!value;
        else el.value = value;
      }
    };
    const showConditional = () => {
      const el = form.querySelector("[name=aiSchedules]"),
        container = fields[4].querySelector(".conditional");
      container.hidden = !el.value || el.value === "No";
      container
        .querySelectorAll("input,select,textarea")
        .forEach((input) => (input.disabled = container.hidden));
    };
    const summary = () => {
      const review = form.querySelector(".review");
      review.replaceChildren();
      for (const [key, value] of Object.entries(read())) {
        if (
          value === "" ||
          value === false ||
          (Array.isArray(value) && !value.length)
        )
          continue;
        const row = document.createElement("div"),
          title = document.createElement("strong"),
          body = document.createElement("span");
        title.textContent = key
          .replace(/([A-Z])/g, " $1")
          .replace(/^./, (s) => s.toUpperCase());
        body.textContent = Array.isArray(value)
          ? JSON.stringify(value)
          : String(value);
        row.append(title, body);
        review.append(row);
      }
    };
    const show = (next, scroll = true) => {
      step = Math.max(0, Math.min(6, next));
      furthest = Math.max(furthest, step);
      fields.forEach((fieldset, i) => {
        fieldset.hidden = i !== step;
        fieldset.disabled = i !== step;
      });
      stepper.querySelectorAll("li").forEach((li, i) => {
        li.className = i === step ? "active" : i < step ? "done" : "";
        li.querySelector("button").disabled = i > furthest;
      });
      const progress = shell.querySelector(".progress");
      progress.setAttribute("aria-label", `Step ${step + 1} of 7`);
      progress.firstElementChild.style.width = `${((step + 1) / 7) * 100}%`;
      form.querySelector("[data-previous]").hidden = step === 0;
      form.querySelector("[data-next]").hidden = step === 6;
      form.querySelector("[data-submit]").hidden = step !== 6;
      notice.textContent = "";
      if (step === 4) showConditional();
      if (step === 6) summary();
      persist();
      if (scroll) window.scrollTo({ top: 0, behavior: "smooth" });
    };
    const valid = () => {
      const invalid = [
        ...fields[step].querySelectorAll("input,select,textarea"),
      ].find((el) => !el.disabled && !el.checkValidity());
      if (invalid) {
        invalid.reportValidity();
        return false;
      }
      return true;
    };
    const today = new Date().toISOString().slice(0, 10);
    form.querySelector("[name=signatureDate]").value = today;
    try {
      const saved = JSON.parse(localStorage.getItem(draftKey) || "null");
      if (saved) {
        applyData(saved.data);
        step = Number(saved.step) || 0;
        furthest = Number(saved.furthest) || step;
      }
    } catch {}
    form.addEventListener("input", () => {
      showConditional();
      persist();
    });
    form.addEventListener("change", persist);
    stepper.querySelectorAll("button").forEach((button, i) =>
      button.addEventListener("click", () => {
        if (i <= furthest) show(i);
      }),
    );
    form.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (!button) return;
      if (button.hasAttribute("data-next") && valid()) show(step + 1);
      if (button.hasAttribute("data-previous")) show(step - 1);
      if (button.classList.contains("print")) {
        summary();
        window.print();
      }
      if (button.dataset.add) {
        const group = button.dataset.add;
        let row = form.querySelector(`[data-repeat="${group}"]`);
        if (!row) {
          const original = new DOMParser().parseFromString(
            stages[{ services: 1, transfers: 4, faqs: 5 }[group]],
            "text/html",
          );
          row = original.querySelector(`[data-repeat="${group}"]`);
        }
        row = row.cloneNode(true);
        row.querySelectorAll("input,textarea,select").forEach((el) => {
          if (el.type === "checkbox") el.checked = false;
          else el.value = "";
        });
        button.before(row);
        renameRows(group);
        persist();
      }
      if (button.classList.contains("remove")) {
        const row = button.closest("[data-repeat]"),
          group = row.dataset.repeat;
        row.remove();
        renameRows(group);
        persist();
      }
    });
    shell.querySelector(".startOver").onclick = () => {
      if (
        confirm(
          "Start over? This removes only this separate preview’s saved answers.",
        )
      ) {
        localStorage.removeItem(draftKey);
        location.reload();
      }
    };
    let submissionId;
    form.addEventListener('input',()=>{submissionId=undefined;});
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!valid()) return;
      const button = form.querySelector("[data-submit]");
      button.disabled = true;
      notice.textContent = "Sending your setup form…";
      try {
        const data = read(),
          response = await fetch("/api/intake", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              data,
              submissionId: submissionId ||= 'INTAKE-'+crypto.randomUUID(),
              sourcePage: location.href,
            }),
          });
        const result = await response.json();
        if (!response.ok) throw Error(result.error || "Please try again.");
        localStorage.removeItem(draftKey);
        shell.replaceChildren();
        shell.insertAdjacentHTML(
          "afterbegin",
          '<div class="intakeLogo">MOJO <span>LABS</span><small>AI Receptionist Setup</small></div><h1>Thank You</h1><p>This test intake was saved for this preview only. Nothing was sent to the original website or to email.</p><dl><dt>Preview submission ID</dt><dd></dd></dl><div class="actions"><button type="button">Print or Save Copy</button><a href="/" class="buttonLink">Return to preview</a></div>',
        );
        shell.querySelector("dd").textContent = result.id;
        if(!result.preview) {
          shell.querySelector('h1+p').textContent='Your setup form has been received. Our team will follow up shortly.';
          shell.querySelector('dt').textContent='Submission ID';
          shell.querySelector('a').textContent='Return home';
        }
        shell.querySelector("button").onclick = () => window.print();
      } catch (error) {
        notice.textContent = error.message;
        button.disabled = false;
        persist();
      }
    });
    show(step, false);
  } catch (error) {
    const notice = document.createElement("p");
    notice.setAttribute("role", "alert");
    notice.textContent = error.message;
    shell.prepend(notice);
  }
}
