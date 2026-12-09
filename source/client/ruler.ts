const SIMULATION_DELAY_IN_MILLISECONDS = 120;
const LARGE_STEP_IN_REAIS = 1000;
const HAMMER_HALF_WIDTH_IN_PIXELS = 3;

function startRuler(section: HTMLElement): void {
  const hammer = section.querySelector<HTMLInputElement>('[data-part="hammer"]');
  const figures = section.querySelector<HTMLElement>('[data-part="ruler-figures"]');
  const endpoint = section.getAttribute("data-simulation");
  if (hammer == null || figures == null || endpoint == null) {
    return;
  }
  let timer: ReturnType<typeof setTimeout> | null = null;
  const refresh = (): void => {
    if (timer != null) {
      clearTimeout(timer);
    }
    timer = setTimeout(() => {
      void simulate(section, endpoint, hammer.value, figures);
    }, SIMULATION_DELAY_IN_MILLISECONDS);
  };
  hammer.addEventListener("input", refresh);
  hammer.addEventListener("keydown", (event) => {
    const direction = pageDirection(event.key);
    if (direction === 0) {
      return;
    }
    event.preventDefault();
    const next = Number(hammer.value) + direction * LARGE_STEP_IN_REAIS;
    hammer.value = String(Math.min(Number(hammer.max), Math.max(Number(hammer.min), next)));
    refresh();
  });
}

function pageDirection(key: string): number {
  switch (key) {
    case "PageDown": {
      return -1;
    }
    case "PageUp": {
      return 1;
    }
    default: {
      return 0;
    }
  }
}

async function simulate(
  section: HTMLElement,
  endpoint: string,
  bid: string,
  figures: HTMLElement,
): Promise<void> {
  const response = await fetch(`${endpoint}?bid=${encodeURIComponent(bid)}`, {
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    return;
  }
  const body: unknown = await response.json();
  if (typeof body !== "object" || body == null || !("figures" in body) || !("geometry" in body)) {
    return;
  }
  if (typeof body.figures === "string") {
    figures.innerHTML = body.figures;
  }
  drawGeometry(section, body.geometry);
}

function drawGeometry(section: HTMLElement, geometry: unknown): void {
  if (typeof geometry !== "object" || geometry == null) {
    return;
  }
  const values = new Map(Object.entries(geometry));
  placeSegment(section, "segment-bid", values.get("bid"));
  placeSegment(section, "segment-cost", values.get("costs"));
  placeSegment(section, "segment-profit", values.get("profit"));
  const profit = section.querySelector('[data-part="segment-profit"]');
  profit?.setAttribute("class", values.get("isLoss") === true ? "segment-loss" : "segment-profit");
  const hammerPosition = values.get("hammer");
  if (typeof hammerPosition === "number") {
    section
      .querySelector('[data-part="hammer-mark"]')
      ?.setAttribute("x", String(Math.max(0, hammerPosition - HAMMER_HALF_WIDTH_IN_PIXELS)));
  }
}

function placeSegment(section: HTMLElement, part: string, segment: unknown): void {
  if (typeof segment !== "object" || segment == null) {
    return;
  }
  const values = new Map(Object.entries(segment));
  const element = section.querySelector(`[data-part="${part}"]`);
  element?.setAttribute("x", String(values.get("start") ?? 0));
  element?.setAttribute("width", String(values.get("width") ?? 0));
}

export function startRulers(): void {
  for (const section of document.querySelectorAll<HTMLElement>('[data-part="ruler"]')) {
    startRuler(section);
  }
}

startRulers();
