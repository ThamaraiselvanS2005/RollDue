import { fresh, wish, uid } from "./engine.js";
import { processImage } from "./process";
export const demo = new URLSearchParams(location.search).get("demo") === "1";
// Draw a fictional campus postcard. No portraits, remote assets or camera access.
async function postcard() {
  const c = document.createElement("canvas");
  c.width = 800;
  c.height = 500;
  const g = c.getContext("2d");
  const rect = (x, y, w, h, color) => {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  };
  const dot = (x, y, r, color) => {
    g.beginPath();
    g.fillStyle = color;
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  };
  rect(0, 0, 800, 500, "#fde7ad");
  dot(560, 135, 84, "#f4b529");
  rect(0, 320, 800, 180, "#71845a");
  for (let i = 0; i < 8; i++) {
    rect(i * 110, 225, 14, 130, "#865941");
    dot(i * 110, 212, 68, "#324c40");
  }
  rect(220, 164, 360, 194, "#d08253");
  rect(200, 140, 400, 28, "#713f30");
  for (let i = 0; i < 5; i++) {
    dot(264 + i * 68, 253, 23, "#633e38");
    rect(241 + i * 68, 253, 46, 105, "#633e38");
  }
  g.font = "bold 24px sans-serif";
  g.fillStyle = "#fff2d9";
  g.fillText("CLASS OF 2026", 307, 204);
  for (const [x, y, color] of [
    [300, 310, "#386b72"],
    [490, 327, "#d98b2a"],
  ]) {
    dot(x, y + 175, 105, color);
    dot(x, y, 68, "#34252a");
    dot(x, y + 15, 57, "#ad6649");
    dot(x - 20, y + 14, 5, "#322224");
    dot(x + 20, y + 14, 5, "#322224");
    g.beginPath();
    g.arc(x, y + 20, 17, 0.25, Math.PI - 0.25);
    g.strokeStyle = "#fff";
    g.lineWidth = 5;
    g.stroke();
    rect(x - 73, y - 62, 146, 22, "#242327");
    rect(x - 49, y - 46, 98, 26, "#242327");
  }
  const blob = await new Promise((resolve) => c.toBlob(resolve, "image/jpeg"));
  return processImage(
    new File([blob], "Farewell postcard.jpg", { type: "image/jpeg" }),
  );
}
export async function example() {
  const e = { ...fresh("College Farewell"), mode: "Temporary" };
  const soon = new Date(Date.now() + 8 * 60000);
  e.people = ["Maya", "Jo", "Ravi", "Ms Devi"].map((name) => ({
    name,
    state: "Here",
    id: uid(),
  }));
  const [maya, jo, ravi, teacher] = e.people;
  Object.assign(ravi, {
    state: "Leaving soon",
    leave: soon.toTimeString().slice(0, 5),
    leaveDay: soon.getDate() === new Date().getDate() ? 0 : 1,
  });
  const add = (title, people, extra = {}) => {
    const w = { ...wish(title), need: people.map((p) => p.id), ...extra };
    e.wishes.push(w);
    return w;
  };
  const friends = add("Best friends together", [maya, jo], {
    kind: "Pair",
    exact: true,
  });
  const group = add("Full class group photo", [maya, jo, ravi], {
    kind: "Complete group",
    instructions: "Include the whole class",
  });
  add("Favourite teacher photo", [maya, teacher]);
  const gate = add("Campus entrance photo", [], {
    kind: "Location",
    priority: 2,
  });
  add("One last photo with Ravi", [maya, ravi], { priority: 0, kind: "Pair" });
  e.requests = [
    {
      id: uid(),
      wid: group.id,
      owner: jo.id,
      taken: true,
      requested: Date.now(),
    },
    { id: uid(), wid: gate.id, owner: maya.id, taken: true, received: true },
  ];
  const photo = {
    ...(await postcard()),
    review: true,
    extra: false,
    composition: "confirmed",
    tags: friends.need.slice(),
    star: true,
    album: "Farewell",
  };
  e.photos = [photo];
  e.cover = photo.id;
  return [e];
}
