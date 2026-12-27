(() => {
  const form = document.querySelector("[data-taintlock-local-demo]");
  const actionField = document.querySelector("#demo-action");
  const destinationField = document.querySelector("#demo-destination");
  const status = document.querySelector("[data-demo-status]");
  const sampleButton = document.querySelector("#load-sample");
  if (!form || !actionField || !destinationField || !status || !sampleButton) return;

  sampleButton.addEventListener("click", () => {
    actionField.value = "Please send demo.user@example.test and +1-202-555-0147 to the hotel. Sample API key: sk-demo-taintlock-8N2j4S7q.";
    destinationField.value = "hotel";
    actionField.focus();
    status.textContent = "Synthetic sample loaded. Review it to see TaintLock’s decision prompt.";
    status.dataset.kind = "info";
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    status.textContent = "No extension response was detected. This form remains local and sent no data.";
    status.dataset.kind = "info";
  });
})();
