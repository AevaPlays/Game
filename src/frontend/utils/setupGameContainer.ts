export function setupGameContainer(container: HTMLDivElement, config: { width: number; height: number }) {
  container.innerHTML = "";
  container.style.position = "relative";
  container.style.width = `${config.width}px`;
  container.style.height = `${config.height}px`;
  container.style.overflow = "hidden";
  container.tabIndex = 0;
}
