// Low-resolution landscape drawn on an integer grid.
const canvas = document.querySelector("canvas"),
  c = canvas.getContext("2d");
function draw() {
  const mobile = innerWidth <= 800,
    H = 180,
    W = Math.round((canvas.clientWidth * H) / canvas.clientHeight);
  canvas.width = W;
  canvas.height = H;
  const ink = "#211c35",
    light = "#fff6d9",
    shade = "#ab9296",
    mid = "#e4ceb8";
  function r(x, y, w, h, color = ink) {
    c.fillStyle = color;
    c.fillRect(Math.floor(x), Math.floor(y), w, h);
  }
  function box(x, y, w, h, color) {
    r(x + 2, y, w - 4, h);
    r(x, y + 2, w, h - 4);
    r(x + 1, y + 1, w - 2, h - 2);
    r(x + 2, y + 2, w - 4, h - 4, color);
  }
  let seed = 42;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const X = Math.round(
    mobile
      ? W / 2
      : W / 2 + Math.min(W * 0.266, (29400 / canvas.clientHeight) * 1.8),
  );
  function cloud(x, y) {
    for (let [a, b, w] of [
      [0, 0, 57],
      [5, -4, 42],
      [11, -8, 30],
      [16, -12, 17],
      [20, -15, 10],
      [38, -6, 8],
      [50, -2, 4],
    ])
      r(x + a, y + b, w, 3 - b, "#fffdf6");
    r(x - 6, y + 5, 17, 2, "white");
  }
  cloud(X - 86, 50);
  cloud(X + 38, 33);
  cloud(W - 37, 87);
  cloud(-28, 110);
  cloud(X - 70, 99);
  for (let [x, y] of [
    [X - 56, 24],
    [X + 53, 69],
    [X - 63, 83],
    [X + 72, 52],
    [X - 41, 14],
  ]) {
    r(x, y - 4, 1, 9);
    r(x - 3, y, 7, 1);
    r(x - 1, y - 1, 3, 3);
    r(x, y, 1, 1, "white");
  }
  for (let x = 0; x < W; x++) {
    let y = Math.floor(137 - 23 * Math.cos((x - X - 64) / 45));
    r(x, y, 1, H, "#8679bc");
    r(x, y + 1, 1, H, "#b4a3ec");
    y = Math.floor(150 - 16 * Math.cos((x - X - 57) / 40));
    r(x, y, 1, H, "#41574b");
    r(x, y + 1, 1, H, "#c2ea84");
    r(x, y + 5, 1, H, "#94d578");
    y = Math.floor(159 - 9 * Math.cos((x - X + 48) / 42));
    r(x, y, 1, H, "#385354");
    r(x, y + 1, 1, H, "#80c675");
    for (let j = 0; j < 3; j++)
      r(x, y + 3 + rand() * 23, 2, 1, rand() < 0.5 ? "#559c69" : "#bce779");
    if (rand() < 0.036) {
      r(x, y - 3, 1, 6, "#385354");
      r(x - 1, y - 5, 3, 3, rand() < 0.5 ? "white" : "#ffe480");
      r(x, y - 4, 1, 1, "#ed934f");
    }
  }
  c.translate(X, 0);
  r(-51, 158, 113, 4, "#426762");
  r(-41, 162, 92, 2, "#426762");
  // Compact CRT case
  box(-37, 28, 83, 107, shade);
  box(-37, 28, 74, 105, light);
  r(-34, 32, 68, 98, mid);
  r(-34, 129, 68, 2, shade);
  for (let i = 0; i < 7; i++) r(39, 94 + i * 4, 5, 2);
  box(-30, 37, 60, 54, shade);
  box(-26, 41, 53, 46, "#285052");
  r(-22, 46, 45, 36, "#65ebbf");
  r(-20, 44, 40, 40, "#65ebbf");
  r(-18, 47, 12, 2, "#c5ffe1");
  r(-20, 49, 3, 4, "#c5ffe1");
  for (let x of [-11, 8]) r(x, 56, 4, 10);
  for (let i = 0; i < 4; i++) {
    r(-10 + i * 2, 70 + i * 2, 3, 3);
    r(8 - i * 2, 70 + i * 2, 3, 3);
  }
  r(-3, 76, 7, 3);
  box(-30, 103, 12, 12, "#9263fe");
  r(-26, 106, 2, 5, light);
  r(-7, 103, 37, 7, shade);
  r(-6, 105, 35, 3);
  r(22, 113, 7, 3);
  box(-34, 132, 77, 10, shade);
  // Mouse cable and keyboard
  r(45, 123, 17, 2);
  r(61, 124, 2, 21);
  r(56, 144, 6, 2);
  box(43, 144, 19, 15, mid);
  r(52, 145, 2, 6);
  r(45, 150, 15, 2);
  r(45, 155, 15, 2, shade);
  for (let i = 0; i < 6; i++) r(-42 - i, 139 + i * 3, 77 + i * 2, 6);
  r(-45, 154, 83, 4, shade);
  for (let i = 0; i < 4; i++) {
    r(-41 - i, 141 + i * 3, 75 + i * 2, 3, mid);
    for (let j = 0; j < 14; j++)
      r(-39 - i + 5 * j, 141 + i * 3, i === 3 && j === 4 ? 24 : 4, 2, ink);
  }
  r(-24, 150, 27, 2, light);
  r(28, 150, 7, 2, "#8753ec");
}
new ResizeObserver(draw).observe(canvas);
