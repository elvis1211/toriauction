/** Accessible local confirmation, keeping all test workflows inside the app. */
export function confirmAction(message: string): Promise<boolean> {
  return new Promise((resolve) => {
    const previous = document.activeElement;
    const dialog = document.createElement("dialog");
    dialog.className = "confirmation-dialog";
    dialog.setAttribute("aria-labelledby", "nexus-confirm-title");
    dialog.setAttribute("aria-describedby", "nexus-confirm-message");
    const heading = document.createElement("h2");
    heading.id = "nexus-confirm-title";
    heading.textContent = "Xác nhận thao tác";
    const copy = document.createElement("p");
    copy.id = "nexus-confirm-message";
    copy.textContent = message;
    const buttons = document.createElement("div");
    buttons.className = "button-row";
    const confirm = document.createElement("button");
    confirm.className = "button";
    confirm.textContent = "Đồng ý";
    const cancel = document.createElement("button");
    cancel.textContent = "Quay lại";
    const finish = (accepted: boolean) => {
      dialog.close();
      dialog.remove();
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus();
      resolve(accepted);
    };
    confirm.addEventListener("click", () => finish(true));
    cancel.addEventListener("click", () => finish(false));
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      finish(false);
    });
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) finish(false);
    });
    buttons.append(confirm, cancel);
    dialog.append(heading, copy, buttons);
    document.body.append(dialog);
    dialog.showModal();
    cancel.focus();
  });
}
