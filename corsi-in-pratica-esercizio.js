for (const copyButton of document.querySelectorAll("[data-copy-prompt]")) {
  const promptText = document.getElementById(copyButton.getAttribute("aria-controls") || "prompt");
  const feedback = copyButton.nextElementSibling;
  if (!promptText || !feedback || !navigator.clipboard?.writeText) continue;
  copyButton.hidden = false;
  copyButton.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(promptText.textContent.trim());
      feedback.textContent = "Prompt copiato.";
    } catch {
      feedback.textContent = "Seleziona il testo del prompt e copialo.";
    }
  });
}
