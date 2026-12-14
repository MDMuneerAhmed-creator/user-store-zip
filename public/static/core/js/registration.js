(function () {
  document.querySelectorAll("[data-password-target]").forEach(function (button) {
    button.addEventListener("click", function () {
      var input = document.getElementById(button.getAttribute("data-password-target"));
      if (!input) return;
      var reveal = input.type === "password";
      input.type = reveal ? "text" : "password";
      button.textContent = reveal ? "Hide" : "Show";
      button.setAttribute("aria-label", reveal ? "Hide password" : "Show password");
    });
  });
  var form = document.querySelector(".us-register-form");
  if (form) {
    form.addEventListener("submit", function (event) {
      var password = document.getElementById("password");
      var confirmation = document.getElementById("confirmPassword");
      if (password && confirmation && password.value !== confirmation.value) {
        event.preventDefault();
        confirmation.setCustomValidity("Passwords do not match.");
        confirmation.reportValidity();
      } else if (confirmation) confirmation.setCustomValidity("");
    });
    var confirmation = document.getElementById("confirmPassword");
    if (confirmation) confirmation.addEventListener("input", function () { confirmation.setCustomValidity(""); });
  }
})();
