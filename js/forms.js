export function initForms() {
  const bf=document.querySelector('#bottleneck-form');
  if(bf){let sid;bf.addEventListener('input',()=>sid=undefined);bf.addEventListener('submit',async e=>{e.preventDefault();
    const btn=bf.querySelector('[type=submit]'),note=bf.querySelector('[role=status]');
    if(!bf.reportValidity())return; btn.disabled=true; note.textContent='Sending...';
    try{const data=Object.fromEntries(new FormData(bf));
      const res=await fetch('/api/bottleneck',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({submissionId:(sid||='MOJO-'+crypto.randomUUID()),sourcePage:location.href,data})});
      const result=await res.json(); if(!res.ok||!result.ok) throw Error(result.error||'Please try again, or call (239) 746-0011.');
      bf.innerHTML=result.preview?'<h3>Preview only.</h3><p>Saved in this preview. No email was sent.</p>':'<h3>Got it.</h3><p>We will look at your bottleneck and get back to you personally. Hugo, Mojo Labs</p>';
    }catch(err){note.textContent=err.message;btn.disabled=false;}});}

  if (!["/signup", "/quick-start", "/website-demo"].includes(location.pathname))
    return;
  const websiteDemo = location.pathname === "/website-demo";
  const form = document.querySelector("form");
  if (!form) return;
  let submissionId;
  form.addEventListener("input", () => {
    submissionId = undefined;
  });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = form.querySelector("[type=submit]");
    button.disabled = true;
    let notice = form.querySelector("[role=status]");
    if (!notice) {
      notice = document.createElement("p");
      notice.className = "signupNotice";
      notice.setAttribute("role", "status");
      form.append(notice);
    }
    notice.textContent = "Sending your details…";
    try {
      const data = Object.fromEntries(new FormData(form)),
        response = await fetch(
          websiteDemo ? "/api/website-demo" : "/api/intake.php",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              submissionId: (submissionId ||= "MOJO-" + crypto.randomUUID()),
              sourcePage: location.href,
              data,
            }),
          },
        );
      const result = await response.json();
      if (!response.ok) throw Error(result.error || "Please try again.");
      const card = document.querySelector(".signupCard");
      card.classList.add("signupThankYou");
      card.replaceChildren();
      card.insertAdjacentHTML(
        "afterbegin",
        result.preview
          ? '<a href="/" class="signupBrand">MOJO <span>LABS</span></a><h1>Thank you.</h1><p>This preview submission was saved for this preview only. No email, text, payment, or production record was created.</p><a href="/" class="signupSubmit">Back to preview</a>'
          : websiteDemo
            ? '<a href="/" class="signupBrand">MOJO <span>LABS</span></a><h1>Your demo request is in.</h1><p>Our team will contact you to prepare a custom website based on your business. Your free seven-day preview begins when it is ready to view.</p><p><strong>No charge. No obligation. No automatic subscription.</strong></p><a href="/websites" class="signupSubmit">Back to websites</a>'
            : '<a href="/" class="signupBrand">MOJO <span>LABS</span></a><h1>Thank you.</h1><p>Your details have been received. The Mojo Labs team will follow up shortly.</p><a href="/" class="signupSubmit">Return home</a>',
      );
    } catch (error) {
      notice.textContent = error.message;
      button.disabled = false;
    }
  });
}
