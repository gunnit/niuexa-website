// Course interactions are not submissions. Never send prompts, form data or URL parameters.
(() => {
  const course = document.querySelector("#in-azienda")?.dataset.course;
  const courses = ["catalogo", "chatgpt", "copilot", "claude", "gemini", "ai-marketing-agent", "agenti-ai-vendite"];
  if (!courses.includes(course) || !["niuexa.ai", "www.niuexa.ai"].includes(location.hostname)) return;

  function report(name, fields) {
    try {
      const consent = JSON.parse(window.localStorage.getItem("niuexa_cookie_consent"));
      if (consent?.analytics !== true || typeof consent.marketing !== "boolean") return;
      // Revocation on this page also takes effect when a storage write failed.
      if (window.cookieBanner && window.cookieBanner.consentData?.analytics !== true) return;
      window.gtag("event", name, {
        send_to: "G-8JW0S3PJKM",
        course_id: course,
        page_location: location.origin + location.pathname,
        page_referrer: "",
        ...fields
      });
    } catch {
      // Blocked storage or analytics must not prevent an enquiry or PDF download.
    }
  }

  function onClick(selector, name, fields) {
    for (const link of document.querySelectorAll(selector)) {
      link.addEventListener("click", () => report(name, fields));
    }
  }

  onClick(".team-jump", "cta_click", { cta_id: "course_team" });
  onClick('#in-azienda a[href="/contatti.html?intent=formazione-ai#form-column"]', "cta_click", { cta_id: "course_training" });
  onClick('#in-azienda a[href="/contatti.html?intent=ai-readiness#form-column"]', "cta_click", { cta_id: "course_readiness" });
  onClick("#in-azienda a[download]", "course_download_click", { resource_id: "guida_ai_in_azienda" });
  onClick(".hero a[download]", "course_download_click", { resource_id: "dispensa" });

  // Explicit self-report, once per lesson page. YouTube playback and scrolling are not completion.
  const checkbox = document.querySelector("#lezione-completata");
  let completed = false;
  checkbox?.addEventListener("change", () => {
    if (!checkbox.checked || completed) return;
    completed = true;
    report("course_complete", { method: "self_reported" });
  });
})();
