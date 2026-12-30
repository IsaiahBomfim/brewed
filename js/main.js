// The landing page's motion. The page is complete without this file: if a library doesn't
// load, or someone's device asks for less motion, everything just stays still.

const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const phone = matchMedia("(max-width: 640px)").matches;
const $ = (selector) => document.querySelector(selector);

let network, lenis;

// Safari runs this file before the CSS counts, when nothing has its size or color yet, so wait
// until everything has loaded. (The page is already readable: it's written in its finished state.)
if (document.readyState === "complete") start();
else addEventListener("load", start);

function start() {
  fillColumns();
  network = drawNetwork($(".graph"), calm);        // js/brain.js
  watchScroll();
  if (calm) return;
  driftHero();
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  document.documentElement.classList.add("moving");   // landing.css: hold scenes in place
  if (window.Lenis) smoothScroll();
  hero();
  intro();
  briefing();
  warmth();
  finder();
  outreach();
  brain();
  closing();
  smoothLinks();
  nudge();
  document.fonts.ready.then(() => ScrollTrigger.refresh());   // the font changes the title's width
}

// Lenis eases the mouse wheel. Phones already scroll smoothly, so it leaves touch alone.
function smoothScroll() {
  lenis = new Lenis();
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((seconds) => lenis.raf(seconds * 1000));
  gsap.ticker.lagSmoothing(0);
}

// The bar shows once the intro has reached it, and the Scroll label goes once someone scrolls.
function watchScroll() {
  const update = () => {
    $(".bar").classList.toggle("shown", $(".intro").getBoundingClientRect().top < 56);
    if (!calm) $(".scroll-hint").classList.toggle("gone", scrollY > 8);
  };
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  update();
}

// Links to a place on this page glide there. "See how it works" plays chapter 1 on the way and
// stops where its phone is ready to read (93% through). Without this the links still work: the
// browser just jumps to the start of the section.
function smoothLinks() {
  for (const link of document.querySelectorAll('a[href^="#"]')) {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      const target = $(link.hash);
      const scene = ScrollTrigger.getById(target.id);
      const top = scene ? scene.start + (scene.end - scene.start) * .93
        : target.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(target).scrollMarginTop);
      if (lenis) lenis.scrollTo(top, { duration: scene ? 4 : 1.6, easing: gsap.parseEase("power1.inOut") });
      else scrollTo({ top, behavior: "smooth" });
      target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });          // so Tab carries on from there
    });
  }
}

// Someone who hasn't done anything for 4 seconds sees the next section lift a little, once.
// It isn't a real scroll: only the intro moves. The first touch, click, key or scroll ends it
// for good.
function nudge() {
  if (scrollY > 0) return;
  const parts = [".intro", ".scroll-hint"];
  const lift = gsap.timeline({ paused: true, onComplete: stop })
    .to(parts, { y: -64, duration: .5, ease: "power2.out" })
    .to(parts, { y: 0, duration: .9, ease: "bounce.out" });
  const timer = setTimeout(() => (document.hidden ? stop() : lift.play()), 4000);
  const signs = ["scroll", "wheel", "touchstart", "pointerdown", "keydown"];
  function stop() {
    clearTimeout(timer);
    for (const sign of signs) removeEventListener(sign, stop);
    if (lift.progress() > 0 && lift.progress() < 1) gsap.to(parts, { y: 0, duration: .2, overwrite: true, clearProps: "transform" });
    else gsap.set(parts, { clearProps: "transform" });
    lift.kill();
  }
  for (const sign of signs) addEventListener(sign, stop, { passive: true });
}

// Repeat each column's cards until one set is taller than the screen, then add one more copy
// of that set, so the drift (or a very tall screen) never shows a gap.
function fillColumns() {
  const tallest = Math.max(screen.height, innerHeight) * 1.3;   // 1.3: room for the scroll parallax
  for (const track of document.querySelectorAll(".track")) {
    const cards = [...track.children];
    const height = track.offsetHeight || tallest;               // 0 when the column is hidden
    const sets = Math.ceil(tallest / height) * 2;
    for (let i = 1; i < sets; i++) track.append(...cards.map((card) => card.cloneNode(true)));
  }
}

