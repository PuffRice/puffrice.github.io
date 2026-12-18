const viewer = document.querySelector("#viewer");
const links = [...document.querySelectorAll(".case-image")];
const [closeButton, prev, next] = viewer.querySelectorAll("button");
let index = 0;
function show(i) {
  index = (i + links.length) % links.length;
  const original = links[index].querySelector("img");
  const image = viewer.querySelector("img");
  image.src = original.src;
  image.alt = original.alt;
  viewer.querySelector("span").textContent =
    `${index + 1} / ${links.length}   ·   ${image.alt}`;
}
links.forEach(
  (link, i) =>
    (link.onclick = (event) => {
      if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey)
        return;
      event.preventDefault();
      show(i);
      viewer.showModal();
    }),
);
closeButton.onclick = () => viewer.close();
next.onclick = () => show(index + 1);
prev.onclick = () => show(index - 1);
viewer.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") show(index - 1);
  if (event.key === "ArrowRight") show(index + 1);
});
viewer.onclick = (e) => {
  if (e.target === viewer) viewer.close();
};
let touchX;
viewer.ontouchstart = (e) => {
  touchX = e.touches[0].clientX;
};
viewer.ontouchend = (e) => {
  const distance = e.changedTouches[0].clientX - touchX;
  if (Math.abs(distance) > 60) show(index - Math.sign(distance));
};
