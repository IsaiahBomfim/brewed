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
  const tour = walkthrough();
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
  outreach(tour);
  brain();
  closing();
  sketches();
  keepInStep();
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
// stops where its phone shows the app (92% through). Without this the links still work: the
// browser just jumps to the start of the section.
function smoothLinks() {
  for (const link of document.querySelectorAll('a[href^="#"]')) {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      const target = $(link.hash);
      const scene = ScrollTrigger.getById(target.id);
      const top = scene ? scene.start + (scene.end - scene.start) * .92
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
//    the whole scene is 12 long.
function briefing() {
  const title = $(".briefing .giant");
  const phones = $(".phones");
  // On a short screen the phone is taller than the window. When it opens, it moves down so the
  // app's own top shows below the page's bar.
  const intoView = () => Math.max(0, $(".bar > div").offsetHeight + 12 - phones.offsetTop);
  // The notification's place in the phone, which is where the app grows from.
  const note = $(".notification");
  const fromNote = () => `inset(${note.offsetTop}px 20px ${phones.offsetHeight - note.offsetTop - note.offsetHeight}px 20px round 16px)`;
  // The title rides in high, close behind the intro's last line, then settles in the middle.
  gsap.from(title, { y: () => -innerHeight * (phone ? .32 : .22), ease: "none",
    scrollTrigger: { trigger: ".briefing", start: "top bottom", end: "top top", scrub: true, invalidateOnRefresh: true } });
  gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: { id: "briefing", trigger: ".briefing", start: "top bottom", end: "bottom bottom", scrub: true, invalidateOnRefresh: true },
  })
    .fromTo(title, { x: () => innerWidth * .7 }, { x: () => -title.offsetWidth, duration: 5.4 }, 0)
    .fromTo(".blurred", { xPercent: 6 }, { xPercent: -6, duration: 12 }, 0)
    .from(".phones", { y: () => innerHeight * 1.1, duration: 1.8, ease: "power2.out" }, 4.2)
    .fromTo(".briefing .copy", { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .8, immediateRender: true }, 5.4)
    .from(".notification", { y: 160, autoAlpha: 0, duration: .9, ease: "power2.out" }, 6.2)
    .to(".phones", { scale: 1, duration: 1.5, ease: "power2.inOut" }, 7.2)
    .from(".briefing .highlight", { top: "-32vh", bottom: "-40vh", left: "-40vw", right: "-40vw", duration: 1.5, ease: "power3.inOut" }, 7.2)
    .from(".briefing .highlight", { autoAlpha: 0, duration: .4 }, 7.2)
    .to(".notification .top, .notification strong ~ p, .lock-date, .lock-time", { opacity: .35, duration: .8 }, 8)
    // The notification grows into the app, in the same phone. Its words change along with it.
    .from(".today", { autoAlpha: 0, duration: .15 }, 9.2)
    .fromTo(".today", { clipPath: fromNote }, { clipPath: "inset(0px 0px 0px 0px round 48px)", duration: .7, ease: "power2.inOut" }, 9.2)
    .to(phones, { y: intoView, duration: .7, ease: "power2.inOut" }, 9.2)
    .to(".swap > :first-child", { autoAlpha: 0, duration: .3 }, 9.2)
    .from(".swap > :last-child", { autoAlpha: 0, duration: .4 }, 9.5)
    .to({}, { duration: 2.1 }, 9.9);   // hold still before the next chapter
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

// 6. The walkthrough: a match, someone who works there, then the email. Until you scroll past
//    its start it plays by itself, and only while it's on screen. Returns a function that
//    hands it to scrolling: scrolled(0) lets it play, and above 0 that much of the email is written.
function walkthrough() {
  const box = $(".walkthrough");
  const slides = box.querySelectorAll(".slide");
  const steps = box.querySelectorAll(".step");
  const play = box.querySelector(".play");
  const write = emailWriter();
  const seconds = [4, 4, 9];          // how long each step stays
  const WRITTEN = 6;                  // in the last one, the email is done after this many
  let step = 0, time = 0;             // where it is, and for how long it's been there
  let playing = !calm, onScreen = false, byScroll = false, scrolled = 0;
  let last = 0, frame = 0;

  function draw() {
    slides.forEach((slide, i) => slide.classList.toggle("on", i === step));
    steps.forEach((button, i) => {
      if (i === step) button.setAttribute("aria-current", "step"); else button.removeAttribute("aria-current");
      const now = Math.max(time / seconds[step], byScroll ? scrolled : 0);
      button.style.setProperty("--done", i < step ? 1 : i === step ? Math.min(1, now) : 0);
    });
    const going = playing && !byScroll;
    box.classList.toggle("playing", going);
    play.setAttribute("aria-label", going ? "Pause the walkthrough" : "Play the walkthrough");
    // Written by the clock or by scrolling, whichever is further, so it never jumps backward.
    if (step === 2) write(calm ? 1 : Math.max(scrolled, time / WRITTEN));
  }

  function tick(now) {
    time += Math.min(.1, (now - last) / 1000);        // .1: after a pause, carry on from where it was
    last = now;
    if (time >= seconds[step]) { step = (step + 1) % 3; time = 0; }
    draw();
    frame = requestAnimationFrame(tick);
  }

  function update() {
    cancelAnimationFrame(frame);
    draw();
    last = performance.now();
    if (playing && onScreen && !byScroll) frame = requestAnimationFrame(tick);
  }

  // A step button goes straight to that step. While paused, that means its finished state.
  steps.forEach((button, i) => button.addEventListener("click", () => {
    step = i;
    byScroll = false;
    time = playing ? 0 : seconds[i];
    update();
  }));
  play.addEventListener("click", () => {
    if (byScroll) { byScroll = false; playing = true; step = time = 0; }
    else playing = !playing;
    update();
  });
  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; update(); }, { threshold: .6 })
    .observe(box.querySelector(".slides"));

  box.querySelector(".steps").hidden = false;
  box.classList.add("ready");
  write(0);                                   // gives the email its full size
  draw();

  return (progress) => {
    if (progress === scrolled) return;
    if (progress > 0 && step !== 2) { step = 2; time = 0; }
    if (progress === 0) step = time = 0;
    scrolled = progress;
    byScroll = progress > 0;
    update();
  };
}

