// A short burst of coloured shards from a point on screen.
export function confetti(x: number, y: number) {
  if (typeof document === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const colors = ["var(--primary)", "var(--violet)", "var(--ember)", "var(--foreground)"];
  for (let i = 0; i < 70; i++) {
    const el = document.createElement("span");
    const angle = Math.random() * Math.PI * 2;
    const speed = 120 + Math.random() * 380;
    const size = 5 + Math.random() * 7;
    el.style.cssText = `position:fixed;left:${x}px;top:${y}px;width:${size}px;height:${size * 0.5}px;background:${colors[i % colors.length] ?? "var(--primary)"};z-index:200;pointer-events:none;border-radius:1px;`;
    document.body.appendChild(el);
    const dx = Math.cos(angle) * speed;
    const dy = Math.sin(angle) * speed - 180;
    el.animate(
      [
        { transform: "translate(0,0) rotate(0deg)", opacity: 1 },
        {
          transform: `translate(${dx}px,${dy + 420}px) rotate(${Math.random() * 900 - 450}deg)`,
          opacity: 0,
        },
      ],
      { duration: 1100 + Math.random() * 700, easing: "cubic-bezier(.15,.7,.3,1)" },
    ).onfinish = () => el.remove();
  }
}
