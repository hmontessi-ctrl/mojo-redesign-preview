import {bindVideoCanvas} from './video-canvas.js';
export function initAnimations() {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  for (const video of document.querySelectorAll("video.silentVideoSource")) {
    const canvas = video.nextElementSibling;
    if (!(canvas instanceof HTMLCanvasElement)) continue;
    bindVideoCanvas(video,canvas,{reduced});
  }
  const retroPage = ["/fun", "/original"].includes(location.pathname.replace(/\/$/, ""));
  if (!reduced.matches && retroPage && document.querySelector(".hero")) {
    const cameo = () => {
      setTimeout(
        () => {
          const image = document.createElement("img");
          image.className =
            "retroSpyCameo " + (Math.random() < 0.5 ? "left" : "right");
          image.style.top = 15 + Math.round(Math.random() * 60) + "vh";
          image.src = "/austin-powers-peek-v2.png";
          image.alt = "";
          image.setAttribute("aria-hidden", "true");
          document.querySelector("main").append(image);
          setTimeout(() => {
            image.remove();
            cameo();
          }, 8500);
        },
        10000 + Math.round(Math.random() * 10000),
      );
    };
    cameo();
  }
  const music = document.querySelector(".musicControl");
  if (music) {
    const audio = music.querySelector("audio"),
      button = music.querySelector("button");
    button.addEventListener("click", async () => {
      if (audio.paused) {
        audio.volume = 0.5;
        try {
          await audio.play();
          button.textContent = "■ Stop theme";
          button.setAttribute("aria-pressed", "true");
        } catch {
          button.textContent = "Try playing again";
        }
      } else {
        audio.pause();
        button.textContent = "▶ Play theme";
        button.setAttribute("aria-pressed", "false");
      }
    });
  }
  if (location.pathname === "/original" && !reduced.matches) {
    const flight = () =>
      setTimeout(
        () => {
          const image = Object.assign(document.createElement("img"), {
            className: "flyingVibrator",
            src: "/flying-massager.png",
            alt: "",
          });
          image.setAttribute("aria-hidden", "true");
          document.querySelector("main").append(image);
          setTimeout(() => image.remove(), 12000);
          flight();
        },
        30000 + Math.random() * 15000,
      );
    flight();
  }
}
