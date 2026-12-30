// The Brain in chapter 7: a small made-up network that turns slowly. Plain canvas, no library.
//
//   const network = drawNetwork(box, still)   puts the drawing inside `box`
//   network.grow(0 to 1)                      how much of the network is there (1 = everyone)
//
// Every dot has a place in 3D: x, y and z, each from about -1 to 1. To draw a frame, we turn
// all of them around the middle, then dots further back are drawn smaller and fainter.

const TURN_SECONDS = 70;      // one full turn
const TILT = .3;              // how far we look down on it
const AT_FIRST = 18;          // dots there from the start, so it's never empty

function drawNetwork(box, still) {
  const canvas = document.createElement("canvas");
  box.append(canvas);
  const pen = canvas.getContext("2d");
  const css = getComputedStyle(document.documentElement);
  const color = (name) => css.getPropertyValue(`--sb-${name}`).trim();
  const paint = { company: color("text-secondary"), line: color("text-secondary"), text: color("text"), halo: color("bg") };
  for (const name of ["hot", "warm", "cooling", "cold", "frozen"]) paint[name] = color(`warmth-${name}`);

  const dots = makeNetwork();
  const people = dots.filter((dot) => dot.company);
  let size = 0, angle = .6, shown = people.length, last = 0, frame = 0;
  for (const dot of dots) dot.there = 1;       // 0 = not yet, 1 = fully there

  // Match the box's size, with sharp edges on phone and Retina screens (more than 2x is waste).
  function resize() {
    const sharp = Math.min(devicePixelRatio || 1, 2);
    size = box.clientWidth;
    canvas.width = canvas.height = Math.round(size * sharp);
    pen.setTransform(sharp, 0, 0, sharp, 0, 0);
    draw(0);
  }

  function draw(seconds) {
    if (!size) return;
    const [sin, cos, down, up] = [Math.sin(angle), Math.cos(angle), Math.sin(TILT), Math.cos(TILT)];
    people.forEach((dot, i) => { dot.goal = i < shown ? 1 : 0; });
    for (const dot of dots) {
      if (!dot.company) dot.goal = Math.max(...dot.people.map((person) => person.goal));
      dot.there += (dot.goal - dot.there) * (1 - Math.exp(-seconds * 5));
      // A new person starts at their company and moves out to their own place.
      const from = dot.company || dot, k = dot.there;
      const [x, y, z] = [0, 1, 2].map((n) => from.at[n] + (dot.at[n] - from.at[n]) * k);
      const side = x * cos + z * sin, deep = z * cos - x * sin;
      const near = y * down + deep * up;       // -1 = far side, 1 = closest to you
      const zoom = 1 / (1 - near * .22);
      dot.near = near;
      dot.x = size * (.5 + .43 * side * zoom);
      dot.y = size * (.5 + .43 * (y * up - deep * down) * zoom);
      dot.r = Math.max(0, size / 480 * dot.size * zoom * k);
    }

    pen.clearRect(0, 0, size, size);
    pen.strokeStyle = paint.line;
    pen.lineWidth = 1.25;
    for (const dot of people) {
      for (const other of dot.knows) {
        pen.globalAlpha = Math.min(dot.there, other.there) * (.3 + .2 * (dot.near + other.near) / 2);
        pen.beginPath(); pen.moveTo(dot.x, dot.y); pen.lineTo(other.x, other.y); pen.stroke();
      }
    }
    for (const dot of [...dots].sort((a, b) => a.near - b.near)) {
      pen.globalAlpha = Math.min(1, .72 + .3 * dot.near);
      pen.fillStyle = paint[dot.warmth || "company"];
      pen.beginPath(); pen.arc(dot.x, dot.y, dot.r, 0, 7); pen.fill();
    }
    names(seconds);
    pen.globalAlpha = 1;
  }

  // Names fade out at the back, and when they'd land on a name that's already there.
  function names(seconds) {
    const px = Math.max(13, Math.min(16, size / 34)), taken = [];
    pen.font = `500 ${px}px ${color("font")}`;
    pen.textAlign = "center";
    pen.lineJoin = "round";
    pen.lineWidth = 4;
    for (const dot of dots.filter((dot) => dot.name)) {
      const half = pen.measureText(dot.name).width / 2 + 6;
      const x = Math.max(half, Math.min(size - half, dot.x)), y = dot.y + dot.r + px + 2;
      const clear = taken.every((other) => Math.abs(other.x - x) > other.half + half || Math.abs(other.y - y) > px * 1.5);
      const show = dot.goal && clear && dot.near > (dot.named > .5 ? -.25 : -.1) ? 1 : 0;
      dot.named = seconds ? (dot.named || 0) + (show - (dot.named || 0)) * (1 - Math.exp(-seconds * 8)) : show;
      if (show) taken.push({ x, y, half });
      if (dot.named < .02) continue;
      pen.globalAlpha = dot.named;
      pen.strokeStyle = paint.halo; pen.strokeText(dot.name, x, y);
      pen.fillStyle = dot.company ? paint.text : paint.company; pen.fillText(dot.name, x, y);
    }
  }

  function tick(now) {
    const seconds = Math.min(.1, (now - last) / 1000);
    last = now;
    angle += seconds * 2 * Math.PI / TURN_SECONDS;
    draw(seconds);
    frame = requestAnimationFrame(tick);
  }

  new ResizeObserver(resize).observe(box);
  document.fonts.ready.then(() => draw(0));
  // Only move while it's on screen, so it costs nothing (and no battery) the rest of the time.
  if (!still) new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (entry.isIntersecting) { last = performance.now(); frame = requestAnimationFrame(tick); }
  }).observe(box);

  return { grow(share) { shown = AT_FIRST + Math.round((people.length - AT_FIRST) * share); } };
}