// Start the drift (landing.css), and pause it while the hero is off screen.
function driftHero() {
  const hero = $(".hero");
  hero.classList.add("drift");
  new IntersectionObserver(([entry]) => hero.classList.toggle("away", !entry.isIntersecting)).observe(hero);
}

// Like the briefing's title, a chapter's content rides in a little high, so there's less of a
// gap after the chapter before it.
function rideIn(chapter) {
  gsap.from(`${chapter} .split > *`, { y: () => -innerHeight * .12, ease: "none",
    scrollTrigger: { trigger: chapter, start: "top bottom", end: "top top", scrub: true, invalidateOnRefresh: true } });
}

// 1. The columns move by different amounts while the intro slides up over them (landing.css).
function hero() {
  const trigger = ".hero-scroll";
  for (const column of document.querySelectorAll(".column")) {
    gsap.to(column, { yPercent: -Number(column.dataset.depth), ease: "none",
      scrollTrigger: { trigger, start: "top top", end: "bottom top", scrub: true } });
  }
  gsap.to(".hero-text", { y: phone ? -60 : -120, ease: "none",
    scrollTrigger: { trigger, start: "top top", end: "bottom bottom", scrub: true } });
}

// 2. The words are never faded, so they can't be missed. Only the sticker tips into place.
function intro() {
  gsap.from(".sticker", { rotation: -40, scale: .7, ease: "back.out(2)",
    scrollTrigger: { trigger: ".sticker", start: "top bottom", end: "top 55%", scrub: true } });
}

// 3. One timeline, played by scrolling. The last number on each line is when it starts;
//    the whole scene is 10 long.
function briefing() {
  const title = $(".briefing .giant");
  // The title rides in high, close behind the intro's last line, then settles in the middle.
  gsap.from(title, { y: () => -innerHeight * (phone ? .32 : .22), ease: "none",
    scrollTrigger: { trigger: ".briefing", start: "top bottom", end: "top top", scrub: true, invalidateOnRefresh: true } });
  gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: { id: "briefing", trigger: ".briefing", start: "top bottom", end: "bottom bottom", scrub: true, invalidateOnRefresh: true },
  })
    .fromTo(title, { x: () => innerWidth * .7 }, { x: () => -title.offsetWidth, duration: 5.4 }, 0)
    .fromTo(".blurred", { xPercent: 6 }, { xPercent: -6, duration: 10 }, 0)
    .from(".phone", { y: () => innerHeight * 1.1, duration: 1.8, ease: "power2.out" }, 4.2)
    .fromTo(".briefing .copy", { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .8, immediateRender: true }, 5.4)
    .from(".notification", { y: 160, autoAlpha: 0, duration: .9, ease: "power2.out" }, 6.2)
    .to(".phone", { scale: 1, duration: 1.5, ease: "power2.inOut" }, 7.2)
    .from(".briefing .highlight", { top: "-32vh", bottom: "-40vh", left: "-40vw", right: "-40vw", duration: 1.5, ease: "power3.inOut" }, 7.2)
    .from(".briefing .highlight", { autoAlpha: 0, duration: .4 }, 7.2)
    .to(".notification .top, .notification p:last-child, .lock-date, .lock-time", { opacity: .35, duration: .8 }, 8)
    .to({}, { duration: .9 }, 9.1);   // hold still before the next chapter
}

// 4. Everyone starts cold. Each dot has a turn: a number from 0 (the scene locks in place) to
//    1 (it lets go). Once you've scrolled past it, the dot warms up; scroll back and it cools.
//    landing.css animates the change itself, so nothing is ever stuck halfway.
function warmth() {
  const scene = $(".warmth .stage");
  const turns = new Map();
  const [maya, jordan, priya, sam] = scene.querySelectorAll(".person");
  turns.set(maya, .12).set(jordan, .3).set(priya, .48).set(sam, .88);
  const others = scene.querySelectorAll(".people > i");
  others.forEach((dot, i) => turns.set(dot, .58 + .24 * i / others.length));

  const update = ({ progress }) => {
    turns.forEach((turn, dot) => dot.classList.toggle("waiting", progress < turn));
    scene.style.setProperty("--warmth", gsap.utils.clamp(0, 1, (progress - .08) / .74));
  };
  update({ progress: 0 });
  ScrollTrigger.create({ trigger: ".warmth", start: "top top", end: "bottom bottom", onUpdate: update, onRefresh: update });
}

