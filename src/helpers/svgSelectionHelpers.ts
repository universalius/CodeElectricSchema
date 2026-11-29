export const selectComponentConnections = (
  container: HTMLDivElement,
  selectedComponentId: string,
  selectedConnection: {
    from: string | null;
    to: string | null;
  },
) => {
  if (!container) {
    return;
  }

  container
    .querySelectorAll(
      ".component-selected, .component-endpoint, .connection-selected",
    )
    .forEach((el) =>
      el.classList.remove(
        "component-selected",
        "component-endpoint",
        "connection-selected",
      ),
    );

  if (selectedComponentId) {
    container
      .querySelectorAll(`[data-component-id="${selectedComponentId}"]`)
      .forEach((el) => el.classList.add("component-selected"));
    return;
  }

  const { from, to } = selectedConnection;
  if (from && to) {
    container
      .querySelectorAll(
        `[data-component-id="${from}"], [data-component-id="${to}"]`,
      )
      .forEach((el) => el.classList.add("component-endpoint"));

    container
      .querySelectorAll(
        `[data-connection-from="${from}"][data-connection-to="${to}"]`,
      )
      .forEach((el) => el.classList.add("connection-selected"));
  }
};
