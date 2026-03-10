const body = document.body;
const introScreen = document.getElementById("intro-screen");
const introOpenButton = document.getElementById("intro-open-button");
const timerRoot = document.querySelector(".timer");
const backgroundAudio = document.getElementById("background-audio");
const countdownFields = {
  days: document.getElementById("days"),
  hours: document.getElementById("hours"),
  minutes: document.getElementById("minutes"),
  seconds: document.getElementById("seconds"),
};

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const prefersLightEffects = window.matchMedia("(max-width: 900px), (hover: none), (pointer: coarse)");
const shouldReduceEffects = prefersReducedMotion.matches || prefersLightEffects.matches;
const countdownTarget = timerRoot ? new Date(timerRoot.dataset.target).getTime() : 0;
let invitationExperienceStarted = false;

function setCountdownValue(key, value) {
  const field = countdownFields[key];
  if (field && field.textContent !== value) {
    field.textContent = value;
  }
}

function updateCountdown() {
  if (!timerRoot || !countdownTarget) {
    return;
  }

  const now = Date.now();
  const diff = Math.max(countdownTarget - now, 0);

  setCountdownValue("days", String(Math.floor(diff / (1000 * 60 * 60 * 24))).padStart(2, "0"));
  setCountdownValue("hours", String(Math.floor(diff / (1000 * 60 * 60)) % 24).padStart(2, "0"));
  setCountdownValue("minutes", String(Math.floor(diff / (1000 * 60)) % 60).padStart(2, "0"));
  setCountdownValue("seconds", String(Math.floor(diff / 1000) % 60).padStart(2, "0"));
}

function spawnConfettiBatch(totalPieces) {
  const layer = document.querySelector(".confetti-layer");
  if (!layer || prefersReducedMotion.matches || totalPieces <= 0) {
    return;
  }

  const palette = ["#F7B6D2", "#C7A6FF", "#EBD8FF", "#FFF5FA", "#F2C6E6"];

  for (let index = 0; index < totalPieces; index += 1) {
    const piece = document.createElement("span");
    const size = `${Math.random() * 0.25 + 0.4}rem`;
    const drift = `${(Math.random() - 0.5) * 120}px`;
    const duration = `${Math.random() * 1.8 + 4.2}s`;
    const delay = `${Math.random() * 0.5}s`;

    piece.className = "confetti-piece";
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.width = size;
    piece.style.height = `${parseFloat(size) * 1.35}rem`;
    piece.style.background = palette[index % palette.length];
    piece.style.setProperty("--drift", drift);
    piece.style.animationDuration = duration;
    piece.style.animationDelay = delay;

    layer.appendChild(piece);
    piece.addEventListener("animationend", () => piece.remove(), { once: true });
  }
}

function startConfettiFall() {
  if (prefersReducedMotion.matches) {
    return;
  }

  if (shouldReduceEffects) {
    spawnConfettiBatch(6);
    return;
  }

  let burstsRemaining = 6;

  const runBurst = () => {
    if (document.hidden) {
      window.setTimeout(runBurst, 2500);
      return;
    }

    spawnConfettiBatch(burstsRemaining === 6 ? 14 : 5);
    burstsRemaining -= 1;

    if (burstsRemaining > 0) {
      window.setTimeout(runBurst, 3200);
    }
  };

  runBurst();
}

function enableBackgroundMusic() {
  if (!backgroundAudio) {
    return;
  }

  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const shouldDeferAudio = shouldReduceEffects || Boolean(connection && connection.saveData);

  backgroundAudio.volume = 0.28;
  backgroundAudio.preload = shouldDeferAudio ? "none" : "metadata";

  const tryPlay = async () => {
    try {
      await backgroundAudio.play();
      window.removeEventListener("pointerdown", tryPlay);
      window.removeEventListener("touchstart", tryPlay);
      window.removeEventListener("keydown", tryPlay);
    } catch (error) {
      // Browser autoplay policy may block playback until interaction.
    }
  };

  if (!shouldDeferAudio) {
    tryPlay();
  }

  window.addEventListener("pointerdown", tryPlay, { passive: true });
  window.addEventListener("touchstart", tryPlay, { passive: true });
  window.addEventListener("keydown", tryPlay);
}

function enhanceForm() {
  const form = document.querySelector(".rsvp-form");
  if (!form) {
    return;
  }

  const button = form.querySelector(".submit-button");
  const formNote = form.querySelector(".form-note");
  const defaultButtonText = button ? button.textContent : "";
  let isSubmitting = false;

  if (formNote) {
    formNote.textContent = "RSVP responses are now sent directly. Add your email so we can confirm later.";
    formNote.setAttribute("aria-live", "polite");
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    isSubmitting = true;

    if (button) {
      button.textContent = "Sending...";
    }

    if (formNote) {
      formNote.textContent = "Sending your RSVP...";
    }

    try {
      const response = await fetch(form.action, {
        method: form.method,
        body: new FormData(form),
        headers: {
          Accept: "application/json",
        },
      });

      if (!response.ok) {
        throw new Error("Form submission failed.");
      }

      form.reset();

      if (button) {
        button.textContent = defaultButtonText;
      }

      if (formNote) {
        formNote.textContent = "Your RSVP was sent successfully.";
      }
    } catch (error) {
      if (button) {
        button.textContent = defaultButtonText;
      }

      if (formNote) {
        formNote.textContent = "Something went wrong. Please try again.";
      }
    } finally {
      isSubmitting = false;
    }
  });
}

function startInvitationExperience() {
  if (invitationExperienceStarted) {
    return;
  }

  invitationExperienceStarted = true;
  startConfettiFall();
  enableBackgroundMusic();
}

function revealInvitationPage() {
  if (!body) {
    startInvitationExperience();
    return;
  }

  body.classList.remove("intro-active", "intro-opening");
  body.classList.add("intro-opened");

  window.setTimeout(() => {
    if (introScreen) {
      introScreen.hidden = true;
    }
  }, prefersReducedMotion.matches ? 40 : 760);

  startInvitationExperience();
}

function openIntroEnvelope() {
  if (!body || body.classList.contains("intro-opening") || body.classList.contains("intro-opened")) {
    return;
  }

  body.classList.add("intro-opening");

  if (introOpenButton) {
    introOpenButton.disabled = true;
  }

  window.setTimeout(revealInvitationPage, prefersReducedMotion.matches ? 40 : 980);
}

function setupIntro() {
  if (!body || !introScreen || !introOpenButton || !body.classList.contains("intro-active")) {
    if (body) {
      body.classList.remove("intro-active", "intro-opening");
      body.classList.add("intro-opened");
    }

    if (introScreen) {
      introScreen.hidden = true;
    }

    startInvitationExperience();
    return;
  }

  introOpenButton.addEventListener("click", openIntroEnvelope, { once: true });
}

updateCountdown();

if (timerRoot) {
  window.setInterval(() => {
    if (!document.hidden) {
      updateCountdown();
    }
  }, 1000);
}

enhanceForm();
setupIntro();