// 5. The deck. The next card peeks in at the top of the screen, slides down onto the pile, and
//    the ones under it move back a step. Then the highlight lands. Same clock as chapter 3:
//    the last number is when a step starts, and the whole scene is 10 long.
function finder() {
  const deck = $(".deck");
  const cards = [...deck.children];
  const step = parseFloat(getComputedStyle(deck).getPropertyValue("--step"));
  const above = (card) => -(deck.offsetTop + card.offsetHeight + 80);     // just off the top of the screen
  const scene = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: { trigger: ".finder", start: "top top", end: "bottom bottom", scrub: true, invalidateOnRefresh: true },
  });
  rideIn(".finder");
  gsap.set(cards, { y: 0, scale: 1 });
  cards.slice(1).forEach((card, i) => {
    const start = .2 + 2.3 * i;
    scene.fromTo(card, { y: () => above(card) }, { y: () => above(card) + 116, duration: .5 }, start)
      .to(card, { y: 0, duration: 1.2, ease: "power2.inOut" }, start + .8);
    cards.slice(0, i + 1).forEach((under, j) => {
      const behind = i + 1 - j;
      scene.to(under, { y: -behind * step, scale: 1 - .05 * behind, duration: .5 }, start + 1.5);
    });
  });
  scene
    .from(".deck .highlight", { top: "-32vh", bottom: "-40vh", left: "-40vw", right: "-40vw", duration: 1.3, ease: "power3.inOut" }, 7.3)
    .from(".deck .highlight", { autoAlpha: 0, duration: .4 }, 7.3)
    .to(cards.at(-1).querySelectorAll(".top, .top + p, .fit, .fake-button"), { opacity: .4, duration: .7 }, 8)
    .to({}, { duration: 1.3 }, 8.7);   // hold still before the next chapter
}

// 6. Each .type line is split in two: typed (you see it) and untyped (see-through). Scrolling
//    moves the split along, letter by letter, through all the lines. Then the checks take turns,
//    the same way as the dots in chapter 4.
function outreach() {
  rideIn(".outreach");
  const lines = [...document.querySelectorAll(".email .type")].map((line) => {
    const [typed, untyped] = ["typed", "untyped"].map((name) => Object.assign(document.createElement("span"), { className: name }));
    const text = line.textContent;
    line.replaceChildren(typed, untyped);
    return { line, typed, untyped, text };
  });
  const letters = lines.reduce((sum, { text }) => sum + text.length, 0);
  const checks = document.querySelectorAll(".checks li");

  const update = ({ progress }) => {
    let left = Math.round(letters * gsap.utils.clamp(0, 1, (progress - .02) / .58));   // letters to show
    const done = left === letters;
    for (const { line, typed, untyped, text } of lines) {
      line.classList.toggle("typing", !done && left >= 0 && left < text.length);
      typed.textContent = text.slice(0, Math.max(0, left));
      untyped.textContent = text.slice(Math.max(0, left));
      left -= text.length;
    }
    checks.forEach((check, i) => check.classList.toggle("waiting", progress < .64 + .05 * i));
  };
  update({ progress: 0 });
  ScrollTrigger.create({ trigger: ".outreach", start: "top top", end: "bottom bottom", onUpdate: update, onRefresh: update });
}

// 7. The network turns by itself (js/brain.js). Scrolling adds people to it.
function brain() {
  rideIn(".brain");
  const update = ({ progress }) => network.grow(gsap.utils.clamp(0, 1, progress / .7));
  update({ progress: 0 });
  ScrollTrigger.create({ trigger: ".brain", start: "top top", end: "bottom bottom", onUpdate: update, onRefresh: update });
}

// 8. The words ride in high, close behind the network, and the cup rises like the sun. Both are
//    in place exactly when the page ends.
function closing() {
  const scrollTrigger = { trigger: ".closing", start: "top bottom", end: "bottom bottom", scrub: true, invalidateOnRefresh: true };
  gsap.from(".closing-text", { y: () => -innerHeight * .12, ease: "none", scrollTrigger });
  gsap.from(".sun", { yPercent: 105, ease: "none", scrollTrigger: { ...scrollTrigger, start: "top 60%" } });
}
