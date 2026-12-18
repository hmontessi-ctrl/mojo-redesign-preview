const agentId = "assistant-bdc4ed95-76f3-4134-ae46-9758f3abf865";
function loadWidget() {
  return new Promise((resolve, reject) => {
    if (customElements.get("telnyx-ai-agent")) return resolve();
    let script = document.getElementById("telnyx-ai-agent-widget");
    if (!script) {
      script = Object.assign(document.createElement("script"), {
        id: "telnyx-ai-agent-widget",
        src: "https://unpkg.com/@telnyx/ai-agent-widget@0.35.1",
        async: true,
      });
      document.head.append(script);
    }
    script.addEventListener(
      "error",
      () => reject(Error("The AI service could not load. Please try again.")),
      { once: true },
    );
    const timeout = setTimeout(
      () =>
        reject(
          Error("The AI service is taking too long to load. Please try again."),
        ),
      30000,
    );
    customElements.whenDefined("telnyx-ai-agent").then(() => {
      clearTimeout(timeout);
      resolve();
    });
  });
}
function widget(chat = false) {
  const el = document.createElement("telnyx-ai-agent");
  el.setAttribute("agent-id", agentId);
  el.setAttribute("environment", "production");
  if (chat) el.setAttribute("chat-mode", "true");
  else el.setAttribute("position", "relative");
  return el;
}
function notice(message) {
  const p = document.createElement("p");
  p.className = "demoFormError";
  p.setAttribute("role", "alert");
  p.textContent = message;
  return p;
}
export function initDemos() {
  const host = document.querySelector(
    '[aria-label="Try the Mojo Labs AI receptionist demo"]',
  );
  if (host) {
    const launch = host.innerHTML;
    let timer, warning;
    const finish = () => {
      clearTimeout(timer);
      clearTimeout(warning);
      host
        .querySelector("telnyx-ai-agent")
        ?.shadowRoot?.querySelector('button[title="End Call"]')
        ?.click();
      host.innerHTML =
        '<section class="demoThankYou"><p>Thank you for trying the demo.</p><a href="/signup">Click here to get started</a><button type="button" data-again>Try the demo again</button></section>';
    };
    const form = () => {
      host.innerHTML =
        '<form class="demoLeadForm"><h2>Try the AI receptionist</h2><p>This separate preview connects to the existing live AI assistant only when you start.</p><label>Name<input name="name" autocomplete="name" required></label><label>Phone number<input name="phone" autocomplete="tel" inputmode="tel" placeholder="(239) 746-0011" pattern="(?:\\+?1[ .-]?)?(?:\\([2-9][0-9]{2}\\)|[2-9][0-9]{2})[ .-]?[2-9][0-9]{2}[ .-]?[0-9]{4}" required></label><label>Email<input name="email" type="email" autocomplete="email" required></label><label class="demoConsent"><input name="consent" type="checkbox" required> I agree to start the live Mojo AI demo. My form details stay in this preview.</label><button type="submit" class="demoLeadSubmit">Start live demo</button><button type="button" class="demoLeadCancel">Cancel</button><p class="demoFormError" role="alert"></p></form>';
      host.querySelector(".demoLeadCancel").onclick = () =>
        (host.innerHTML = launch);
      if(document.documentElement.dataset.siteMode === 'production') {
        host.querySelector('h2+p').textContent='Start a live conversation with the Mojo Labs AI receptionist.';
        host.querySelector('.demoConsent').lastChild.textContent=' I agree to start the live Mojo AI demo and allow Mojo Labs to follow up about its service.';
      }
      let submissionId;
      host.querySelector('form').addEventListener('input',()=>{submissionId=undefined;});
      host.querySelector("[name=phone]").addEventListener("input", (event) => {
        const d = event.target.value
          .replace(/\D/g, "")
          .replace(/^1(?=\d{10}$)/, "")
          .slice(0, 10);
        event.target.value =
          d.length < 4
            ? d
            : d.length < 7
              ? `(${d.slice(0, 3)}) ${d.slice(3)}`
              : `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
      });
      host.querySelector("form").addEventListener("submit", async (event) => {
        event.preventDefault();
        const form = event.target,
          button = form.querySelector("[type=submit]"),
          error = form.querySelector("[role=alert]");
        button.disabled = true;
        button.textContent = "Connecting…";
        try {
          const data = Object.fromEntries(new FormData(form));
          const response = await fetch("/api/demo-lead", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...data,
              submissionId: submissionId ||= 'DEMO-'+crypto.randomUUID(),
              consent: data.consent === "on",
              demoType: "voice",
              sourcePage: location.href,
            }),
          });
          const result = await response.json();
          if (!response.ok) throw Error(result.error);
          await loadWidget();
          const el = widget(),
            container = document.createElement("div");
          container.append(el);
          host.append(container);
          let ready;
          await new Promise((resolve, reject) => {
            let attempts = 0;
            ready = setInterval(() => {
              const launcher = [
                ...(el.shadowRoot?.querySelectorAll("button") || []),
              ].find((b) =>
                /talk to our ai receptionist/i.test(b.textContent || ""),
              );
              if (launcher) {
                clearInterval(ready);
                launcher.click();
                resolve();
              } else if (++attempts > 150) {
                clearInterval(ready);
                container.remove();
                reject(
                  Error("The voice controls did not load. Please try again."),
                );
              }
            }, 100);
          });
          form.remove();
          const stop = document.createElement("button");
          stop.type = "button";
          stop.textContent = "End demo";
          stop.onclick = finish;
          host.append(stop);
          warning = setTimeout(
            () =>
              host.append(notice("This demo will end in about 30 seconds.")),
            150000,
          );
          timer = setTimeout(finish, 180000);
          el.addEventListener("click", (event) => {
            if (
              event
                .composedPath()
                .some(
                  (n) =>
                    n instanceof HTMLButtonElement && n.title === "End Call",
                )
            )
              setTimeout(finish, 250);
          });
        } catch (e) {
          error.textContent = e.message;
          button.disabled = false;
          button.textContent = "Start live demo";
        }
      });
    };
    host.addEventListener("click", (event) => {
      if (event.target.closest(".telnyxDemoLaunch,[data-again]")) form();
    });
  }
  const chat = document.querySelector(".chatWidget");
  if (chat) {
    let timers = [];
    const finish = () => {
      timers.forEach(clearTimeout);
      chat.innerHTML =
        '<section class="demoThankYou"><p>Your five-minute chat demo is complete.</p><a href="/signup">Click here to get started</a></section>';
    };
    chat.addEventListener("click", async (event) => {
      if (event.target.closest("[data-chat-cancel]")) {
        chat.innerHTML = '<button type="button">Chat with Mojo Labs</button>';
        return;
      }
      if (event.target.closest("[data-chat-stop]")) return finish();
      if (event.target.closest("[data-chat-connect]")) {
        let starts = [];
        try {
          starts = JSON.parse(
            localStorage.getItem("mojo-simple-chat-starts") || "[]",
          ).filter((n) => n > Date.now() - 86400000);
        } catch {}
        if (starts.length >= 5) {
          chat.replaceChildren(
            notice(
              "This device has used five chat demos in 24 hours. Please try tomorrow.",
            ),
          );
          return;
        }
        const button = event.target.closest("button");
        button.disabled = true;
        try {
          await loadWidget();
          chat.replaceChildren();
          const el = widget(true);
          chat.append(el);
          if(document.documentElement.dataset.siteMode === 'production') {
            fetch('/api/demo-notification',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({demoType:'text',submissionId:'CHAT-'+crypto.randomUUID(),sourcePage:location.href})}).catch(()=>{});
          }
          chat.insertAdjacentHTML(
            "beforeend",
            '<button type="button" data-chat-stop>End chat demo</button>',
          );
          localStorage.setItem(
            "mojo-simple-chat-starts",
            JSON.stringify([...starts, Date.now()]),
          );
          timers = [
            setTimeout(
              () => chat.append(notice("This demo ends in about 30 seconds.")),
              270000,
            ),
            setTimeout(finish, 300000),
          ];
          let attempts = 0;
          el.addEventListener("agent.disconnected", () => {
            const reconnect = () => {
              if (
                document.visibilityState === "visible" &&
                attempts++ < 4 &&
                chat.contains(el)
              )
                el.replaceWith(widget(true));
            };
            window.addEventListener("focus", reconnect, { once: true });
          });
        } catch (error) {
          chat.append(notice(error.message));
          button.disabled = false;
        }
        return;
      }
      if (
        event.target.closest("button") &&
        !chat.querySelector("telnyx-ai-agent")
      )
        chat.innerHTML =
          `<section class="demoThankYou"><p>${document.documentElement.dataset.siteMode === 'production' ? 'Connect to the Mojo Labs AI assistant?' : 'Connect this preview to the existing live Mojo AI assistant?'}</p><button type="button" data-chat-connect>Connect to live chat</button><button type="button" data-chat-cancel>Cancel</button></section>`;
    });
  }
}
