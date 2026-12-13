(() => {
  "use strict";
  const form = document.getElementById("vd-application");
  if (!form) return;
  const params = new URLSearchParams(location.search);
  const presetName = params.get("tool");
  const presetUrl = params.get("url");
  if (presetName) form.elements.tool_name.value = presetName.slice(0, 120);
  if (presetUrl && /^https?:\/\//i.test(presetUrl))
    form.elements.tool_url.value = presetUrl.slice(0, 500);
  if (presetName && form.elements.request_type)
    form.elements.request_type.value = "Mevcut araç bilgisini düzeltme";
  const draft = document.getElementById("vd-application-draft");
  const result = document.getElementById("vd-application-result");
  form.addEventListener("input", () => {
    result.hidden = true;
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(form);
    let url;
    try {
      url = new URL(String(data.get("tool_url")).trim());
    } catch {
      return;
    }
    const urlInput = form.elements.tool_url;
    urlInput.setCustomValidity(
      ["http:", "https:"].includes(url.protocol)
        ? ""
        : "http:// veya https:// ile başlayan bir web adresi girin.",
    );
    if (!form.reportValidity()) return;
    const labels = {
      contact_name: "Yetkili kişi",
      email: "E-posta",
      tool_name: "Araç / marka",
      tool_url: "Resmi site",
      company: "Kurum",
      placement: "Yerleşim",
      period: "Dönem",
      budget: "Bütçe",
      request_type: "Başvuru türü",
      category: "Kategori",
      pricing: "Fiyat modeli",
      relationship: "Araçla ilişki",
      description: "Açıklama",
    };
    const sponsor = form.dataset.kind === "sponsor";
    const subject = `${sponsor ? "Sponsorlu listeleme başvurusu" : "Araç önerisi / düzeltme"}: ${String(
      data.get("tool_name"),
    )
      .replace(/[\r\n]/g, " ")
      .trim()}`;
    const content = Object.entries(labels)
      .filter(([key]) => data.has(key) && String(data.get(key)).trim())
      .map(([key, label]) => `${label}: ${String(data.get(key)).trim()}`)
      .join("\n\n");
    draft.value = `${subject}\n\n${content}\n\nBaşvuru bilgilerini kontrol ettim ve değerlendirme için iletişim kurulmasını kabul ediyorum.\n\nVeriDostu başvuru sayfasından hazırlandı.`;
    document.getElementById("vd-application-mail").href =
      `mailto:bilgi@veridostu.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(draft.value)}`;
    result.hidden = false;
    document.getElementById("vd-copy-status").textContent = "";
    result.scrollIntoView({
      block: "nearest",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  });
  form.elements.tool_url.addEventListener("input", () =>
    form.elements.tool_url.setCustomValidity(""),
  );
  document
    .getElementById("vd-application-copy")
    .addEventListener("click", async () => {
      const status = document.getElementById("vd-copy-status");
      try {
        await navigator.clipboard.writeText(draft.value);
        status.textContent =
          "Taslak kopyalandı. E-postanıza yapıştırarak gönderebilirsiniz.";
      } catch {
        draft.focus();
        draft.select();
        status.textContent =
          "Metin seçildi. Cihazınızın kopyalama komutunu kullanın.";
      }
    });
})();
