import { available } from "./timing.js";
import { at } from "./timing.js";
const ideas = {
  "College farewell": [
    "Recreate your first day on campus",
    "Sign each other’s shirts",
    "Walk past your favourite classroom",
    "Gather at the college gate",
    "One last photo with your project team",
  ],
  Graduation: [
    "Toss your caps together",
    "Show your family the certificate",
    "Thank a favourite teacher",
  ],
  "Friends reunion": [
    "Recreate an old group photo",
    "Laugh over a shared story",
    "Sit in your old order",
  ],
  Birthday: [
    "Make a wish by candlelight",
    "First bite of cake",
    "Hug the birthday host",
  ],
  Wedding: [
    "Both families together",
    "A quiet moment before the ceremony",
    "Capture the rings together",
  ],
  "Family gathering": [
    "Three generations together",
    "Pass a favourite dish",
    "Recreate a childhood photo",
  ],
  "Group trip": [
    "A group selfie at the trailhead",
    "Pack the car together",
    "Everyone at the viewpoint",
  ],
  Vacation: [
    "First view from the window",
    "Walk down a local street",
    "Sunset portrait",
  ],
  Festival: [
    "Light the first lamp",
    "Show your festive outfits",
    "Share a traditional sweet",
  ],
  "Office farewell": [
    "Last coffee with the team",
    "Recreate the first team photo",
    "A goodbye at the desk",
  ],
  "School reunion": [
    "Return to the old classroom",
    "School gate group photo",
    "Recreate your class picture",
  ],
  Anniversary: [
    "Recreate your first date",
    "Exchange handwritten notes",
    "A portrait in your favourite spot",
  ],
  Celebration: [
    "Raise a toast",
    "Capture the decorations",
    "Gather around the host",
  ],
  Custom: [
    "A detail you want to remember",
    "A candid laugh",
    "A portrait at the entrance",
  ],
};
export const types = Object.keys(ideas);
export function suggest(e, fast) {
  let here = e.people.filter((p) => available(e, p, Date.now()));
  let list = [],
    add = (title, category, people = [], kind = "Custom") =>
      list.push({ title, category, need: people.map((p) => p.id), kind });
  for (let p of here)
    if (p.camera && !e.photos.some((q) => q.review && q.tags.includes(p.id)))
      add(
        "Pass the camera to include " + p.name,
        "Quick",
        [p],
        "Include photographer",
      );
  for (let group of new Set(here.map((p) => p.group).filter(Boolean))) {
    let members = here.filter((p) => p.group === group);
    if (members.length > 1)
      add(group + " together", "Group", members, "Small group");
  }
  ideas[e.type].forEach((t, i) =>
    add(
      t,
      t.startsWith("Recreate")
        ? "Recreation"
        : ["Creative", "Candid", "Emotional", "Location", "Group"][i],
      [],
      t.startsWith("Recreate") ? "Recreation" : "Custom",
    ),
  );
  if (e.location)
    add("A portrait at " + e.location, "Location", [], "Location");
  if (here.length > 1)
    add("A quick group selfie", "Quick", here, "Complete group");
  [
    "A picture with your closest friend",
    "A hug with family",
    "Everyone pointing at the same person",
    "Your best silly face",
    "A quiet portrait",
    "A candid walk together",
    "Hands in a circle",
    "A detail of your outfit",
    "Recreate an old favourite",
    "A final wave goodbye",
  ].forEach((t, i) =>
    add(
      t,
      [
        "Friends",
        "Family",
        "Group",
        "Funny",
        "Solo",
        "Candid",
        "Creative",
        "Quick",
        "Recreation",
        "Emotional",
      ][i],
    ),
  );
  return list.filter(
    (a) =>
      !e.dismissed.includes(a.title) &&
      !e.wishes.some((w) => w.title === a.title) &&
      (!fast || ["Quick", "Solo", "Funny"].includes(a.category)),
  );
}