// Nine companies and 54 people, all made up. The same every time: `random` always gives the
// same numbers in the same order.
function makeNetwork() {
  let seed = 11;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  // Spread over a ball: each step goes a bit further down and most of the way around.
  const onBall = (i, count, r) => {
    const y = 1 - 2 * (i + .5) / count, wide = Math.sqrt(1 - y * y), around = i * 2.39996;
    return [Math.cos(around) * wide * r, y * r, Math.sin(around) * wide * r];
  };
  const companies = Array.from({ length: 9 }, (_, i) => ({ name: "", at: onBall(i, 9, .52), size: 5, people: [] }));
  const known = new Map([[4, ["Maya", "hot"]], [9, ["Nadia", "warm"]], [14, ["Priya", "warm"]], [2, ["Sam", "cold"]], [16, ["Jordan", "hot"]]]);
  const mix = ["warm", "cooling", "cold", "frozen", "cooling", "hot", "cold", "warm", "frozen", "cooling", "cold"];
  const sizes = { hot: 8.5, warm: 7, cooling: 5.5, cold: 5, frozen: 4 };

  const count = 54;
  const order = [...Array(count).keys()].map((i) => i * 23 % count);    // jump around the ball as it grows
  const people = order.map((spot, i) => {
    const [name, warmth] = known.get(i) || ["", mix[i % mix.length]];
    const at = onBall(spot, count, .78 + .28 * random());
    const far = (company) => Math.hypot(...company.at.map((n, axis) => n - at[axis]));
    const closest = [...companies].sort((a, b) => far(a) - far(b));
    const company = closest[0];
    if (name === "Maya") company.name = "Harborline Capital";          // the same people and
    if (name === "Nadia") company.name = "Northwind Analytics";        // companies as further up
    const person = { name, warmth, at, company, size: sizes[warmth], knows: [company] };
    if (i % 3 === 0) person.knows.push(closest[1]);                     // used to work somewhere else
    company.people.push(person);
    return person;
  });
  people.forEach((person, i) => { if (i % 4 === 1) person.knows.push(people[(i * 7 + 3) % count]); });   // friends
  for (const company of companies) if (!company.people.length) company.people.push(people[0]);
  return [...people, ...companies];
}
