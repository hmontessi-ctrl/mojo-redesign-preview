import { initAnimations } from "./animations.js";
import { initCalculator } from "./calculator.js";
import { initDemos } from "./demos.js";
import { initForms } from "./forms.js";
import { initIntake } from "./intake.js";
import { initOfficeComparison } from "./office-comparison.js";
// Preserve previously shared homepage bookmarks after moving the service tools.
if (
  location.pathname === "/" &&
  [
    "#plans",
    "#new-plans",
    "#calculator",
    "#setup",
    "#demo",
    "#how-it-works",
  ].includes(location.hash)
)
  location.replace(
    "/ai-receptionist" +
      (location.hash === "#plans" ? "#new-plans" : location.hash),
  );
initAnimations();
initCalculator();
initDemos();
initForms();
initIntake();
initOfficeComparison();
// Native links/details replace the framework router and preserve back/forward behavior.
document
  .querySelectorAll(".mobileMenuLinks a")
  .forEach((a) =>
    a.addEventListener("click", () => (a.closest("details").open = false)),
  );
document.addEventListener("click", (event) => {
  const link = event.target.closest("[data-mojo-event]");
  if (link)
    window.dispatchEvent(
      new CustomEvent("mojo:track", {
        detail: { name: link.dataset.mojoEvent, preview: true },
      }),
    );
});
