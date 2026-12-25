const launch = document.getElementById("app-launch");

document.getElementById("launch-reload").addEventListener("click", (event) => {
  event.preventDefault();
  location.reload();
});

try {
  const stylesheet = document.createElement("link");
  stylesheet.rel = "stylesheet";
  stylesheet.href = new URL("./styles.css", import.meta.url).href;
  await new Promise((resolve, reject) => {
    stylesheet.addEventListener("load", resolve, {once: true});
    stylesheet.addEventListener("error", reject, {once: true});
    document.head.append(stylesheet);
  });
  await import("./app.js");
  launch.remove();
  delete document.documentElement.dataset.launching;
} catch (error) {
  console.error("App startup failed", error);
  launch.dataset.failed = "";
  document.getElementById("launch-message").textContent = launch.dataset.failure;
}
