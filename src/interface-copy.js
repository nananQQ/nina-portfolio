import { text } from "./content.js";

const strings = [
  ["#loading p", "Arriving at the island…"],
  [".welcome-instructions p:first-child b", "Drag to look"],
  [".welcome-instructions p:first-child span:last-child", "Rotate around the island"],
  [".welcome-instructions p:last-child b", "Click to walk"],
  [".welcome-instructions p:last-child span:last-child", "Walk toward the glowing markers"],
  ["#help-dialog h2", "Island guide"],
  [".help-intro", "Explore in any order. Glowing markers lead to the exhibits."],
  [".help-foot", "The shore and lake mark the island’s boundaries. Press Esc to close a panel or this guide."],
  ["#help-done", "Ready to explore ↗"],
  ["#fallback h2", "The 3D island requires WebGL"],
  ["#fallback p", "Use the categories below to browse the portfolio. A WebGL-enabled browser also lets you walk around."],
];

const guide = [
  ["Look around", "Drag with the mouse or one finger to rotate around the island."],
  ["Zoom in or out", "Scroll with the mouse wheel or pinch with two fingers to zoom."],
  ["Move around", "Click the ground, use WASD or the arrow keys, or hold a direction button on mobile."],
  ["Open an exhibit", "Use the category bar, select a map marker, or walk to a glowing marker."],
  ["Change the scenery", "Switch among Forest, Dunes, and Ocean while keeping your place on the island."],
];

const labels = [
  ["#home", "Return to the welcome screen"],
  [".theme-picker", "Island themes"],
  ["#help", "Open the island guide"],
  ["#camp-labels", "Island exhibits"],
  ["#work", "Portfolio exhibit"],
  ["#close-work", "Close the exhibit"],
  ["#evidence-dialog", "Full-size image"],
  ["#close-evidence", "Close the image"],
  [".minimap", "Island map"],
  ["#map-player", "Your location"],
  ["#category-nav", "Browse portfolio categories"],
  [".touch-pad", "Movement controls"],
  [".touch-pad button:nth-child(1)", "Walk forward"],
  [".touch-pad button:nth-child(2)", "Walk left"],
  [".touch-pad button:nth-child(4)", "Walk right"],
  [".touch-pad button:nth-child(5)", "Walk backward"],
  ["#close-help", "Close the guide"],
];

const copy = [
  ...Array.from(document.querySelectorAll("[data-en]"), (node) => [node, node.dataset.en]),
  ...strings.map(([selector, english]) => [document.querySelector(selector), english]),
];
document.querySelectorAll("#help-dialog dl > div").forEach((row, index) => {
  copy.push([row.querySelector("dt"), guide[index][0]], [row.querySelector("dd"), guide[index][1]]);
});

const textNodes = copy.map(([node, en]) => ({ node, zh: node.textContent.trim(), en }));
const labelNodes = labels.map(([selector, en]) => {
  const node = document.querySelector(selector);
  return { node, zh: node.getAttribute("aria-label"), en };
});

export function renderInterfaceCopy() {
  for (const { node, zh, en } of textNodes) node.textContent = text(zh, en);
  for (const { node, zh, en } of labelNodes) node.setAttribute("aria-label", text(zh, en));
}
