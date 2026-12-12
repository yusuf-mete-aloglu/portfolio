const turkishCopy = {
  skip: "İçeriğe atla",
  language: "Site dili",
  slogan: "Merak et. Üret. Geliştir.",
  about: "Hakkımda",
  bio: "Ben Yusuf Mete Aloğlu. Web siteleri yapıyor, hareketin bir sayfayı nasıl değiştirdiğini araştırıyorum.",
  process: "Bu sayfadaki manzara kodla çiziliyor. Kaydırdıkça her tepe farklı bir hızda hareket ediyor.",
  scroll: "Aşağı kaydır",
  light: "Güneşi taşı",
  dawn: "Şafak",
  dusk: "Gün batımı",
  save: "Görseli indir",
  projects: "Projeler",
  projectType: "Web sitesi",
  projectTeaser: "Karga İHA ekibini ve çalışmalarını Türkçe ve İngilizce tanıtan web sitesi.",
  viewCase: "Projeyi incele",
  contact: "İletişim",
  socials: "Sosyal medya",
  links: "Tüm bağlantılarım",
  backToProjects: "Projelere dön",
  caseIntro: "Havacılığa ilgi duyan öğrencilerin kurduğu Karga İHA için hazırlanan tanıtım sitesi.",
  viewProject: "Siteyi ziyaret et",
  caseAbout: "Proje hakkında",
  caseDescription: "Site, Karga İHA ekibini tanıtıyor ve ekibin nasıl çalıştığını anlatıyor. İçeriği Türkçe ya da İngilizce okuyabilirsin.",
  caseType: "Proje türü",
  caseLanguage: "Diller",
  caseLocales: "Türkçe ve İngilizce",
  caseIdentity: "Görsel kimlik",
  caseIdentityDescription: "Karga İHA ambleminin açık ve koyu zeminler için iki sürümü var. Aralarındaki farkı görmek için zemin rengini değiştirebilirsin.",
  caseVariantLabel: "Zemin rengi",
  caseDark: "Koyu",
  caseLight: "Açık",
};
const turkishLabels = {
  projectLink: "Karga İHA projesini incele",
  nav: "Ana menü",
};

const language = document.querySelector(".language");
const content = [...document.querySelectorAll("[data-copy]")].map(element => ({
  element,
  english: element.textContent,
  turkish: turkishCopy[element.dataset.copy],
}));
const labels = [...document.querySelectorAll("[data-label]")].map(element => ({
  element,
  english: element.getAttribute("aria-label"),
  turkish: turkishLabels[element.dataset.label],
}));

function setLanguage(locale) {
  const key = locale === "tr" ? "turkish" : "english";
  document.documentElement.lang = locale;
  for (const entry of content) entry.element.textContent = entry[key];
  for (const entry of labels) entry.element.setAttribute("aria-label", entry[key]);
  for (const choice of language.querySelectorAll("button")) {
    choice.setAttribute("aria-pressed", String(choice.value === locale));
  }
}

let locale = "en";
try {
  if (sessionStorage.getItem("portfolio-language") === "tr") locale = "tr";
} catch {}
setLanguage(locale);
language.hidden = false;
language.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button || document.documentElement.lang === button.value) return;
  setLanguage(button.value);
  try {
    sessionStorage.setItem("portfolio-language", button.value);
  } catch {}
  document.dispatchEvent(new Event("portfolio:language"));
});
