export function setupGameContainer(container: HTMLDivElement, config: { width: number; height: number }) {
  container.innerHTML = "";
  container.style.position = "relative";
  container.style.width = `${config.width}px`;
  container.style.height = `${config.height}px`;
  container.style.backgroundColor = "#00AA00";
  container.style.overflow = "hidden";
  container.style.border = "2px solid #333";
  container.tabIndex = 0;
}