const turkishCopy = {
  skip: "İçeriğe geç",
  language: "Site dili",
  slogan: "Merak et. Üret. Geliştir.",
  about: "Hakkımda",
  bio: "Ben Yusuf Mete Aloğlu. Web siteleri yapıyor, hareketin bir sayfayı nasıl değiştirdiğini araştırıyorum.",
  process: "Bu sayfadaki manzara kodla çiziliyor. Kaydırdıkça her tepe farklı bir hızda hareket ediyor.",
  scroll: "Kaydır",
  light: "Güneşi taşı",
  dawn: "Şafak",
  dusk: "Gün batımı",
  save: "Görseli indir",
  meeting: "30 dakikalık görüşme planla",
  projects: "Projeler",
  projectType: "Web sitesi",
  projectTeaser: "Öğrenci takımının kimliğini, ekibini ve çalışma alanlarını anlatan iki dilli tanıtım sitesi.",
  viewCase: "Projeyi incele",
  contact: "İletişim",
  socials: "Sosyal bağlantılar",
  links: "Tüm bağlantılarım",
  backToProjects: "Projelere dön",
  caseIntro: "Havacılığa ilgi duyan öğrencilerin kurduğu Karga İHA takımının tanıtım sitesi.",
  viewProject: "Siteyi ziyaret et",
  caseAbout: "Proje hakkında",
  caseDescription: "Site, ekibi, çalışma alanlarını ve takımın nasıl çalıştığını bir araya getiriyor. Ziyaretçiler tanıtımı Türkçe ya da İngilizce okuyabiliyor.",
  caseType: "Tür",
  caseLanguage: "Diller",
  caseLocales: "Türkçe ve İngilizce",
  caseIdentity: "Görsel kimlik",
  caseIdentityDescription: "Karga İHA ambleminin iki sürümü koyu ve açık zeminlerde kullanılıyor. Görünümü değiştirerek aynı formun iki zeminde nasıl okunduğuna bakabilirsin.",
  caseVariantLabel: "Amblem zemini",
  caseDark: "Koyu",
  caseLight: "Açık",
};
const turkishLabels = {
  projectLink: "Karga İHA proje ayrıntılarını aç",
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