// Each .type line is split in two: typed (you see it) and untyped (see-through). Returns
// write(0 to 1), which moves the split along, letter by letter, through all the lines, and then
// lets the checks take turns, the same way as the dots in chapter 4.
function emailWriter() {
  const lines = [...document.querySelectorAll(".email .type")].map((line) => {
    const [typed, untyped] = ["typed", "untyped"].map((name) => Object.assign(document.createElement("span"), { className: name }));
    const text = line.textContent;
    line.replaceChildren(typed, untyped);
    return { line, typed, untyped, text };
  });
  const letters = lines.reduce((sum, { text }) => sum + text.length, 0);
  const checks = document.querySelectorAll(".checks li");
  return (progress) => {
    let left = Math.round(letters * Math.min(1, progress / .67));   // letters to show
    const done = left === letters;
    for (const { line, typed, untyped, text } of lines) {
      line.classList.toggle("typing", !done && left >= 0 && left < text.length);
      typed.textContent = text.slice(0, Math.max(0, left));
      untyped.textContent = text.slice(Math.max(0, left));
      left -= text.length;
    }
    checks.forEach((check, i) => check.classList.toggle("waiting", progress < .7 + .055 * i));
  };
}

// The first stretch of the chapter is for the walkthrough. After that, scrolling writes the email.
function outreach(tour) {
  rideIn(".outreach");
  const update = ({ progress }) => tour(gsap.utils.clamp(0, 1, (progress - .16) / .74));
  ScrollTrigger.create({ trigger: ".outreach", start: "top top", end: "bottom bottom", onUpdate: update, onRefresh: update });
}

// 7. The network turns by itself (js/brain.js). Scrolling adds people to it.
function brain() {
  rideIn(".brain");
  const update = ({ progress }) => network.grow(gsap.utils.clamp(0, 1, progress / .7));
  update({ progress: 0 });
  ScrollTrigger.create({ trigger: ".brain", start: "top top", end: "bottom bottom", onUpdate: update, onRefresh: update });
}

// 11. The words ride in high, close behind the network, and the mug rises like the sun. Both are
//    in place exactly when the page ends.
function closing() {
  const scrollTrigger = { trigger: ".closing", start: "top bottom", end: "bottom bottom", scrub: true, invalidateOnRefresh: true };
  gsap.from(".closing-text", { y: () => -innerHeight * .12, ease: "none", scrollTrigger });
  gsap.from(".sun", { yPercent: 105, ease: "none", scrollTrigger: { ...scrollTrigger, start: "top 60%" } });
}

// The line drawings draw themselves as their chapter arrives, each with a small move of its own.
function sketches() {
  const moves = { ".briefing": { y: -28 }, ".finder": { rotation: -70 }, ".outreach": { x: -36, rotation: -12 }, ".note": { y: 30 } };
  for (const [chapter, move] of Object.entries(moves)) {
    // The briefing's words only show up late in its scene, so its drawing waits for them.
    // The note isn't held in place, so its drawing is done by the time it's in the middle.
    const when = { ".briefing": { start: "50% bottom", end: "64% bottom" }, ".note": { start: "top 75%", end: "top 30%" } }[chapter]
      || { start: "top 50%", end: "top top" };
    gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: chapter, scrub: true, ...when } })
      .from(`${chapter} .sketch`, { ...move, transformOrigin: "50% 50%", duration: 1, ease: "power2.out" }, 0)
      .from(`${chapter} .sketch path`, { strokeDashoffset: 1, duration: .6, stagger: .15 }, 0)
      .from(`${chapter} .sketch path`, { opacity: 0, duration: .02, stagger: .15 }, 0);     // or its round ends show as dots
  }
}

// Opening a question makes the page longer, which moves the ending down. Everything that starts
// at a place on the page has to be measured again, or the cup would rise too early.
function keepInStep() {
  let height = 0, timer;
  new ResizeObserver(([{ contentRect }]) => {
    const changed = height && contentRect.height !== height;
    height = contentRect.height;
    if (!changed) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (lenis) lenis.resize();
      ScrollTrigger.refresh();
    }, 60);                      // once, when it has settled
  }).observe($(".faq"));
}
