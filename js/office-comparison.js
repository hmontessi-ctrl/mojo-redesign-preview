export function initOfficeComparison() {
  const story = document.querySelector(".redesign-hero-story");
  if (!story) return;

  const hero = story.querySelector(".redesign-hero");
  const artStage = story.querySelector(".redesign-hero-art-stage");
  const art = story.querySelector(".redesign-hero-art");
  const header = document.querySelector(".modernNavigation");
  const comparison = story.querySelector(".hero-comparison");
  const before = comparison.querySelector('[data-office-view="before"]');
  const after = comparison.querySelector('[data-office-view="after"]');
  const images = [...story.querySelectorAll(".redesign-hero-photo img")];
  const mobile = matchMedia("(max-width: 760px)");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let frames = [];
  let scrollStage;
  let scrollDistance;
  let pinTop;
  let selected;
  let updatePending = false;

  const clamp = (value) => Math.min(1, Math.max(0, value));

  function update() {
    updatePending = false;
    const scrolled = scrollStage ? clamp((pinTop - scrollStage.getBoundingClientRect().top) / scrollDistance) : 0;
    const progress = selected ?? (reducedMotion.matches ? 1 : scrolled);
    const position = progress * (frames.length - 1);

    // Keep the previous image opaque underneath the next image as it fades in.
    frames.slice(1).forEach((image, index) => {
      image.style.opacity = String(clamp(position - index));
    });
    story.style.setProperty("--office-progress", String(progress));
    before.setAttribute("aria-pressed", String(progress === 0));
    after.setAttribute("aria-pressed", String(progress === 1));
  }

  function measure() {
    const canScrub = frames.length > 1 && !reducedMotion.matches;
    story.classList.toggle("office-scroll-ready", canScrub);
    scrollStage = undefined;

    if (canScrub) {
      const pinned = mobile.matches ? art : hero;
      scrollStage = mobile.matches ? artStage : story;
      pinTop = mobile.matches ? 0 : (header?.offsetHeight ?? 0);
      story.style.setProperty("--office-pin-top", `${pinTop}px`);

      const viewportHeight = document.documentElement.clientHeight;
      scrollDistance = Math.round(Math.min(960, Math.max(620, viewportHeight * 0.95)));
      const endHold = Math.round(Math.max(100, viewportHeight * 0.13));
      story.style.setProperty("--office-panel-height", `${pinned.offsetHeight}px`);
      story.style.setProperty("--office-scroll-span", `${scrollDistance + endHold}px`);
    }

    update();
  }

  function scheduleUpdate() {
    if (!scrollStage || updatePending) return;
    updatePending = true;
    requestAnimationFrame(update);
  }

  function onScroll() {
    if (!scrollStage) return;
    selected = undefined;
    scheduleUpdate();
  }

  before.addEventListener("click", () => { selected = 0; update(); });
  after.addEventListener("click", () => { selected = 1; update(); });
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", measure);
  reducedMotion.addEventListener("change", measure);
  if (header) new ResizeObserver(measure).observe(header);

  Promise.all(images.map((image) => image.decode().then(() => image, () => null))).then((decoded) => {
    if (!decoded[0] || !decoded.at(-1)) return;
    frames = decoded.filter(Boolean);
    comparison.hidden = false;
    measure();
  });
}
