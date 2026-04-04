window.SiteUI = (() => {
  const snackbar = document.querySelector(".app-snackbar");

  const showSnackbar = (message) => {
    if (!snackbar) return;
    snackbar.textContent = message;
    snackbar.open = true;
  };

  const bindCommonActions = () => {
    const refreshPageButton = document.getElementById("btn-refresh-page");
    if (refreshPageButton) {
      refreshPageButton.addEventListener("click", () => {
        window.location.reload();
      });
    }

    const feedbackButton = document.getElementById("btn-feedback");
    if (feedbackButton) {
      feedbackButton.addEventListener("click", () => {
        window.location.href = "mailto:t1472580369@outlook.com";
      });
    }
  };

  return {
    showSnackbar,
    bindCommonActions
  };
})();
