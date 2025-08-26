import { Resource, RESOURCE_CONFIGS } from "../../shared/types/ResourceTypes";

export class ResourceRenderingService {
  private container: HTMLElement;
  private resourceElements: Map<number, HTMLElement> = new Map();

  constructor(container: HTMLElement) {
    this.container = container;
  }

  renderResources(resources: Resource[]): void {
    // Remove resources not present
    const resourceIds = new Set(resources.map(r => r.id));
    this.resourceElements.forEach((el, id) => {
      if (!resourceIds.has(id)) {
        el.remove();
        this.resourceElements.delete(id);
      }
    });

    // Add or update resources
    resources.forEach(resource => {
      if (resource.isCollected) {
        this.removeResourceElement(resource.id);
        return;
      }
      if (this.resourceElements.has(resource.id)) {
        this.updateResourceElement(resource);
      } else {
        this.createResourceElement(resource);
      }
    });
  }

  private createResourceElement(resource: Resource): void {
    const config = RESOURCE_CONFIGS[resource.resourceType];
    const element = document.createElement('div');
    element.className = 'game-resource';
    element.dataset.resourceId = resource.id.toString();
    element.textContent = config.symbol;
    element.style.position = 'absolute';
    element.style.left = `${resource.position.x}px`;
    element.style.top = `${resource.position.y}px`;
    element.style.color = config.color;
    element.style.fontSize = '20px';
    element.style.userSelect = 'none';
    element.style.pointerEvents = 'none';
    element.style.zIndex = '1';
    this.container.appendChild(element);
    this.resourceElements.set(resource.id, element);
  }

  private updateResourceElement(resource: Resource): void {
    const element = this.resourceElements.get(resource.id);
    if (element) {
      element.style.left = `${resource.position.x}px`;
      element.style.top = `${resource.position.y}px`;
    }
  }

  private removeResourceElement(resourceId: number): void {
    const element = this.resourceElements.get(resourceId);
    if (element) {
      element.remove();
      this.resourceElements.delete(resourceId);
    }
  }

  cleanup(): void {
    this.resourceElements.forEach(el => el.remove());
    this.resourceElements.clear();
    this.container.querySelectorAll('.game-resource').forEach(el => el.remove());
  }
}