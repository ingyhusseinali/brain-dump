// A small burst of colour when something gets ticked off. No library, no sound.
const COLORS = ["#ff4f8b", "#ffb020", "#22c55e", "#3b82f6", "#a855f7", "#14b8a6", "#f97316"];
const CHEERS = ["Nice! 🎉", "Done! ✨", "Yesss 💪", "One less thing 🌈", "Look at you go 🚀", "Brain: lighter 🧠", "تمام! 👏", "برافو 🌟"];

export function cheer(): string {
  return CHEERS[Math.floor(Math.random() * CHEERS.length)];
}

export function confetti(x = window.innerWidth / 2, y = window.innerHeight / 2) {
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const layer = document.createElement("div");
  layer.className = "confetti";
  layer.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 28; i++) {
    const p = document.createElement("i");
    const angle = Math.random() * Math.PI * 2;
    const dist = 60 + Math.random() * 110;
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    p.style.background = COLORS[i % COLORS.length];
    p.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
    p.style.setProperty("--dy", `${Math.sin(angle) * dist - 60}px`);
    p.style.setProperty("--r", `${Math.random() * 720 - 360}deg`);
    layer.appendChild(p);
  }
  document.body.appendChild(layer);
  setTimeout(() => layer.remove(), 1100);
}

/** Confetti from wherever the last tap was. */
let lastTap = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
if (typeof window !== "undefined") {
  window.addEventListener("pointerdown", (e) => (lastTap = { x: e.clientX, y: e.clientY }), { passive: true, capture: true });
}
export function confettiAtTap() {
  confetti(lastTap.x, lastTap.y);
}
